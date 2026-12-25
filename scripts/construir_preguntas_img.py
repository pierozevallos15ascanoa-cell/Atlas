#!/usr/bin/env python3
"""Preguntas con imagen para la Clasificatoria: «¿Qué muestra esta imagen?».

Lee los casos de imagenes.html (con el servidor local: python3 -m http.server 8766 &),
hace copias reducidas con nombre opaco en img/cq/ (el nombre del archivo no delata
el diagnóstico) y escribe supabase/preguntas_img.sql.
Uso: python3 scripts/construir_preguntas_img.py
"""
import hashlib, html, json, os, random, re, subprocess, sys
from PIL import Image

RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SAL = 'atlas-cq-2026'
# casos de anatomía normal, atlas o sin diagnóstico (no sirven como pregunta)
FUERA = {'normal', 'tc', 'tc_craneo', 'tc_columna', 'rx_abdomen', 'rx_huesos', 'eco_abd', 'eco_vb', 'eco_tiroides',
         'eco_corazon', 'his_normal', 'mic_mieloide', 'mic_cel', 'endo_alta', 'endo_baja', 'endo_preparacion',
         'endo_papila', 'endo_stent', 'endo_anastomosis', 'us_rinon_normal', 'mp'}
MODN = {'rx': 'Radiografía', 'tc': 'Tomografía', 'rm': 'RM y mamografía', 'eco': 'Ecografía', 'endo': 'Endoscopía', 'mic': 'Microscopía'}

JS = r"""
const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();const p=await (await b.newContext({serviceWorkers:'block'})).newPage();
await p.route('**/cdn.jsdelivr.net/**',r=>r.abort());
await p.goto('http://localhost:8766/imagenes.html');await p.waitForTimeout(1500);
const r=await p.evaluate(()=>CASES.map(c=>({id:c.id,mod:modOf(c),name:c.name,desc:c.desc||'',img:Object.values(c.views||{}).map(v=>v.img).find(s=>s&&s.startsWith('img/'))||null})));
console.log(JSON.stringify(r));await b.close()})();
"""


def main():
    out = subprocess.run(['node', '-e', JS], capture_output=True, text=True, cwd='/tmp')
    if out.returncode:
        sys.exit(out.stderr)
    casos = json.loads(out.stdout.strip().splitlines()[-1])
    casos = [c for c in casos if c['img'] and c['id'] not in FUERA and c['mod'] in MODN]
    # un nombre por modalidad (si se repite, queda el primero)
    vistos, ids, lista = set(), set(), []
    for c in casos:
        k = (c['mod'], c['name'].strip().lower())
        if k not in vistos and c['id'] not in ids:
            vistos.add(k); ids.add(c['id'])
            lista.append(c)
    os.makedirs(os.path.join(RAIZ, 'img', 'cq'), exist_ok=True)
    rnd = random.Random(7)
    filas = []
    for c in lista:
        h = hashlib.sha1((SAL + c['id']).encode()).hexdigest()[:12]
        dst = os.path.join(RAIZ, 'img', 'cq', h + '.jpg')
        if not os.path.exists(dst):
            im = Image.open(os.path.join(RAIZ, c['img'])).convert('RGB')
            im.thumbnail((640, 640))
            im.save(dst, quality=74, optimize=True, progressive=True)
        otros = [x['name'] for x in lista if x['mod'] == c['mod'] and x['name'] != c['name']]
        ops = [c['name']] + rnd.sample(otros, 3)
        exp = re.sub(r'<[^>]+>', '', html.unescape(c['desc'])).strip()
        if len(exp) > 320:
            exp = exp[:320].rsplit(' ', 1)[0] + '…'
        filas.append(dict(id='img_' + c['id'], tema=MODN[c['mod']], q='¿Qué muestra esta imagen?', o=ops, e=exp, img='img/cq/' + h + '.jpg'))
    L = lambda s: "'" + str(s).replace("'", "''") + "'"
    sql = ('-- Preguntas con imagen de la Clasificatoria (generado por scripts/construir_preguntas_img.py; no editar a mano)\n'
           f'-- {len(filas)} preguntas, módulo img. Correr después de imagenes_funciones.sql.\n'
           'insert into public.preguntas (id,modulo,tema,enunciado,opciones,correcta,explicacion,imagen) values\n')
    sql += ',\n'.join(f"({L(f['id'])},'img',{L(f['tema'])},{L(f['q'])},{L(json.dumps(f['o'], ensure_ascii=False))}::jsonb,0,{L(f['e'])},{L(f['img'])})" for f in filas)
    sql += '\non conflict (id) do update set modulo=excluded.modulo,tema=excluded.tema,enunciado=excluded.enunciado,opciones=excluded.opciones,correcta=excluded.correcta,explicacion=excluded.explicacion,imagen=excluded.imagen;\n'
    open(os.path.join(RAIZ, 'supabase', 'preguntas_img.sql'), 'w').write(sql)
    print(len(filas), 'preguntas con imagen;', sum(1 for _ in os.scandir(os.path.join(RAIZ, 'img', 'cq'))), 'imágenes en img/cq')


if __name__ == '__main__':
    main()

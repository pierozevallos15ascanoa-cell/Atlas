"""Arma los casos de Imágenes con figuras de PubMed Central (acceso abierto, CC BY / CC BY-SA / CC0).

Lee datos/casos_pmc_*.py (textos originales del atlas + PMCID y figura), baja la figura de la copia oficial
de PMC Open Access en AWS (o la toma de la carpeta de candidatos si ya está), la recorta y la reduce a
img/pmc_<id>.jpg, guarda autores, título, revista, DOI y licencia en img/imagenes_meta.json (clave pmc_<id>)
y escribe los casos en imagenes.html entre /*PMC-INI*/ y /*PMC-FIN*/.
Uso: python scripts/construir_pmc.py <carpeta_candidatos>
"""
import sys,os,json,glob,re,runpy,io
from PIL import Image
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
import pmc_candidatos as P
R=os.path.dirname(os.path.dirname(os.path.abspath(__file__)));CAND=sys.argv[1] if len(sys.argv)>1 else 'cand'
meta=json.load(open(f'{R}/img/imagenes_meta.json'));out=[]
for f in sorted(glob.glob(f'{R}/datos/casos_pmc_*.py')):
    for c in runpy.run_path(f)['CASOS']:
        dst=f'{R}/img/pmc_{c["id"]}.jpg';cf=f'{CAND}/{c["k"]}/cand.json'
        if not os.path.exists(cf) and os.path.exists(dst) and 'pmc_'+c['id'] in meta and not c.get('rehacer'):
            o=meta['pmc_'+c['id']];x={'pmcid':o['pmcid'],'n':'_'+o['fig'],'lic':o['lic'],'autores':o['autores'],'title':o['titulo'],'cit':o['cit'],'doi':o['doi']}
        else:
            cj=json.load(open(cf));x=cj[c['i']] if 'i' in c else next(z for z in cj if z['n']==c['n'])
        if not os.path.exists(dst) or c.get('rehacer'):
            im=Image.open(f'{CAND}/{c["k"]}/{x["n"]}.jpg').convert('RGB')
            if c.get('gris'):im=im.convert('L').convert('RGB')
            if c.get('crop'):a=c['crop'];W,H=im.size;im=im.crop((int(a[0]*W),int(a[1]*H),int(a[2]*W),int(a[3]*H)))
            im.thumbnail((1400,1400));im.save(dst,quality=86,optimize=True)
        w,h=Image.open(dst).size
        meta['pmc_'+c['id']]={'col':'pmc','w':w,'h':h,'pmcid':x['pmcid'],'fig':x['n'].split('_',1)[1],'lic':x['lic'],'autores':x['autores'],'titulo':x['title'],'cit':x['cit'],'doi':x['doi'],'recorte':bool(c.get('crop'))}
        d={k:c[k] for k in ('id','g','name','sub','desc','buscar') if k in c};d['mod']=c.get('mod','rx');d['pmc']=1
        d['views']={'a':{'n':c.get('vista','Imagen'),'img':f'img/pmc_{c["id"]}.jpg','m':'pmc_'+c['id'],'L':c.get('L',[])}}
        d['sem']=c.get('sem',[]);d['semlink']=c.get('semlink','torax')
        if c.get('fis'):d['fis']=c['fis']
        out.append(d)
json.dump(meta,open(f'{R}/img/imagenes_meta.json','w'),ensure_ascii=False,separators=(',',':'))
p=f'{R}/imagenes.html';s=open(p).read()
blk='/*PMC-INI*/(function(){const A='+json.dumps(out,ensure_ascii=False,separators=(',',':'))+';const md=x=>x.mod||(x.g==="Tomografía"?"tc":"rx");A.forEach(c=>{let i=CASES.map(x=>x.g).lastIndexOf(c.g);if(i<0)i=CASES.map(md).lastIndexOf(md(c));CASES.splice(i<0?CASES.length:i+1,0,c)})})();/*PMC-FIN*/'
if '/*PMC-INI*/' in s:s=re.sub(r'/\*PMC-INI\*/.*?/\*PMC-FIN\*/',lambda m:blk,s,flags=re.S)
else:i=s.index('const MODS=');s=s[:i]+blk+'\n'+s[i:]
open(p,'w').write(s);print(len(out),'casos')
# créditos en CREDITOS.md (se ven en Ajustes → Créditos)
L=['<!--PMC-INI-->','## Imágenes de artículos de acceso abierto (PubMed Central)','','Figuras reales de artículos con licencia CC BY, CC BY-SA o CC0, bajadas de la copia oficial de PMC Open Access en AWS (`scripts/construir_pmc.py`). Se redujeron y a veces se recortaron; las flechas y marcas son de los autores. Los textos del atlas son originales.','']
for d in out:
    m=meta['pmc_'+d['id']];L.append(f"- **{d['name']}** (`img/pmc_{d['id']}.jpg`): {', '.join(m['autores'])}. {m['titulo']}. {m['cit']} {m['pmcid']}, figura {(re.findall(r'[0-9]+',m['fig']) or [m['fig']])[0]}. Licencia {m['lic']}.")
L.append('<!--PMC-FIN-->');t='\n'.join(L)
cp=f'{R}/CREDITOS.md';s=open(cp).read()
s=re.sub(r'<!--PMC-INI-->.*?<!--PMC-FIN-->',lambda m:t,s,flags=re.S) if '<!--PMC-INI-->' in s else s.rstrip()+'\n\n'+t+'\n'
open(cp,'w').write(s)

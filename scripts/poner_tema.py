"""Pone scripts/tema.js (ajustes, paleta y fondo) en la cabecera de todas las páginas.
Uso: python3 scripts/poner_tema.py  (luego armar con scripts/armar.py)"""
import re,pathlib
R=pathlib.Path(__file__).resolve().parent.parent
js=(R/'scripts/tema.js').read_text().strip()
BLK='<script data-tema-js>'+js+'</script>'
heads=sorted(R.glob('src/*/1_head.html'))+[R/'imagenes.html',R/'semiologia.html',R/'ajustes.html',R/'clasificatoria.html']
for f in heads:
    s=f.read_text()
    if '<script data-tema-js>' in s:
        s=re.sub(r'<script data-tema-js>.*?</script>',lambda m:BLK,s,count=1,flags=re.S)
    elif "<script>(function(){const D={subs:'es'" in s:
        i=s.index("<script>(function(){const D={subs:'es'");j=s.index('</script>',i)+9;s=s[:i]+BLK+s[j:]
    elif f.name in ('ajustes.html','clasificatoria.html'):
        s=s.replace('</head>',BLK+'\n</head>',1)
    else: raise SystemExit('sin bloque: %s'%f)
    f.write_text(s);print('tema ->',f.relative_to(R))
# el fondo de cada página pasa por atlasFondo (si existe)
for f in list(R.glob('src/*/*.js'))+list(R.glob('src/*/*.html'))+[R/'imagenes.html',R/'semiologia.html']:
    s=f.read_text();n=0
    for pat in ["{const c=$('bgfx')","{const cv=$('bgfx')"]:
        if pat in s and "atlasFondo($('bgfx'))))"+pat not in s:
            s=s.replace(pat,"if(!(window.atlasFondo&&atlasFondo($('bgfx'))))"+pat,1);n+=1
    if n:f.write_text(s);print('fondo ->',f.relative_to(R))

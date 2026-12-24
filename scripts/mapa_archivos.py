"""Escribe <dir>/archivos.json = {ruta: huella} de todo lo publicado (lo usa sw.js para saber qué cambió).
python3 scripts/mapa_archivos.py _site"""
import hashlib,json,os,sys
d=sys.argv[1] if len(sys.argv)>1 else '.';M={}
for r,_,fs in os.walk(d):
    for f in fs:
        p=os.path.join(r,f);k=os.path.relpath(p,d).replace(os.sep,'/')
        if k in('archivos.json','sw.js') or k.startswith('.'):continue
        M[k]=hashlib.sha1(open(p,'rb').read()).hexdigest()[:12]
json.dump(M,open(os.path.join(d,'archivos.json'),'w'),separators=(',',':'),sort_keys=True);print(len(M),'archivos')

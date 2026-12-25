"""Imágenes reales para el POCUS interactivo (procedimientos.html, pestaña POCUS).

Figuras de artículos de PMC con licencia CC BY / CC BY-SA / CC0 halladas con scripts/pmc_candidatos.py
(objetivos: fast_morison2, fast_pelvis, pocus_esplenorrenal_normal, pocus_neumotorax, pocus_lineas_a).
Uso: python3 scripts/construir_pocus.py <carpeta_de_candidatas>
Escribe img/pocus_<id>.jpg, su crédito en img/imagenes_meta.json y en CREDITOS.md (entre <!--POCUS-INI--> y <!--POCUS-FIN-->).
Las flechas y los rótulos que delatan el hallazgo se borran (inpaint) porque la pregunta es «¿hay líquido libre?»."""
import sys,os,json,re
import numpy as np,cv2
from PIL import Image
R=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
C=sys.argv[1]
# id, carpeta, figura, nombre, recorte (x0,y0,x1,y1) o None, zonas a borrar [(x0,y0,x1,y1)...] en coordenadas del original
P=[
 ('ruq_liquido','fast_morison2','PMC13770481_Figure1','Líquido libre en el espacio hepatorrenal',(0,0,1460,1090),[(745,222,805,276)]),
 ('pelvis_liquido','fast_pelvis','PMC13770481_Figure4','Líquido libre en la pelvis',(180,20,1320,1142),[(978,830,1030,892)]),
 ('luq_normal','pocus_esplenorrenal_normal','PMC12716369_Figure2','Cuadrante superior izquierdo sin líquido',(120,0,690,422),[]),
 ('pulmon_lineas_a','pocus_lineas_a','PMC13703924_Figure3','Pulmón normal con líneas A',(14,14,838,700),[(20,25,70,75)]),
 ('pulmon_codigo_barras','pocus_neumotorax','PMC12360447_Figure1','Modo M sin deslizamiento pleural',None,[]),
]
meta=json.load(open(f'{R}/img/imagenes_meta.json'));L=[]
for id,d,n,name,crop,borrar in P:
    cj=json.load(open(f'{C}/{d}/cand.json'));x=[c for c in cj if c['n']==n][0]
    im=cv2.imread(f'{C}/{d}/{n}.jpg')
    if borrar:
        m=np.zeros(im.shape[:2],np.uint8)
        for a in borrar:cv2.rectangle(m,a[:2],a[2:],255,-1)
        im=cv2.inpaint(im,m,9,cv2.INPAINT_TELEA)
    if crop:im=im[crop[1]:crop[3],crop[0]:crop[2]]
    g=Image.fromarray(cv2.cvtColor(im,cv2.COLOR_BGR2GRAY)).convert('RGB')
    g.thumbnail((960,960));g.save(f'{R}/img/pocus_{id}.jpg',quality=84,optimize=True)
    w,h=g.size
    meta['pocus_'+id]={'col':'pmc','w':w,'h':h,'pmcid':x['pmcid'],'fig':n.split('_',1)[1],'lic':x['lic'],'autores':x['autores'],'titulo':x['title'],'cit':x['cit'],'doi':x['doi'],'recorte':bool(crop)}
    L.append(f"- **{name}** (`img/pocus_{id}.jpg`): {', '.join(x['autores'])}. {x['title']}. {x['cit']} {x['pmcid']}, figura {(re.findall(r'[0-9]+',n.split('_',1)[1]) or ['1'])[0]}. Licencia {x['lic']}.")
    print(id,w,h,x['lic'])
# copias sin flechas de imágenes que ya están en Imágenes (el crédito es el de su entrada pmc_*): se borra todo lo que tenga color
for id,src in [('taponamiento','pmc_us_taponamiento'),('aaa','pmc_us_aaa_pocus')]:
    im=cv2.imread(f'{R}/img/{src}.jpg').astype(int);b,g_,r=im[...,0],im[...,1],im[...,2]
    m=((np.maximum(np.maximum(abs(r-g_),abs(r-b)),abs(g_-b)))>45).astype(np.uint8)*255
    m=cv2.dilate(m,np.ones((7,7),np.uint8));out=cv2.inpaint(im.astype(np.uint8),m,7,cv2.INPAINT_TELEA)
    Image.fromarray(cv2.cvtColor(out,cv2.COLOR_BGR2GRAY)).convert('RGB').save(f'{R}/img/pocus_{id}.jpg',quality=84,optimize=True)
    meta['pocus_'+id]=dict(meta[src],sin_flechas=True);L.append(f"- `img/pocus_{id}.jpg`: copia de `img/{src}.jpg` sin las flechas de los autores (mismo crédito).");print(id)
json.dump(meta,open(f'{R}/img/imagenes_meta.json','w'),ensure_ascii=False,separators=(',',':'))
t='\n'.join(['<!--POCUS-INI-->','## POCUS (ecografía en la cabecera del paciente)','','Figuras de artículos de acceso abierto (PMC, CC BY) usadas en Procedimientos → POCUS (`scripts/construir_pocus.py`). Se recortaron y se borraron flechas y rótulos que revelaban el hallazgo. También se reutilizan imágenes ya acreditadas de la pestaña Imágenes (riñón derecho, vejiga, ecocardiograma, derrame pericárdico, líneas B, orilla del mar, derrame pleural, aorta).','']+L+['<!--POCUS-FIN-->'])
cp=f'{R}/CREDITOS.md';s=open(cp).read()
s=re.sub(r'<!--POCUS-INI-->.*?<!--POCUS-FIN-->',lambda m:t,s,flags=re.S) if '<!--POCUS-INI-->' in s else s.rstrip()+'\n\n'+t+'\n'
open(cp,'w').write(s)

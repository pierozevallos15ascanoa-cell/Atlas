"""Busca figuras con licencia libre (CC BY, CC BY-SA, CC0) en artículos de acceso abierto de PubMed Central.

Búsqueda: API REST de Europe PMC. Archivos: copia oficial de PMC Open Access en AWS (pmc-oa-opendata).
Uso: python scripts/pmc_candidatos.py objetivos.json salida/   (objetivos: [[clave, consulta, regex_del_pie], ...])
Escribe salida/<clave>/<pmcid>_<n>.jpg + cand.json; luego se eligen a mano con hojas de muestra.
"""
import sys,os,json,re,urllib.request,urllib.parse,io,concurrent.futures as cf
from PIL import Image
UA={'User-Agent':'AtlasEstudio/1.0'};S3='https://pmc-oa-opendata.s3.amazonaws.com/'
OK={'CC BY','CC0','CC BY-SA'}
def get(u,t=40):return urllib.request.urlopen(urllib.request.Request(u,headers=UA),timeout=t).read()
def buscar(q,n=25):
    qq=f'({q}) AND OPEN_ACCESS:y AND (LICENSE:"cc by" OR LICENSE:"cc0" OR LICENSE:"cc by-sa") AND SRC:MED'
    r=json.loads(get('https://www.ebi.ac.uk/europepmc/webservices/rest/search?format=json&pageSize=%d&query='%n+urllib.parse.quote(qq)))
    return [x['pmcid'] for x in r['resultList']['result'] if x.get('pmcid')]
def txt(x):return re.sub(r'\s+',' ',re.sub(r'<[^>]+>',' ',x)).strip()
def articulo(pm):
    ks=re.findall(r'<Key>([^<]+)</Key>',get(S3+'?list-type=2&prefix=%s.'%pm).decode())
    js=[k for k in ks if k.endswith('.json')]
    if not js:return None
    j=json.loads(get(S3+js[-1]))
    if j.get('license_code') not in OK or j.get('is_retracted'):return None
    base=js[-1].rsplit('/',1)[0]+'/';xml=get(S3+base+js[-1].split('/')[-1][:-5]+'.xml').decode('utf8','ignore')
    au=re.findall(r'<contrib contrib-type="author".*?<surname>([^<]+)</surname>(?:\s*<given-names[^>]*>([^<]+))?',xml,re.S)
    figs=[]
    for f in re.findall(r'<fig[ >].*?</fig>',xml,re.S):
        cap=txt(''.join(re.findall(r'<caption>(.*?)</caption>',f,re.S)));lab=txt(''.join(re.findall(r'<label>(.*?)</label>',f,re.S)))
        g=re.findall(r'<graphic[^>]*xlink:href="([^"]+)"',f)
        if not g:continue
        h=g[0];m=[k for k in ks if k.split('/')[-1].rsplit('.',1)[0]==h.rsplit('.',1)[0].split('/')[-1]]
        if m:figs.append({'lab':lab,'cap':cap,'key':m[0]})
    return {'pmcid':pm,'lic':j['license_code'],'cit':j.get('citation',''),'doi':j.get('doi'),'title':j.get('title',''),
            'autores':[(a[0]+' '+''.join(w[0] for w in a[1].split())).strip() if a[1] else a[0] for a in au[:3]]+(['et al.'] if len(au)>3 else []),'figs':figs}
def paneles(c):return len(set(re.findall(r'\(([A-Ha-h])\)|\b([A-H])[,:.)]\s',c)))
def main(obj,out,maxa=10,porc=4):
    T=json.load(open(obj));os.makedirs(out,exist_ok=True)
    def uno(t):
        k,q,rx=t[:3];d=os.path.join(out,k)
        if os.path.exists(os.path.join(d,'cand.json')):return k,'ya'
        os.makedirs(d,exist_ok=True);C=[]
        try:pms=buscar(q)
        except Exception as e:return k,'busq '+str(e)[:40]
        for pm in pms[:maxa*2]:
            if len(C)>=porc or len(set(c['pmcid'] for c in C))>=maxa:break
            try:a=articulo(pm)
            except Exception:continue
            if not a:continue
            fs=[f for f in a['figs'] if re.search(rx,f['cap'],re.I)];fs.sort(key=lambda f:paneles(f['cap']))
            for f in fs[:1]:
                try:im=Image.open(io.BytesIO(get(S3+f['key']))).convert('RGB')
                except Exception:continue
                if min(im.size)<350:continue
                n='%s_%s'%(pm,re.sub(r'\W','',f['lab'])[:8] or 'f');im.save(os.path.join(d,n+'.jpg'),quality=90)
                C.append({'n':n,'pmcid':pm,'cap':f['cap'][:600],'lic':a['lic'],'cit':a['cit'],'doi':a['doi'],'autores':a['autores'],'title':a['title'],'w':im.size[0],'h':im.size[1]})
        json.dump(C,open(os.path.join(d,'cand.json'),'w'),ensure_ascii=False,indent=0);return k,len(C)
    with cf.ThreadPoolExecutor(6) as ex:
        for k,r in ex.map(uno,T):print(k,r,flush=True)
if __name__=='__main__':main(sys.argv[1],sys.argv[2])

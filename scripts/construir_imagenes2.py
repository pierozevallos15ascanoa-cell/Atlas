# Imágenes nuevas (TC de abdomen, RM de cerebro y mamografía), reales y con licencia libre, desde el Imaging Data Commons (NCI).
#  - TC de abdomen con contraste (fase arterial): C4KC-KiTS (CC BY 3.0), paciente KiTS-00061.
#  - RM de cerebro (T1 con gadolinio y FLAIR): UPENN-GBM (CC BY 4.0), paciente UPENN-GBM-00002.
#  - Mamografía (CC y MLO, película digitalizada): CBIS-DDSM (CC BY 3.0), Mass-Training_P_00001 izquierda.
# Salida: img/tc_abd_*.jpg, img/rm_gbm_*.jpg, img/mg_*.jpg y sus datos en img/imagenes_meta.json
# Uso: pip install idc-index pydicom pylibjpeg pylibjpeg-libjpeg ; python scripts/construir_imagenes2.py
import os,glob,json,numpy as np,pydicom
from PIL import Image
from idc_index import IDCClient
ROOT=os.path.dirname(os.path.dirname(os.path.abspath(__file__)));OUT=os.path.join(ROOT,'img');TMP='/tmp/idc_img2'
c=IDCClient();df=c.index
def serie(uid):
    d=f'{TMP}/{uid}'
    if not os.path.isdir(d):c.download_from_selection(seriesInstanceUID=[uid],downloadDir=TMP,quiet=True,dirTemplate='%SeriesInstanceUID')
    fs=[pydicom.dcmread(f) for f in glob.glob(d+'/*.dcm')]
    if len(fs)>1:fs.sort(key=lambda x:-float(x.ImagePositionPatient[2]))   # de craneal a caudal
    return fs
def hu(x):return x.pixel_array.astype(np.float32)*float(getattr(x,'RescaleSlope',1))+float(getattr(x,'RescaleIntercept',0))
def guardar(key,im,uid,ds):
    im.save(f'{OUT}/{key}.jpg',quality=88,optimize=True,progressive=True)
    r=df[df.SeriesInstanceUID==uid].iloc[0]
    META[key]=dict(w=im.width,h=im.height,col=r.collection_id,lic=r.license_short_name,doi=str(r.source_DOI),sexo=str(getattr(ds,'PatientSex','')),edad=str(getattr(ds,'PatientAge','')))
    print(key,im.size,r.collection_id)
META=json.load(open(f'{OUT}/imagenes_meta.json'))
# TC de abdomen: ventana de partes blandas (40/400), sin la mesa
uid='1.3.6.1.4.1.14519.5.2.1.6919.4624.322088738018313179675994057197';fs=serie(uid)
for key,i in [('tc_abd_higado',3),('tc_abd_pancreas',6),('tc_abd_rinones',12),('tc_abd_masa',21)]:
    a=hu(fs[i])[40:430];a=(np.clip((a+150)/400,0,1)*255).astype(np.uint8)
    guardar(key,Image.fromarray(a).resize((1024,780),Image.LANCZOS),uid,fs[i])
# RM de cerebro: mismo nivel en T1 con gadolinio y FLAIR
u=df[(df.collection_id=='upenn_gbm')&(df.PatientID=='UPENN-GBM-00002')]
t1=u[u.SeriesDescription.str.startswith('t1 axial stealth-post : Processed')].SeriesInstanceUID.iloc[0]
fl=u[u.SeriesDescription.str.startswith('t2_Flair_axial: Processed')].SeriesInstanceUID.iloc[0]
T=serie(t1);F=serie(fl);i=85;z=float(T[i].ImagePositionPatient[2]);j=int(np.argmin([abs(float(x.ImagePositionPatient[2])-z) for x in F]))
for key,ser,k,uid_ in [('rm_gbm_t1c',T,i,t1),('rm_gbm_flair',F,j,fl)]:
    V=np.stack([x.pixel_array.astype(np.float32) for x in ser]);lo,hi=np.percentile(V,[1,99.7])
    a=(np.clip((V[k]-lo)/(hi-lo),0,1)*255).astype(np.uint8)
    guardar(key,Image.fromarray(a).resize((576,768),Image.LANCZOS),uid_,ser[k])
# Mamografía: se recorta la etiqueta de la película
for key,pid in [('mg_cc','Mass-Training_P_00001_LEFT_CC'),('mg_mlo','Mass-Training_P_00001_LEFT_MLO')]:
    uid=df[(df.collection_id=='cbis_ddsm')&(df.PatientID==pid)].SeriesInstanceUID.iloc[0];x=serie(uid)[0]
    a=x.pixel_array.astype(np.float32);H,W=a.shape;a=a[int(H*.2):int(H*.98),:int(W*.62)] if key=='mg_cc' else a[int(H*.02):int(H*.97),:int(W*.75)]
    m=a>np.percentile(a,30)+0.05*(a.max()-np.percentile(a,30));lo,hi=np.percentile(a[m],[2,99.9])   # contraste dentro de la mama
    a=(np.clip((a-lo)/(hi-lo),0,1)**1.6*255).astype(np.uint8)
    im=Image.fromarray(a);im=im.resize((round(im.width*1300/im.height),1300),Image.LANCZOS);guardar(key,im,uid,x)
json.dump(META,open(f'{OUT}/imagenes_meta.json','w'),ensure_ascii=False,indent=0)

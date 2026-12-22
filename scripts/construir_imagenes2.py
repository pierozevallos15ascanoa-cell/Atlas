# Imágenes nuevas (TC de abdomen, RM de cerebro y mamografía), reales y con licencia libre, desde el Imaging Data Commons (NCI).
#  - TC de abdomen con contraste (fase arterial): C4KC-KiTS (CC BY 3.0), paciente KiTS-00061.
#  - RM de cerebro (T1 con gadolinio y FLAIR): UPENN-GBM (CC BY 4.0), paciente UPENN-GBM-00002.
#  - Mamografía (CC y MLO, película digitalizada): CBIS-DDSM (CC BY 3.0), Mass-Training_P_00001 izquierda.
#  - TC de tórax con nódulo espiculado: Lung-PET-CT-Dx (CC BY 4.0), Lung_Dx-A0088.
#  - TC de abdomen con metástasis hepáticas: Colorectal-Liver-Metastases (CC BY 4.0), CRLM-CT-1085.
#  - TC de cráneo sin contraste normal: CMB-CRC (CC BY 4.0), MSB-08170, cortes de 5 mm.
#  - Radiografías: cráneo lateral y pelvis con mieloma múltiple, abdomen simple y rodilla (CMB-MML, CC BY 4.0).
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
# TC con lesiones focales: un corte por vista, ventana fija
def ct_serie(uid):return uid,serie(uid)
uid,fs=ct_serie('1.3.6.1.4.1.14519.5.2.1.6655.2359.307110578359598442534009904505')   # Lung_Dx-A0088, ThoraxRoutine 5 mm
for key,(l,w) in [('tc_nodulo_pulmon',(-600,1500)),('tc_nodulo_medi',(40,400))]:
    a=hu(fs[36])[60:430];a=(np.clip((a-(l-w/2))/w,0,1)*255).astype(np.uint8);guardar(key,Image.fromarray(a).resize((1024,round(1024*370/512)),Image.LANCZOS),uid,fs[36])
uid,fs=ct_serie('1.3.6.1.4.1.14519.5.2.1.9203.8273.339838224353777400737733509919')   # CRLM-CT-1085
for key,i in [('tc_meta_1',3),('tc_meta_2',5)]:
    a=hu(fs[i])[80:440];a=(np.clip((a-(60-175))/350,0,1)*255).astype(np.uint8);guardar(key,Image.fromarray(a).resize((1024,720),Image.LANCZOS),uid,fs[i])
# radiografías simples: ventana por percentiles, sin bordes negros, ancho máximo 1100
def rx(key,uid,flip=False):
    fs=serie(uid);d=fs[0];a=d.pixel_array.astype(np.float32);lo,hi=np.percentile(a,[1,99.5]);a=np.clip((a-lo)/(hi-lo),0,1)
    if str(d.PhotometricInterpretation)=='MONOCHROME1':a=1-a
    m=a>.06;ys=np.where(m.mean(1)>.05)[0];xs=np.where(m.mean(0)>.05)[0];a=a[ys.min():ys.max()+1,xs.min():xs.max()+1]
    im=Image.fromarray((a*255).astype(np.uint8));sc=min(1,1100/max(im.size));im=im.resize((round(im.width*sc),round(im.height*sc)),Image.LANCZOS)
    guardar(key,im,uid,d)
rx('rx_mieloma','1.3.6.1.4.1.14519.5.2.1.51401263625143164878483695214320339425')   # MSB-03406, cráneo lateral
rx('rx_abdomen','1.3.6.1.4.1.14519.5.2.1.70511753192336404247216933175326577262')   # MSB-00392, KUB
rx('rx_pelvis','1.3.6.1.4.1.14519.5.2.1.54458601883082738724234634110564951111')   # MSB-05032, pelvis AP con lesiones líticas
rx('rx_rodilla','1.3.6.1.4.1.14519.5.2.1.111738870195015088224495478074983485673')   # MSB-03406, fémur y rodilla AP izquierda
# TC de cráneo sin contraste: ventana cerebral (40/80), recorte a la cabeza
uid,fs=ct_serie('1.3.6.1.4.1.14519.5.2.1.1.17380079249976701197227865633898217074')   # MSB-08170
m=np.max([hu(fs[i])>300 for i in (16,20,23)],0);ys=np.where(m.any(1))[0];xs=np.where(m.any(0))[0]   # el cráneo marca el borde
cy,cx=(ys.min()+ys.max())//2,(xs.min()+xs.max())//2;hh=min(max(ys.max()-ys.min(),xs.max()-xs.min())//2+10,cy,cx,512-cy,512-cx)
for key,i in [('tc_craneo_fosa',26),('tc_craneo_mes',23),('tc_craneo_gb',20),('tc_craneo_vent',16)]:
    a=hu(fs[i])[cy-hh:cy+hh,cx-hh:cx+hh];a=(np.clip((a-0)/80,0,1)*255).astype(np.uint8)
    guardar(key,Image.fromarray(a).resize((900,900),Image.LANCZOS),uid,fs[i])
json.dump(META,open(f'{OUT}/imagenes_meta.json','w'),ensure_ascii=False,indent=0)

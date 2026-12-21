# Pestaña Imágenes: radiografías y TC de tórax reales con licencia libre, desde el Imaging Data Commons (NCI).
#  - Radiografías: colecciones LIDC-IDRI (CC BY 3.0), COVID-19-NY-SBU (CC BY 4.0) y otras indicadas en IMAGENES.
#  - TC: Mediastinal-Lymph-Node-SEG (CC BY 4.0), con contraste, cortes de 2 mm (se toma el tórax).
# Salida: img/rx_*.jpg, img/tc_{pulmon,mediastino,hueso}.jpg (mosaicos de cortes) y datos de tamaño en img/imagenes_meta.json
# Uso: pip install idc-index pydicom pylibjpeg pylibjpeg-libjpeg pylibjpeg-openjpeg ; python scripts/construir_imagenes.py
import os,sys,glob,json,shutil,numpy as np,pydicom
from PIL import Image
from idc_index import IDCClient
ROOT=os.path.dirname(os.path.dirname(os.path.abspath(__file__)));OUT=os.path.join(ROOT,'img');os.makedirs(OUT,exist_ok=True)
TMP='/tmp/idc_img'
# id: (SeriesInstanceUID, índice de la imagen en la serie ordenada por SOPInstanceUID)
IMAGENES=json.load(open(os.path.join(ROOT,'scripts','imagenes_fuentes.json')))
TC=dict(series='1.3.6.1.4.1.14519.5.2.1.99.1071.' ,collection='mediastinal_lymph_node_seg')
c=IDCClient();df=c.index
def pix(ds):
    a=ds.pixel_array.astype(np.float32)
    if a.ndim==3:a=a[...,0] if a.shape[-1] in(3,4) else a[0]
    a=a*float(getattr(ds,'RescaleSlope',1))+float(getattr(ds,'RescaleIntercept',0));return a
def rx_png(ds,H=1500):
    a=pix(ds);m=a>a.min()+1
    lo,hi=np.percentile(a[m] if m.mean()>.2 else a,[1,99.6]);a=np.clip((a-lo)/max(hi-lo,1),0,1)
    if getattr(ds,'PhotometricInterpretation','')=='MONOCHROME1':a=1-a
    a=a**0.95
    im=Image.fromarray((a*255).astype(np.uint8));s=H/im.height
    if s<1:im=im.resize((round(im.width*s),H),Image.LANCZOS)
    return im
def series_files(uid):
    d=f'{TMP}/{uid}'
    if not os.path.isdir(d):c.download_from_selection(seriesInstanceUID=[uid],downloadDir=TMP,quiet=True,dirTemplate='%SeriesInstanceUID')
    return sorted(glob.glob(f'{d}/*.dcm'))
def main(mode=sys.argv[1] if len(sys.argv)>1 else 'todo'):
    meta={}
    if mode in('todo','rx','ver'):
        for key,(uid,k) in IMAGENES.items():
            fs=series_files(uid)
            if mode=='ver':
                for i,f in enumerate(fs):
                    ds=pydicom.dcmread(f);im=rx_png(ds,700);im.save(f'/tmp/rx/{key}_{i}.jpg');print(key,i,getattr(ds,'ViewPosition',''),im.size)
                continue
            ds=pydicom.dcmread(fs[k]);im=rx_png(ds);im.save(f'{OUT}/rx_{key}.jpg',quality=88,optimize=True,progressive=True)
            row=df[df.SeriesInstanceUID==uid].iloc[0]
            meta[key]=dict(w=im.width,h=im.height,col=row.collection_id,lic=row.license_short_name,doi=str(row.source_DOI),sexo=str(getattr(ds,'PatientSex','')),edad=str(getattr(ds,'PatientAge','')),vista=str(getattr(ds,'ViewPosition','')))
            print(key,im.size,row.collection_id)
    if mode in('todo','tc'):
        x=df[(df.collection_id==TC['collection'])&(df.Modality=='CT')&(df.instanceCount==327)].iloc[0];uid=x.SeriesInstanceUID
        fs=[pydicom.dcmread(f) for f in series_files(uid)];fs.sort(key=lambda d:-float(d.ImagePositionPatient[2]))  # de craneal a caudal
        V=np.stack([pix(d) for d in fs]);z=np.array([float(d.ImagePositionPatient[2]) for d in fs])
        body=V>-500;lung=(V<-400)&(V>-1000)
        # tórax: desde 1 cm sobre el vértice pulmonar hasta 2 cm bajo la última imagen con pulmón
        from scipy import ndimage
        def lung_area(a):
            b=ndimage.binary_fill_holes(ndimage.binary_opening(a>-300,iterations=2));return ((a<-500)&b).sum()
        lf=np.array([lung_area(a) for a in V])
        has=np.where(lf>4000)[0];gap=np.where(np.diff(has)>3)[0];has=has[:gap[0]+1] if len(gap) else has;print('  pulmón en cortes',has[0],has[-1]);i0=max(0,has[0]-5);i1=min(len(V)-1,has[-1]+10)
        sel=list(range(i0,i1+1,2))  # cada 4 mm
        # recorte cuadrado alrededor del cuerpo (sin la mesa), igual para todos los cortes
        U=np.zeros((512,512),bool)
        for i in sel:U|=ndimage.binary_opening(V[i]>-300,iterations=3)
        lab,_=ndimage.label(U);big=np.argmax(np.bincount(lab.ravel())[1:])+1;ys,xs=np.where(lab==big)
        cy,cx=(ys.min()+ys.max())/2,(xs.min()+xs.max())/2;half=max(ys.max()-ys.min(),xs.max()-xs.min())/2+10
        y0,x0=int(max(0,cy-half)),int(max(0,cx-half));y1,x1=int(min(512,cy+half)),int(min(512,cx+half))
        def crop(a):  # fuera del cuerpo (mesa, aire) a -1000 HU
            m=ndimage.binary_opening(a>-300,iterations=3);lab,n=ndimage.label(m)
            if n:m=ndimage.binary_fill_holes(lab==np.argmax(np.bincount(lab.ravel())[1:])+1);m=ndimage.binary_dilation(m,iterations=2)
            a=np.where(m,a,-3000);return a[y0:y1,x0:x1]
        S=360;cols=10;rows=(len(sel)+cols-1)//cols
        win={'pulmon':(-600,1500),'mediastino':(40,400),'hueso':(400,1800)}
        for name,(L,W) in win.items():
            A=Image.new('L',(cols*S,rows*S))
            for n,i in enumerate(sel):
                a=np.clip((crop(V[i])-(L-W/2))/W,0,1);im=Image.fromarray((a*255).astype(np.uint8)).resize((S,S),Image.LANCZOS)
                A.paste(im,((n%cols)*S,(n//cols)*S))
            A.save(f'{OUT}/tc_{name}.jpg',quality=86,optimize=True,progressive=True);print(name,A.size,os.path.getsize(f'{OUT}/tc_{name}.jpg')//1024,'KB')
        meta['tc']=dict(n=len(sel),cols=cols,size=S,mm=float(abs(z[sel[1]]-z[sel[0]])),col=TC['collection'],lic=x.license_short_name,doi=str(x.source_DOI),px=float(fs[0].PixelSpacing[0])*(x1-x0)/S)
    if mode!='ver':
        p=f'{OUT}/imagenes_meta.json';old=json.load(open(p)) if os.path.exists(p) else {};old.update(meta);json.dump(old,open(p,'w'),indent=1,ensure_ascii=False)
if __name__=='__main__':main()

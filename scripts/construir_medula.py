import pydicom,numpy as np,struct,io,subprocess,sys,json
from PIL import Image
def header(url):
    raw=subprocess.run(['curl','-s','-r','0-4000000',url],capture_output=True).stdout
    d=pydicom.dcmread(io.BytesIO(raw),stop_before_pixels=True)
    i=raw.find(b'\xe0\x7f\x10\x00')
    # explicit VR OB: tag(4) 'OB'(2) 00 00 len(4)
    assert raw[i+4:i+6]==b'OB'
    start=i+12
    assert raw[start:start+4]==b'\xfe\xff\x00\xe0'
    botlen=struct.unpack('<I',raw[start+4:start+8])[0]
    first=start+8+botlen
    ot=np.frombuffer(d.ExtendedOffsetTable,dtype='<u8');ln=np.frombuffer(d.ExtendedOffsetTableLengths,dtype='<u8')
    return dict(d=d,first=first,ot=ot,ln=ln,cols=-(-d.TotalPixelMatrixColumns//d.Columns),tw=d.Columns,th=d.Rows)
def tile(url,H,r,c):
    k=r*H['cols']+c; o=H['first']+int(H['ot'][k])+8; n=int(H['ln'][k])
    b=subprocess.run(['curl','-s','-r',f'{o}-{o+n-1}',url],capture_output=True).stdout
    return Image.open(io.BytesIO(b)).convert('RGB')
def crop(url,H,x0,y0,x1,y1):
    tw,th=H['tw'],H['th'];out=Image.new('RGB',(x1-x0,y1-y0))
    for r in range(y0//th,(y1-1)//th+1):
        for c in range(x0//tw,(x1-1)//tw+1):
            t=tile(url,H,r,c);out.paste(t,(c*tw-x0,r*th-y0))
    return out
def ann(path):
    d=pydicom.dcmread(path);res={}
    for g in d.AnnotationGroupSequence:
        p=np.frombuffer(g.PointCoordinatesData,dtype='<f4').reshape(-1,4,2)
        res[g.AnnotationGroupLabel]=p
    return d,res

# --- Campos de médula ósea para imagenes.html (img/mic_*.jpg) ---
# Fuente: IDC, colección bonemarrowwsi_pediatricleukemia (CC BY 4.0, doi 10.5281/zenodo.14933087).
# Lee la anotación de consenso (DICOM ANN, cajas con el tipo de célula), elige la ventana de 1000x750 px
# con más células del tipo pedido y baja solo esas teselas del WSI a resolución completa con peticiones Range.
# Uso: python scripts/construir_medula.py <anotacion.dcm> <SeriesInstanceUID del WSI> <tipo> <salida.jpg>
if __name__=='__main__':
    sys.path.insert(0,'.')
    from idc_index import index
    df=index.IDCClient().index
    annf,series,target,out=sys.argv[1:5]
    u=df[df['SeriesInstanceUID']==series].iloc[0]['series_aws_url']
    rows=[l.split() for l in subprocess.run(['s5cmd','--no-sign-request','ls',u],capture_output=True,text=True).stdout.split('\n') if l.strip()]
    U=u.replace('s3://idc-open-data/','https://idc-open-data.s3.amazonaws.com/').replace('*',max(rows,key=lambda r:int(r[2]))[3])
    H=header(U);d,A=ann(annf);P=A[target];cen=np.array([(p.min(0)+p.max(0))/2 for p in P]);W,Hh=1000,750
    best=max(((((cen[:,0]>cx-W/2+40)&(cen[:,0]<cx+W/2-40)&(cen[:,1]>cy-Hh/2+40)&(cen[:,1]<cy+Hh/2-40)).sum(),int(cx-W/2),int(cy-Hh/2)) for cx,cy in cen))
    _,x0,y0=best;crop(U,H,x0,y0,x0+W,y0+Hh).save(out,quality=86)
    for lab,PP in A.items():
        for p in PP:
            a,b=p.min(0),p.max(0)
            if a[0]>x0 and b[0]<x0+W and a[1]>y0 and b[1]<y0+Hh:print(lab,round(float((a[0]+b[0])/2-x0)/W*100,1),round(float((a[1]+b[1])/2-y0)/Hh*100,1))

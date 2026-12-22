"""Pestaña Imágenes: ecografías y endoscopías reales con licencia libre -> img/eco_*.jpg, img/endo_*.jpg

- Ecografía: Imaging Data Commons (NCI) / TCIA, colecciones del Cancer Moonshot Biobank
  CMB-CRC (10.7937/DJG7-GZ87), CMB-LCA (10.7937/3CX3-S132) y CMB-MEL (10.7937/GWSP-WH72), CC BY 4.0,
  CPTAC-STAD (aneurisma de aorta abdominal) y CPTAC-AML (vesícula biliar), CC BY 4.0.
  Se elige una imagen (índice en la serie ordenada por nombre de archivo) y se guarda tal cual, en RGB.
- Endoscopía: HyperKvasir (Borgli et al., Sci Data 2020), CC BY 4.0, imágenes etiquetadas por
  endoscopistas, descargadas una por una de OSF (proyecto mh9sj). Se tapa con negro el recuadro verde
  del navegador del colonoscopio (ScopeGuide) cuando aparece; no se cambia nada más.
Uso: pip install idc-index pydicom pylibjpeg pylibjpeg-libjpeg Pillow numpy
     python scripts/construir_eco_endo.py [eco|endo|todo]
"""
import glob, json, os, sys, urllib.request
import numpy as np
from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, 'img')
TMP = '/tmp/idc_eco'

# nombre: (SeriesInstanceUID, índice de la imagen)
ECO = {
    'eco_rinon':    ('1.3.6.1.4.1.14519.5.2.1.1.23622908919597286371124578383371692895', 9),    # riñón derecho, sagital
    'eco_higado':   ('1.3.6.1.4.1.14519.5.2.1.1.23622908919597286371124578383371692895', 34),   # hígado, transversal (suprahepáticas)
    'eco_vejiga':   ('1.3.6.1.4.1.14519.5.2.1.1.23622908919597286371124578383371692895', 32),   # vejiga, transversal
    'eco_aorta':    ('1.3.6.1.4.1.14519.5.2.1.1.23622908919597286371124578383371692895', 12),   # aorta abdominal, Doppler color
    'eco_derrame':  ('1.3.6.1.4.1.14519.5.2.1.292815029622112450790978260869380719538', 2),     # tórax derecho antes de toracocentesis
    'eco_tvp_gris': ('1.3.6.1.4.1.14519.5.2.1.1.12001412543210832636414809154036501166', 21),   # vena femoral común izq. con trombo
    'eco_tvp_color':('1.3.6.1.4.1.14519.5.2.1.1.12001412543210832636414809154036501166', 39),   # misma vena, Doppler color
    'eco_tiroides': ('1.3.6.1.4.1.14519.5.2.1.301267287981923378289069237998479810808', 27),    # tiroides, transversal
    'eco_hidro':    ('1.3.6.1.4.1.14519.5.2.1.1.19036392303537179201153582958171789930', 15),   # riñón izquierdo con hidronefrosis (informe original)
    'eco_rinon_n':  ('1.3.6.1.4.1.14519.5.2.1.1.19036392303537179201153582958171789930', 26),   # riñón derecho normal, mismo paciente
    'eco_quiste':   ('1.3.6.1.4.1.14519.5.2.1.1.19036392303537179201153582958171789930', 21),   # quiste junto al riñón derecho (2,75 × 2,52 cm)
    'eco_aaa_sag':  ('1.3.6.1.4.1.14519.5.2.1.1078.3754.149824746945575798036553158689', 1),    # CPTAC-STAD, aorta distal sagital con medidas (5,04 × 3,51 cm)
    'eco_aaa_trv':  ('1.3.6.1.4.1.14519.5.2.1.1078.3754.149824746945575798036553158689', 40),   # aorta distal transversal (3,36 × 4,05 cm)
    'eco_aaa_dop':  ('1.3.6.1.4.1.14519.5.2.1.1078.3754.149824746945575798036553158689', 9),    # aorta distal con Doppler de potencia
    'eco_aaa_mid':  ('1.3.6.1.4.1.14519.5.2.1.1078.3754.149824746945575798036553158689', 33),   # aorta media transversal (2,54 cm)
    'eco_vb_long':  ('1.3.6.1.4.1.14519.5.2.1.1427.3349.295481707630631373561827436054', 89),   # CPTAC-AML, vesícula biliar longitudinal
    'eco_vb_trans': ('1.3.6.1.4.1.14519.5.2.1.1427.3349.295481707630631373561827436054', 14),   # vesícula biliar transversal
    'eco_vb_dec':   ('1.3.6.1.4.1.14519.5.2.1.1427.3349.295481707630631373561827436054', 95),   # vesícula en decúbito lateral izquierdo, longitudinal
    'eco_corazon':  ('1.3.6.1.4.1.14519.5.2.1.1.25869676686610164028204351785146127480', 0),    # eje largo paraesternal
}
OSF = 'https://files.osf.io/v1/resources/mh9sj/providers/osfstorage'
LABELED = '/5dfb57dea95d73000a3a1940/'
# nombre: (carpeta de HyperKvasir, archivo)
ENDO = {
    'endo_zlinea':    ('z-line', '8c33a491-979e-4c09-9850-4d552cfd48c7.jpg'),
    'endo_piloro':    ('pylorus', 'a6a760bf-4a61-4559-9e4d-20e14f438019.jpg'),
    'endo_retro_est': ('retroflex-stomach', '4e24f294-a757-44b4-a949-bd8fb25aab2c.jpg'),
    'endo_esofagitis':('esophagitis-b-d', 'cdbfe622-ffe0-462a-bbad-bf2324c4b342.jpg'),
    'endo_barrett':   ('barretts', 'aee0204e-fa72-44f4-82ab-4e89bbaaf67f.jpg'),
    'endo_ciego':     ('cecum', 'aca81159-d0ca-434f-bf53-4ba13e5211a8.jpg'),
    'endo_ileon':     ('ileum', 'c43d6d92-0b9a-4ea2-8241-a93213cec4a1.jpg'),
    'endo_retro_rec': ('retroflex-rectum', 'f5f2f901-66fb-468d-973a-9194d99e1a13.jpg'),
    'endo_polipo':    ('polyps', 'eac4a696-9425-49d6-81f2-ed905353f723.jpg'),
    'endo_cu3':       ('ulcerative-colitis-grade-3', 'a04a585b-21ad-470a-8555-c7e610dd46ea.jpg'),
    'endo_cu1':       ('ulcerative-colitis-grade-1', '7b7f5be4-b003-43a6-814a-bca86cdeb822.jpg'),
    'endo_hemorroides':('hemorrhoids', '9b4c6d39-5302-4ce9-9f36-b616387e3e6d.jpg'),
    'endo_polipo_tenido':('dyed-lifted-polyps', 'cb3b671a-c0c8-43cf-8828-3998b8f66e59.jpg'),
}


def eco(meta):
    import pydicom
    from idc_index import IDCClient
    from pydicom.pixel_data_handlers.util import convert_color_space
    c = IDCClient(); df = c.index
    solo = sys.argv[2:]
    for k, (uid, i) in ECO.items():
        if solo and k not in solo: continue
        d = f'{TMP}/{uid}'
        if not os.path.isdir(d):
            c.download_from_selection(seriesInstanceUID=[uid], downloadDir=TMP, quiet=True, dirTemplate='%SeriesInstanceUID')
        ds = pydicom.dcmread(sorted(glob.glob(f'{d}/*.dcm'))[i])
        a = ds.pixel_array
        if int(getattr(ds, 'NumberOfFrames', 1) or 1) > 1: a = a[0]
        if a.ndim == 2: a = np.stack([a] * 3, -1)
        if str(ds.PhotometricInterpretation).startswith('YBR'):
            a = convert_color_space(a, ds.PhotometricInterpretation, 'RGB')
        im = Image.fromarray(a.astype(np.uint8))
        if im.width > 1400: im = im.resize((1400, round(im.height * 1400 / im.width)), Image.LANCZOS)
        im.save(f'{OUT}/{k}.jpg', quality=88, optimize=True, progressive=True)
        r = df[df.SeriesInstanceUID == uid].iloc[0]
        meta[k] = dict(w=im.width, h=im.height, col=r.collection_id, lic=r.license_short_name, doi=str(r.source_DOI))
        print(k, im.size, r.collection_id)


def tapar_scopeguide(im):
    a = np.asarray(im).copy(); h, w, _ = a.shape
    sub = a[int(h * .55):, :int(w * .45)].astype(int)
    teal = (sub[..., 1] > 120) & (sub[..., 2] > 100) & (sub[..., 0] < 60)
    if teal.sum() > 2000:
        ys, xs = np.where(teal); y0 = int(h * .55) + ys.min()
        a[y0:, :xs.max() + 4] = 0
    return Image.fromarray(a)


def endo(meta):
    def ls(p):
        out, url = [], OSF + p
        while url:
            j = json.load(urllib.request.urlopen(url)); out += j['data']; url = j.get('links', {}).get('next')
        return out
    carpetas = {}
    def walk(p):
        for x in ls(p):
            at = x['attributes']
            if at['kind'] == 'folder':
                if any(at['name'] == v[0] for v in ENDO.values()): carpetas[at['name']] = at['path']
                else: walk(at['path'])
    walk(LABELED)
    for k, (cls, fn) in ENDO.items():
        f = next(x['attributes'] for x in ls(carpetas[cls]) if x['attributes']['name'] == fn)
        raw = urllib.request.urlopen(OSF + f['path']).read()
        im = Image.open(__import__('io').BytesIO(raw)).convert('RGB')
        im = tapar_scopeguide(im)
        if im.width > 1100: im = im.resize((1100, round(im.height * 1100 / im.width)), Image.LANCZOS)
        im.save(f'{OUT}/{k}.jpg', quality=86, optimize=True, progressive=True)
        meta[k] = dict(w=im.width, h=im.height, col='hyperkvasir', lic='CC BY 4.0', clase=cls, archivo=fn)
        print(k, im.size, cls)


def main(mode=sys.argv[1] if len(sys.argv) > 1 else 'todo'):
    p = os.path.join(OUT, 'imagenes_meta.json')
    meta = json.load(open(p)) if os.path.exists(p) else {}
    if mode in ('todo', 'eco'): eco(meta)
    if mode in ('todo', 'endo'): endo(meta)
    json.dump(meta, open(p, 'w'), ensure_ascii=False, indent=1)


if __name__ == '__main__':
    main()

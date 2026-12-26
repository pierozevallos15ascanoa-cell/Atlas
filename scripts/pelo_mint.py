"""Peinados de varón tomados de modelos 3D libres (CC0) de Mint (https://mint.gg/free-3d-hair-models) y
adaptados a la cabeza del avatar (HairSample_Male, VRoid CC0).

Cada archivo GLB de Mint trae el pelo ('Hair') sobre una cabeza de maniquí ('Head', la misma en todos).
1) Una transformación afín lleva la cabeza de Mint a la del avatar (ojos, coronilla, ancho y fondo de la frente).
2) Luego cada vértice del pelo se reubica por su dirección desde el centro de la cabeza del avatar: se mide
   su altura sobre la cabeza de Mint en esa dirección y se pone a la misma altura (escalada) sobre la piel del
   avatar. Así el pelo calza aunque la cabeza de anime sea más grande y redonda que la del maniquí.
La textura del pelo se guarda en gris (la página la tiñe con el color elegido).
Descarga: curl -sL https://mint.gg/free-3d-models/download/<nombre>.glb  (sin cuenta; CC0).
"""
import numpy as np, trimesh
from PIL import Image
from scipy.ndimage import gaussian_filter, map_coordinates
import pelo_mechones as PM

nrm = PM.nrm
# estilo del avatar -> (archivo de Mint, nombre del modelo en Mint)
MINT = {   # estilo -> (archivo de Mint, nombre en Mint, grados que baja la frente)
    'mint_desordenado': ('short-messy-anime-boy-hairstyle', 'Short Messy Anime Boy Hairstyle', 6),
    'mint_capas':       ('mens-messy-medium-hairstyle', "Men's Messy Medium Hairstyle", 6),
    'mint_cortina':     ('mens-curtain-hairstyle', "Men's Curtain Hairstyle", 16),
    'mint_raya':        ('mens-short-side-part-hairstyle', "Men's Short Side Part Hairstyle", 16),
    'mint_pompadour':   ('pompadour-hairstyle', 'Pompadour Hairstyle', 14),
    'mint_cesar':       ('caesar-cut-hairstyle', 'Caesar Cut Hairstyle', 12),
    'mint_rizos':       ('mens-curly-top-undercut-hairstyle', "Men's Curly Top Undercut Hairstyle", 10),
    'mint_emo':         ('emo-side-swept-hairstyle', 'Emo Side Swept Hairstyle', 4),
    'mint_atras':       ('mens-slicked-back-hairstyle', "Men's Slicked Back Hairstyle", 16),
}
URL = 'https://mint.gg/free-3d-models/download/%s.glb'
DIR = '/tmp/mint'

def bajar_glb(fn):
    """Descarga el GLB de Mint (CC0) si no está en /tmp/mint."""
    import os, urllib.request
    os.makedirs(DIR, exist_ok=True); p = f'{DIR}/{fn}.glb'
    if not os.path.exists(p):
        rq = urllib.request.Request(URL % fn, headers={'User-Agent': 'AtlasEstudio/1.0'})
        open(p, 'wb').write(urllib.request.urlopen(rq, timeout=120).read())
    return p

# cabeza del maniquí de Mint (m): ojos, coronilla, ancho y fondo a la altura de la frente
EM = -.015                    # altura de los ojos
TOPM = .104

def cargar(path):
    sc = trimesh.load(path, force='scene')
    H = {m.metadata.get('name'): m for m in sc.dump(concatenate=False)}
    return H['Hair'], H['Head']

def afin(K, head):
    """Escalas y desplazamiento que llevan el maniquí a la cabeza del avatar."""
    V = head.vertices; eyeY = K.eyeY
    sy = (K.C[1] + K.r(np.array([[0, 1., 0]]))[0] - eyeY) / (TOPM - EM)
    ym = EM + (K.C[1] - eyeY) / sy                         # altura del maniquí que corresponde al centro C
    s = V[np.abs(V[:, 1] - ym) < .006]
    xm = (s[:, 0].max() - s[:, 0].min()) / 2; zf, zb = s[:, 2].max(), s[:, 2].min()
    ro = K.r(np.array([[1., 0, 0], [0, 0, 1.], [0, 0, -1.]]))
    sx = ro[0] / xm
    zF, zB = K.C[2] + ro[1], K.C[2] - ro[2]
    sz = (zF - zB) / (zf - zb)
    k = (sx + sz) / 2                                      # escala única (si no, el pelo que cae se estira)
    z0 = (zF + zB) / 2 - (zf + zb) / 2 * k
    def T(P):
        P = np.asarray(P, float)
        return np.stack([P[:, 0] * k, eyeY + (P[:, 1] - EM) * k, z0 + P[:, 2] * k], 1)
    return T, (k, sy)

def radio_malla(mesh, C, D):
    """Distancia desde C a la última intersección con la malla en cada dirección (nan si no toca)."""
    loc, ir, _ = mesh.ray.intersects_location(np.repeat(C[None], len(D), 0), D, multiple_hits=True)
    R = np.full(len(D), np.nan)
    if len(ir):
        d = np.linalg.norm(loc - C, axis=1)
        np.fmax.at(R, ir, d)
    return R

class Campo:
    """Radio de la cabeza del maniquí (ya transformada) en la misma grilla esférica que PM.Cabeza."""
    def __init__(s, K, headT):
        s.K = K; na, nb = K.na, K.nb
        al = np.radians(np.linspace(0, 150, na)); be = np.linspace(-np.pi, np.pi, nb, endpoint=False)
        A, B = np.meshgrid(al, be, indexing='ij')
        D = np.stack([np.sin(A) * np.sin(B), np.cos(A), np.sin(A) * np.cos(B)], -1).reshape(-1, 3)
        R = radio_malla(headT, K.C, D).reshape(na, nb)
        Ro = K.R[:, 3:-3]
        ok = np.isfinite(R); R = np.where(ok, R, Ro)                 # donde el maniquí no llega, la cabeza del avatar
        R = gaussian_filter(R, (1.0, 1.0), mode=('nearest', 'wrap'))
        s.R = np.concatenate([R[:, -3:], R, R[:, :3]], 1)

    def r(s, d):
        K = s.K
        a = np.degrees(np.arccos(np.clip(d[..., 1], -1, 1))); b = np.arctan2(d[..., 0], d[..., 2])
        ia = np.clip(a / 150 * (K.na - 1), 0, K.na - 1); ib = (b + np.pi) / (2 * np.pi) * K.nb + 3
        return map_coordinates(s.R, [ia.ravel(), ib.ravel()], order=3, mode='nearest').reshape(d.shape[:-1])

def construir(K, path, bajar=0, campo_cache={}):
    """Devuelve (V, N, UV, I, textura gris PIL) del pelo de Mint ya calzado en la cabeza del avatar."""
    hair, head = cargar(path)
    T, sc = afin(K, head)
    key = 'campo'
    if key not in campo_cache:
        hT = head.copy(); hT.vertices = T(head.vertices)
        campo_cache[key] = Campo(K, hT)
    F = campo_cache[key]
    P = T(hair.vertices)
    d = nrm(P - K.C); r = np.linalg.norm(P - K.C, axis=1)
    rm = F.r(d); ro = K.r(d)
    h = r - rm                                              # altura sobre la cabeza del maniquí
    k = np.clip(ro / rm, .8, 1.6)
    h2 = np.where(h > 0, h * (.6 + .4 * k), h)              # el volumen crece algo menos que la cabeza
    debajo = np.degrees(np.arccos(np.clip(d[:, 1], -1, 1))) > 148
    if bajar:                                               # baja el nacimiento del pelo en la frente (cabeza de anime: frente más alta)
        al = np.arccos(np.clip(d[:, 1], -1, 1)); be = np.arctan2(d[:, 0], d[:, 2])
        w = (.5 + .5 * np.cos(be)) ** 1.5 * np.sin(np.pi * np.clip(al / np.radians(118), 0, 1))
        al = al + np.radians(bajar) * w
        d = np.stack([np.sin(al) * np.sin(be), np.cos(al), np.sin(al) * np.cos(be)], 1)
        ro = K.r(d)
    Pn = K.C + d * (ro + h2)[:, None]
    Pn = np.where(debajo[:, None], P, Pn)
    # piso: nada por debajo de 1,5 mm sobre la piel del avatar
    rr = np.linalg.norm(Pn - K.C, axis=1); fl = ro + .0015
    Pn = np.where(((rr < fl) & ~debajo)[:, None], K.C + d * fl[:, None], Pn)
    m = trimesh.Trimesh(Pn, hair.faces, process=False)
    N = m.vertex_normals.copy()
    UV = np.asarray(hair.visual.uv, float).copy(); UV[:, 1] = 1 - UV[:, 1]      # glTF: v hacia abajo
    tex = hair.visual.material.baseColorTexture.convert('RGB')
    a = np.asarray(tex).astype(float) / 255
    g = (a @ np.array([.2126, .7152, .0722]))
    lo, hi = np.percentile(g, 2), np.percentile(g, 99.5)
    g = .40 + .50 * np.clip((g - lo) / (hi - lo + 1e-9), 0, 1) ** .9     # gris con contraste moderado (la página tiñe)
    img = Image.fromarray((g * 255).astype('u1')).convert('RGB')
    return Pn, N, UV, np.asarray(hair.faces), img

# capa corta oscura debajo (pelo_varon.fade): tapa el cuero cabelludo entre mechones; altura del degradado por ángulo
TAPER_DEF = [(0, .09), (60, .06), (90, .05), (130, .03), (180, .01)]
TAPER = {'mint_cesar': [(0, .09), (60, .07), (90, .065), (130, .05), (180, .035)],
         'mint_rizos': [(0, .09), (60, .075), (90, .075), (130, .06), (180, .045)]}

def _celdas(K, P):
    d = nrm(P - K.C)
    a = np.degrees(np.arccos(np.clip(d[:, 1], -1, 1))); b = np.arctan2(d[:, 0], d[:, 2])
    ia = np.clip(np.round(a / 150 * (K.na - 1)).astype(int), 0, K.na - 1)
    ib = np.round((b + np.pi) / (2 * np.pi) * K.nb).astype(int) % K.nb
    return ia, ib

def recortar_fade(K, Vf, If, Ph, Ih, dil=2, ero=3):
    """Quita de la capa corta los triángulos que el pelo de Mint no tapa (si no, asoma como franja en la frente)."""
    from scipy.ndimage import binary_dilation, binary_erosion, binary_closing
    C = np.concatenate([Ph, Ph[Ih].mean(1)])
    ia, ib = _celdas(K, C)
    m = np.zeros((K.na, K.nb), bool); m[ia, ib] = True
    m = np.concatenate([m[:, -16:], m, m[:, :16]], 1)
    m = np.concatenate([np.ones((12, m.shape[1]), bool), m])              # el polo (coronilla) siempre tapado
    m = binary_closing(binary_dilation(m, iterations=dil), iterations=9)   # cierra rayas y huecos angostos (no se ve el cuero cabelludo)
    m = binary_erosion(m, iterations=ero)[12:, 16:-16]
    ja, jb = _celdas(K, Vf)
    ok = m[ja, jb]
    return If[ok[If].all(1)]

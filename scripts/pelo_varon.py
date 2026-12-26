"""Cortes de cabello de varón hechos con código (esquema) sobre la cabeza del modelo CC0 HairSample_Male.

La cabeza se describe por su radio en cada dirección desde un centro (cara + parte de atrás del cuerpo).
Cada corte es una pila de capas: una capa corta pegada al cuero cabelludo con degradado (fade: se va
abriendo en puntitos hasta dejar ver la piel) y una o dos capas de mechones encima, con volumen arriba,
puntas que caen sobre la frente y los lados (capas, textura), barrido hacia un lado, raya, ondas o copete.
Guía de estilos: cortes de barbería comunes (crop texturizado, fade, copete, raya al lado, cortina, ondas);
las fotos de referencia que mandó Piero solo sirvieron para saber qué forma tiene cada corte.
"""
import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter, gaussian_filter1d
import trimesh

def sstep(a, b, x):
    t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)

def periodic(points, th, sim=True):
    """Interpolación periódica de [(grados, valor)] en ángulos th (rad, 0 = frente, + = izquierda del modelo).
    sim=True: la lista va de 0 a 180 y vale igual a los dos lados."""
    P = sorted(points)
    if sim: P = sorted(P + [(-a, v) for a, v in P if 0 < a < 180])
    a = np.array([p[0] for p in P], float); v = np.array([p[1] for p in P], float)
    a = np.concatenate([a - 360, a, a + 360]); v = np.concatenate([v, v, v])
    return np.interp(np.degrees(th), a, v)

# nacimiento natural del pelo (alturas respecto del centro de los ojos, en m)
NACE = [(0, .085), (30, .083), (50, .075), (64, .052), (70, -.012), (79, -.014), (85, .030), (108, .030), (122, -.020), (145, -.050), (180, -.062)]
def fade(taper, **k):
    """Capa corta con degradado: opaca por encima de `taper` y abierta en puntitos hacia el nacimiento."""
    d = dict(linea=NACE, puntas=[(0, .003), (180, .003)], grosor=dict(arriba=.0046, frente=.0044, lado=.0042, atras=.0046),
             mechones=150, cresta=0, eje=(0, .92, -.38), rnd=.3, tex='fade', taper=taper, ol=0, seed=11)
    d.update(k); return d
G = lambda a, f, l, t: dict(arriba=a, frente=f, lado=l, atras=t)

EST = {
  'textura': dict(nombre='Textura', capas=[
      fade([(0, .09), (60, .06), (90, .048), (130, .02), (180, .0)]),
      dict(linea=[(0, .084), (35, .080), (55, .072), (72, .062), (95, .058), (125, .040), (155, .012), (180, .000)],
           puntas=[(0, .052), (25, .048), (50, .034), (75, .022), (110, .024), (150, .030), (180, .034)],
           grosor=G(.030, .024, .012, .016), mechones=22, cresta=.005, barrido=.30, eje=(0, .9, -.44), rnd=.42, seed=4),
      dict(linea=[(0, .110), (60, .108), (100, .100), (180, .070)], puntas=[(0, .045), (70, .032), (180, .030)],
           grosor=G(.036, .030, .020, .022), mechones=14, cresta=.006, barrido=.42, eje=(0, .9, -.44), rnd=.5, seed=9)]),
  'crop': dict(nombre='Crop con fade', capas=[
      fade([(0, .09), (60, .075), (90, .075), (130, .055), (180, .035)]),
      dict(linea=[(0, .080), (40, .078), (62, .076), (95, .076), (130, .062), (180, .040)],
           puntas=[(0, .034), (30, .032), (60, .022), (95, .016), (180, .020)],
           grosor=G(.022, .020, .012, .014), mechones=30, cresta=.0045, barrido=0, eje=(0, .95, -.3), rnd=.55, seed=5),
      dict(linea=[(0, .105), (70, .102), (180, .085)], puntas=[(0, .026), (90, .02), (180, .02)],
           grosor=G(.027, .025, .017, .019), mechones=18, cresta=.005, barrido=.05, eje=(0, .95, -.3), rnd=.6, seed=13)]),
  'copete': dict(nombre='Copete', capas=[
      fade([(0, .09), (60, .07), (90, .068), (130, .045), (180, .025)]),
      dict(linea=[(0, .086), (40, .082), (70, .076), (110, .072), (150, .052), (180, .036)],
           puntas=[(0, .000), (40, .000), (70, .012), (110, .016), (180, .020)], suave=[(0, 1), (45, 1), (75, 0), (180, 0)],
           grosor=G(.030, .046, .012, .014), mechones=26, cresta=.004, barrido=0, eje=(0, .6, -.8), rnd=.3, seed=6)]),
  'raya': dict(nombre='Raya al lado', capas=[
      fade([(0, .09), (60, .04), (90, .03), (130, .0), (180, -.025)], raya_de=((-.34, .9, -.27), 2.4)),
      dict(linea=[(0, .082), (35, .080), (55, .072), (68, .052), (82, .036), (102, .036), (125, .002), (150, -.030), (180, -.044)],
           puntas=[(0, .018), (40, .018), (70, .012), (110, .012), (180, .016)], suave=[(0, .6), (40, .6), (70, 0), (180, 0)],
           grosor=G(.022, .024, .009, .011), mechones=28, cresta=.003, barrido=0, eje=(-.34, .9, -.27), rnd=.25, seed=7, raya=3.2)]),
  'cortina': dict(nombre='Cortina', capas=[
      fade([(0, .09), (60, .03), (90, .02), (130, -.01), (180, -.035)], raya_de=((0, .96, .28), 2.6)),
      dict(linea=[(0, .084), (30, .072), (50, .060), (66, .040), (82, .020), (102, .020), (125, -.010), (150, -.036), (180, -.050)],
           puntas=[(0, .000), (10, .040), (28, .060), (48, .052), (68, .030), (100, .026), (150, .026), (180, .030)],
           grosor=G(.026, .022, .014, .016), mechones=26, cresta=.004, barrido=0, eje=(0, .96, .28), rnd=.3, seed=8, raya=3.6, abre=.5)]),
  'ondas': dict(nombre='Ondas', capas=[
      fade([(0, .09), (60, .0), (90, -.01), (130, -.03), (180, -.055)]),
      dict(linea=[(0, .076), (35, .070), (55, .060), (70, .030), (90, .002), (120, -.012), (150, -.040), (180, -.056)],
           puntas=[(0, .046), (40, .046), (70, .036), (100, .036), (150, .040), (180, .044)],
           grosor=G(.032, .026, .020, .022), mechones=24, cresta=.006, onda=.10, barrido=.12, eje=(0, .9, -.44), rnd=.5, seed=10),
      dict(linea=[(0, .108), (70, .100), (180, .060)], puntas=[(0, .04), (90, .036), (180, .036)],
           grosor=G(.039, .032, .027, .029), mechones=15, cresta=.007, onda=.13, barrido=.2, eje=(0, .9, -.44), rnd=.55, seed=12)]),
  'rapado': dict(nombre='Rapado', capas=[
      fade([(0, .09), (60, .07), (90, .065), (130, .04), (180, .02)]),
      dict(linea=[(0, .088), (40, .085), (62, .080), (95, .074), (130, .056), (180, .034)], puntas=[(0, .004), (180, .004)],
           grosor=G(.0085, .008, .0072, .0075), mechones=110, cresta=.0006, eje=(0, .95, -.3), rnd=.2, tex='fino', seed=3,
           suave=[(0, 1), (180, 1)])]),
}

def cabeza(M):
    F = M['meshes']['Face']; B = M['meshes']['Body']
    sk = np.unique(np.concatenate([p['I'].ravel() for p in F['prims'] if 'SKIN' in p['mat']]))
    fs = F['P'][sk]; y0 = fs[:, 1].min()
    bs = np.unique(np.concatenate([p['I'].ravel() for p in B['prims'] if 'SKIN' in p['mat']]))
    bp = B['P'][bs]; bp = bp[(bp[:, 1] > y0 + .02)]
    ew = np.unique(np.concatenate([p['I'].ravel() for p in F['prims'] if 'EyeWhite' in p['mat']]))
    eyeY = F['P'][ew][:, 1].mean()
    tri = []
    for msh in (F, B):
        for p in msh['prims']:
            if 'SKIN' in p['mat']: tri.append((msh['P'], p['I'].reshape(-1, 3)))
    V = np.concatenate([t[0] for t in tri]); off = np.cumsum([0] + [len(t[0]) for t in tri])[:-1]
    T = np.concatenate([t[1] + o for t, o in zip(tri, off)])
    return dict(tm=trimesh.Trimesh(V, T, process=False), pts=np.concatenate([fs, bp]), eyeY=eyeY, f0=fs.min(0), f1=fs.max(0))

def radio(H, C, D):
    """Radio de la cabeza desde C en las direcciones D (N,3): último impacto de un rayo que sale de C."""
    org = np.repeat(C[None], len(D), 0)
    loc, ri, _ = H['tm'].ray.intersects_location(org, D, multiple_hits=True)
    R = np.full(len(D), np.nan)
    if len(ri):
        d = np.einsum('ij,ij->i', loc - C, D[ri]); k = d < .165      # solo la cabeza (no hombros)
        np.fmax.at(R, ri[k], d[k])
    bad = np.isnan(R)
    if bad.any():
        P = H['pts'] - C; r = np.linalg.norm(P, axis=1); u = P / r[:, None]
        c = D[bad] @ u.T; w = np.where((c > np.cos(.25)) & (r[None] < .165), r[None] * c, 0).max(1); R[bad] = np.where(w > 0, w, .09)
    return R

def capa(H, C, E):
    """Una capa de cabello: cáscara desde el remolino (polo del eje) hasta la línea `linea` + puntas."""
    rng = np.random.default_rng(E.get('seed', 3)); eyeY = H['eyeY']
    a = np.array(E['eje'], float); a /= np.linalg.norm(a)
    e1 = np.array([0, 0, 1.]) - a * a[2]; e1 /= np.linalg.norm(e1); e2 = np.cross(a, e1)
    if e2[0] < 0: e2 = -e2
    fino = E.get('tex') == 'fade'
    NA, NF, NR = ((288, 80, 34) if E.get('raya_de') else (144, 80, 22)) if fino else (216, 90, 32)
    TH = np.linspace(-np.pi, np.pi, NA, endpoint=False); PH = np.linspace(0., 2.75, NF)
    abierta = bool(E.get('raya'))
    if abierta: TH = np.linspace(0, 2 * np.pi, NA)          # la malla se abre en θ = 0: la raya
    def dirs(t, p):
        return (np.cos(p)[..., None] * a + np.sin(p)[..., None] * (np.cos(t)[..., None] * e1 + np.sin(t)[..., None] * e2))
    TT, PP = np.meshgrid(TH, PH, indexing='ij')
    D = dirs(TT, PP).reshape(-1, 3)
    R = gaussian_filter(radio(H, C, D).reshape(NA, NF), (1.2, 1.0), mode=('wrap', 'nearest'))
    X = C + D.reshape(NA, NF, 3) * R[..., None]
    thw = np.arctan2(X[..., 0], X[..., 2])
    inside = X[..., 1] > eyeY + periodic(E['linea'], thw)
    fmax = np.empty(NA)
    for j in range(NA):
        k = np.where(~inside[j])[0]; k = k[k > 2]
        fmax[j] = PH[k[0]] if len(k) else PH[-1]
    fmax = gaussian_filter1d(fmax, 1.5, mode='wrap')
    # mechones de ancho distinto con largo al azar
    nl = E['mechones']; lk = rng.uniform(1 - E['rnd'], 1 + E['rnd'], nl)
    wd = rng.uniform(.55, 1.45, nl); bk = np.concatenate([[0], np.cumsum(wd)]); bk = bk / bk[-1] * 2 * np.pi - np.pi + rng.uniform(0, 2 * np.pi / nl)
    def lockpos(t):
        t = (t - bk[0]) % (2 * np.pi) + bk[0]; return np.interp(t, bk, np.arange(nl + 1))
    fpos = lockpos(TH); li = np.floor(fpos).astype(int) % nl; tri = 1 - np.abs(2 * (fpos - np.floor(fpos)) - 1)
    jb = np.clip(np.searchsorted(PH, fmax), 0, NF - 1)
    thb = thw[np.arange(NA), jb]; Rb = R[np.arange(NA), jb]
    L = periodic(E['puntas'], thb) * lk[li] * tri ** 1.5
    fend = fmax + L / np.maximum(Rb, .05)
    s = np.linspace(0, 1, NR)
    F2 = PH[0] + (fend[:, None] - PH[0]) * s[None]
    TH2 = np.repeat(TH[:, None], NR, 1)
    if E.get('barrido'):   # las puntas de adelante se van hacia un lado (izquierda del modelo)
        TH2 = TH2 + E['barrido'] * np.cos(thb)[:, None].clip(0, 1) ** 1.5 * sstep(.5, 1, s)[None]
    if E.get('abre'):     # cortina: las puntas de adelante se abren hacia los dos lados desde la raya
        TH2 = TH2 + E['abre'] * np.tanh(np.sin(TH) * 6)[:, None] * sstep(.35, 1, s)[None]
    ph = rng.uniform(0, 2 * np.pi, nl)
    if E.get('onda'):      # ondas: cada mechón serpentea con su propia fase
        TH2 = TH2 + E['onda'] * np.sin(s[None] * 2 * np.pi * 1.6 + ph[li][:, None]) * sstep(.25, .8, s)[None]
    if abierta:            # cada lado de la raya se aparta de ella
        pz = np.radians(E['raya']) * .5; wp = np.radians(28)
        TH2 = TH2 + pz * (np.exp(-(TH / wp) ** 2) - np.exp(-((2 * np.pi - TH) / wp) ** 2))[:, None] * sstep(.03, .14, s)[None]
    D2 = dirs(TH2, F2)
    R2 = gaussian_filter(radio(H, C, D2.reshape(-1, 3)).reshape(NA, NR), (1.0, 1.2), mode=('wrap', 'nearest'))
    P2 = C + D2 * R2[..., None]
    th2 = np.arctan2(P2[..., 0], P2[..., 2])
    g = E['grosor']
    fr_ = np.cos(th2).clip(0, 1) ** 2; back = (-np.cos(th2)).clip(0, 1) ** 1.5; side = np.abs(np.sin(th2)) ** 2
    top = sstep(eyeY + .03, eyeY + .14, P2[..., 1])
    gros = top * (g['arriba'] * (1 - fr_) + g['frente'] * fr_) + (1 - top) * (g['lado'] * side + g['atras'] * back + g['frente'] * fr_ * .7) / np.maximum(side + back + fr_ * .7, 1e-3)
    # borde: puntas que se afinan (o redondeado, 'suave', p. ej. el copete o el rapado)
    sv = periodic(E.get('suave', [(0, 0), (180, 0)]), thb)[:, None]
    ed_p = 1 - sstep(.78, 1.0, s)[None] * .9; ed_s = 1 - sstep(.55, 1.0, s)[None] ** 1.3
    ed = ed_p * (1 - sv) + ed_s * sv
    fpos2 = lockpos(TH2); fr2 = fpos2 - np.floor(fpos2)
    cr = E['cresta'] * (1 - (2 * fr2 - 1) ** 2) * sstep(.12, .45, s)[None]
    if E.get('onda'): cr = cr * (1 + .5 * np.sin(s[None] * 2 * np.pi * 2.3 + ph[li][:, None]))
    piso = .0012 if fino else .0068            # las capas de arriba nunca se hunden bajo el fade
    T2 = np.maximum(gros * ed + cr * (.4 + .6 * ed), piso * (1 - .6 * sv * sstep(.9, 1, s)[None])) + (0 if fino else .0006)
    if abierta:            # el borde de cada lado baja hasta la piel (sin escalón)
        d0 = np.minimum(TH, 2 * np.pi - TH)[:, None]
        gq = np.exp(-(d0 / np.radians(4.5)) ** 2) * sstep(.03, .14, s)[None]
        T2 = T2 * (1 - gq) + .0012 * gq
    Pout = C + D2 * (R2 + T2)[..., None]
    I = []
    for j in range(NA - 1 if abierta else NA):
        j2 = (j + 1) % NA
        for k in range(NR - 1):
            a0 = j * NR + k; b0 = j2 * NR + k; I += [a0, a0 + 1, b0, b0, a0 + 1, b0 + 1]
    I = np.array(I).reshape(-1, 3); V = Pout.reshape(-1, 3)
    N = trimesh.Trimesh(V, I, process=False).vertex_normals.copy(); N[np.einsum('ij,ij->i', N, V - C) < 0] *= -1
    if fino:   # fade: v = 0 sobre la línea del degradado, 1 en el nacimiento; u en mosaico alrededor
        yt = eyeY + periodic(E['taper'], th2); yl = eyeY + periodic(E['linea'], th2)
        v = np.clip((yt - P2[..., 1]) / np.maximum(yt - yl, .004), 0, 1) * sstep(.75, 1.1, np.abs(th2))   # adelante, sin degradado
        if E.get('raya_de'):   # se ve la piel en la raya de la capa de arriba (eje del remolino de esa capa, ancho en grados)
            ax, wr = E['raya_de']; ax = np.array(ax, float); ax /= np.linalg.norm(ax)
            f1 = np.array([0, 0, 1.]) - ax * ax[2]; f1 /= np.linalg.norm(f1); nn = np.cross(ax, f1)
            dd = P2 - C; dd /= np.linalg.norm(dd, axis=-1, keepdims=True)
            m = np.exp(-(np.arcsin(np.clip(dd @ nn, -1, 1)) / np.radians(wr * .8)) ** 2) * (dd @ f1 > .05) * (dd @ ax > .1)
            v = np.maximum(v, m)
        U = np.stack([(TH2 + np.pi) / (2 * np.pi) * 8, .03 + .94 * v], -1).reshape(-1, 2)   # sin tocar el borde (la textura se repite)
    else:
        U = np.stack([fpos2, np.repeat(s[None], NA, 0)], -1).reshape(-1, 2)
    return V, N, U, I

def construir(M, estilo):
    """Devuelve [(V, N, UV, I, textura, contorno)] por capa."""
    H = cabeza(M); eyeY = H['eyeY']
    C = np.array([0, eyeY + .035, (H['f0'][2] + H['f1'][2]) / 2 - .065])
    out = []
    for E in EST[estilo]['capas']:
        V, N, U, I = capa(H, C, E)
        out.append((V, N, U, I, E.get('tex', 'mechon'), E.get('ol', 1)))
    return out

def textura(tipo='mechon', seed=1, w=256, h=512):
    """Texturas grises (se tiñen en la página):
    mechon = UN mechón (se repite en cada uno: unión oscura a los lados, rayas finas, brillo en banda, punta oscura);
    fino = lo mismo, suave (rapado); fade = pelo muy corto que se abre en puntitos (alfa) hacia v = 1."""
    rng = np.random.default_rng(seed)
    if tipo == 'fade':   # degradado suave (la página lo dibuja translúcido): pelo muy corto que deja ver la piel abajo
        w = h = 128
        v = np.linspace(0, 1, h)[:, None]
        n = gaussian_filter(rng.normal(0, 1, (h, w)), .8, mode='wrap'); n /= n.std()
        al = np.clip((1 - sstep(.03, .97, v)) ** 1.15 * (1 + .12 * n), 0, 1); al[-4:] = 0
        lum = .42 + .03 * n
        rgb = np.clip(np.repeat(lum[..., None], 3, -1), 0, 1)
        return Image.fromarray((np.dstack([rgb, al[..., None]]) * 255).astype('u1'), 'RGBA')
    fino = tipo == 'fino'
    u = np.linspace(0, 1, w, endpoint=False)[None]; v = np.linspace(0, 1, h)[:, None]
    x = gaussian_filter1d(rng.normal(0, 1, w), 1.3 if fino else 2.0, mode='wrap'); x /= x.std() + 1e-9
    edge = np.exp(-(np.minimum(u, 1 - u) / (.07 if not fino else .05)) ** 2)
    base = .56 + .05 * x[None] - (.17 if not fino else .05) * edge * sstep(.02, .25, v)
    band = np.exp(-((v - .30 - .05 * np.sin(u * 2 * np.pi)) / .05) ** 2) * (1 - edge)
    img = base + (.22 if not fino else .07) * band * (.7 + .3 * (x[None] > 0)) - .08 * sstep(.8, 1, v) - .04 * (1 - sstep(0, .1, v))
    return Image.fromarray((np.clip(img, 0, 1) * 255).astype('u1')).convert('RGB')

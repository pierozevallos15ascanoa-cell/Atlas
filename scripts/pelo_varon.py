"""Cortes de cabello de varón hechos con código (esquema) sobre la cabeza del modelo CC0 HairSample_Male.

La cabeza se describe por su radio en cada dirección desde un centro (cara + parte de atrás del cuerpo).
El cabello es una cáscara sobre el cuero cabelludo con un grosor por región, mechones en relieve
(cresta redondeada por mechón) y puntas en el borde, como el cabello de anime. Cada estilo define
la línea de nacimiento del pelo (por ángulo alrededor de la cabeza), el grosor y el largo de las puntas.
"""
import numpy as np
from PIL import Image, ImageFilter
from scipy.ndimage import gaussian_filter, gaussian_filter1d
import trimesh

def sstep(a, b, x):
    t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)

def periodic(points, th):
    """Interpolación periódica de [(grados, valor)] para ángulos th (rad, 0 = frente, + = izquierda del modelo)."""
    P = sorted(points); a = np.array([p[0] for p in P], float); v = np.array([p[1] for p in P], float)
    a = np.concatenate([a - 360, a, a + 360]); v = np.concatenate([v, v, v])
    return np.interp(np.degrees(th), a, v)

# --- estilos: alturas relativas al centro de los ojos (m); grosor en m; ángulos en grados (simétricos salvo 'asim')
EST = {
  'clasico': dict(nombre='Clásico',
      linea=[(0, .080), (30, .078), (50, .070), (66, .045), (72, -.022), (80, -.022), (86, .032), (108, .030), (122, -.022), (145, -.050), (180, -.062)],
      puntas=[(0, .028), (40, .022), (60, .006), (75, .008), (100, .008), (140, .020), (180, .026)],
      grosor=dict(arriba=.020, frente=.016, lado=.006, atras=.009), mechones=26, cresta=.0032, barrido=.22, eje=(0, .91, -.42), rnd=.35),
  'flequillo': dict(nombre='Flequillo',
      linea=[(0, .072), (35, .066), (55, .050), (68, .020), (76, -.020), (84, -.010), (95, .010), (118, .000), (140, -.040), (180, -.064)],
      puntas=[(0, .044), (30, .042), (50, .030), (62, .016), (80, .016), (110, .020), (150, .022), (180, .026)],
      grosor=dict(arriba=.024, frente=.019, lado=.012, atras=.014), mechones=24, cresta=.0040, barrido=.06, eje=(0, .9, -.44), rnd=.3),
  'atras': dict(nombre='Hacia atrás',
      linea=[(0, .086), (30, .084), (50, .076), (66, .050), (72, -.020), (80, -.020), (86, .032), (108, .030), (122, -.022), (145, -.050), (180, -.060)],
      puntas=[(0, .000), (45, .000), (60, .004), (75, .006), (100, .008), (140, .018), (180, .024)],
      grosor=dict(arriba=.022, frente=.030, lado=.007, atras=.011), mechones=30, cresta=.0026, barrido=0, eje=(0, .62, -.78), rnd=.25, borde_suave=1),
  'rapado': dict(nombre='Rapado',
      linea=[(0, .088), (30, .086), (50, .078), (66, .055), (72, .000), (80, .000), (86, .032), (108, .030), (122, -.020), (145, -.048), (180, -.058)],
      puntas=[(0, .004), (180, .004)],
      grosor=dict(arriba=.007, frente=.006, lado=.0032, atras=.0036), mechones=110, cresta=.0006, barrido=0, eje=(0, .95, -.3), rnd=.2, fino=1),
}

def cabeza(M):
    F = M['meshes']['Face']; B = M['meshes']['Body']
    sk = np.unique(np.concatenate([p['I'].ravel() for p in F['prims'] if 'SKIN' in p['mat']]))
    fs = F['P'][sk]; y0 = fs[:, 1].min()
    bs = np.unique(np.concatenate([p['I'].ravel() for p in B['prims'] if 'SKIN' in p['mat']]))
    bp = B['P'][bs]; bp = bp[(bp[:, 1] > y0 + .02)]
    ew = np.unique(np.concatenate([p['I'].ravel() for p in F['prims'] if 'EyeWhite' in p['mat']]))
    eyeY = F['P'][ew][:, 1].mean()
    # mallas para los rayos (cara + cuerpo de la cabeza)
    tri = []
    for msh in (F, B):
        for p in msh['prims']:
            if 'SKIN' in p['mat']: tri.append((msh['P'], p['I'].reshape(-1, 3)))
    V = np.concatenate([t[0] for t in tri]); off = np.cumsum([0] + [len(t[0]) for t in tri])[:-1]
    T = np.concatenate([t[1] + o for t, o in zip(tri, off)])
    tm = trimesh.Trimesh(V, T, process=False)
    pts = np.concatenate([fs, bp])
    return dict(tm=tm, pts=pts, eyeY=eyeY, f0=fs.min(0), f1=fs.max(0))

def radio(H, C, D):
    """Radio de la cabeza desde C en las direcciones D (N,3): último impacto de un rayo que sale de C."""
    org = np.repeat(C[None], len(D), 0)
    loc, ri, _ = H['tm'].ray.intersects_location(org, D, multiple_hits=True)
    R = np.full(len(D), np.nan)
    if len(ri):
        d = np.einsum('ij,ij->i', loc - C, D[ri]); k = d < .165      # solo la cabeza (no hombros)
        np.fmax.at(R, ri[k], d[k])
    # sin impacto (cuello abierto): radio por cono sobre los puntos
    bad = np.isnan(R)
    if bad.any():
        P = H['pts'] - C; r = np.linalg.norm(P, axis=1); u = P / r[:, None]
        c = D[bad] @ u.T; w = np.where((c > np.cos(.25)) & (r[None] < .165), r[None] * c, 0).max(1); R[bad] = np.where(w > 0, w, .09)
    return R

def construir(M, estilo, seed=3):
    E = EST[estilo]; rng = np.random.default_rng(seed)
    H = cabeza(M); eyeY = H['eyeY']
    C = np.array([0, eyeY + .035, (H['f0'][2] + H['f1'][2]) / 2 - .065])
    a = np.array(E['eje'], float); a /= np.linalg.norm(a)
    e1 = np.array([0, 0, 1.]) - a * a[2]; e1 /= np.linalg.norm(e1); e2 = np.cross(a, e1)   # e1 al frente, e2 a la izquierda (+x)
    if e2[0] < 0: e2 = -e2
    NA, NF = 288, 100
    TH = np.linspace(-np.pi, np.pi, NA, endpoint=False)
    PH = np.linspace(0., 2.75, NF)
    TT, PP = np.meshgrid(TH, PH, indexing='ij')
    def dirs(t, p):
        return (np.cos(p)[..., None] * a + np.sin(p)[..., None] * (np.cos(t)[..., None] * e1 + np.sin(t)[..., None] * e2))
    D = dirs(TT, PP).reshape(-1, 3)
    R = radio(H, C, D).reshape(NA, NF)
    R = gaussian_filter(R, (1.2, 1.0), mode=('wrap', 'nearest'))
    X = C + D.reshape(NA, NF, 3) * R[..., None]
    thw = np.arctan2(X[..., 0], X[..., 2])          # ángulo alrededor de la cabeza (mundo)
    yl = eyeY + periodic(E['linea'], thw)
    inside = X[..., 1] > yl
    # primer φ (por columna) en que la cáscara cruza la línea del pelo
    fmax = np.empty(NA)
    for j in range(NA):
        k = np.where(~inside[j])[0]; k = k[k > 3]
        fmax[j] = PH[k[0]] if len(k) else PH[-1]
    fmax = gaussian_filter1d(fmax, 1.5, mode='wrap')
    # mechones: puntas triangulares en el borde con largo variable
    nl = E['mechones']; lk = rng.uniform(1 - E['rnd'], 1 + E['rnd'], nl)
    # mechones de ancho distinto (como en el dibujo): límites con anchos al azar
    wd = rng.uniform(.55, 1.45, nl); bk = np.concatenate([[0], np.cumsum(wd)]); bk = bk / bk[-1] * 2 * np.pi - np.pi + rng.uniform(0, 2 * np.pi / nl)
    def lockpos(t):
        t = (t - bk[0]) % (2 * np.pi) + bk[0]; return np.interp(t, bk, np.arange(nl + 1))
    fpos = lockpos(TH)
    li = np.floor(fpos).astype(int) % nl; fr = fpos - np.floor(fpos)
    tri = 1 - np.abs(2 * fr - 1)                      # 0 en la unión de dos mechones, 1 en la punta
    # largo de la punta en metros convertido a ángulo: Δφ ≈ L / R
    thc = np.arctan2(C[0] + np.sin(TH) * e2[0], 1)   # aproximación: usar el ángulo de la columna en el borde
    jb = np.clip(np.searchsorted(PH, fmax), 0, NF - 1)
    thb = thw[np.arange(NA), jb]
    L = periodic(E['puntas'], thb) * lk[li] * tri ** 1.6
    Rb = R[np.arange(NA), jb]
    fend = fmax + L / np.maximum(Rb, .05)
    # malla: filas desde el remolino hasta la punta de cada columna
    NR = 46
    s = np.linspace(0, 1, NR)
    F2 = PH[0] + (fend[:, None] - PH[0]) * s[None]        # (NA,NR)
    TH2 = np.repeat(TH[:, None], NR, 1)
    # barrido de las puntas (flequillo hacia un lado): desplaza θ hacia el borde
    sw = E.get('barrido', 0)
    if sw:
        front = np.cos(thb)[:, None].clip(0, 1) ** 2
        TH2 = TH2 + sw * front * sstep(.55, 1, s)[None] * np.sign(np.sin(np.pi / 2 + .0001))
    D2 = dirs(TH2, F2)
    R2 = np.empty((NA, NR))
    flat = D2.reshape(-1, 3); R2 = radio(H, C, flat).reshape(NA, NR)
    R2 = gaussian_filter(R2, (1.0, 1.2), mode=('wrap', 'nearest'))
    P2 = C + D2 * R2[..., None]
    th2 = np.arctan2(P2[..., 0], P2[..., 2])
    g = E['grosor']
    fr_ = np.cos(th2).clip(0, 1) ** 2                       # frente
    back = (-np.cos(th2)).clip(0, 1) ** 1.5
    side = np.abs(np.sin(th2)) ** 2
    top = sstep(eyeY + .03, eyeY + .14, P2[..., 1])
    gros = top * (g['arriba'] * (1 - fr_) + g['frente'] * fr_) + (1 - top) * (g['lado'] * side + g['atras'] * back + g['frente'] * fr_ * .7) / np.maximum(side + back + fr_ * .7, 1e-3)
    # al borde: se afina hasta pegarse a la piel (suave si 'borde_suave')
    ed = 1 - sstep(.6 if E.get('borde_suave') else .78, 1.0, s)[None] * (1 if E.get('borde_suave') else .9)
    ed = ed * np.where(s[None] > .995, .15, 1)
    # cresta de cada mechón (relieve redondeado), sin relieve cerca del remolino
    fpos2 = lockpos(TH2); fr2 = fpos2 - np.floor(fpos2)
    cr = E['cresta'] * (1 - (2 * fr2 - 1) ** 2) * sstep(.12, .45, s)[None]
    T2 = gros * ed + cr * (0.4 + .6 * ed) + .0012
    Pout = C + D2 * (R2 + T2)[..., None]
    # índices (columnas envuelven)
    I = []
    for j in range(NA):
        j2 = (j + 1) % NA
        for k in range(NR - 1):
            a0 = j * NR + k; b0 = j2 * NR + k
            I += [a0, a0 + 1, b0, b0, a0 + 1, b0 + 1]
    I = np.array(I).reshape(-1, 3)
    V = Pout.reshape(-1, 3)
    m = trimesh.Trimesh(V, I, process=False)
    N = m.vertex_normals.copy()
    out = (V - C); N[np.einsum('ij,ij->i', N, out) < 0] *= -1
    # UV: u alrededor (8 vueltas de textura), v del remolino a la punta (1 = punta)
    U = np.stack([fpos2, np.repeat(s[None], NA, 0)], -1).reshape(-1, 2)
    return V, N, U, I, H

def textura(fino=False, seed=1, w=256, h=512):
    """Textura gris de UN mechón (se repite en cada uno): unión oscura a los lados, rayas finas, brillo en banda
    y punta algo más oscura. u = ancho del mechón, v = de la raíz a la punta."""
    rng = np.random.default_rng(seed)
    u = np.linspace(0, 1, w, endpoint=False)[None]; v = np.linspace(0, 1, h)[:, None]
    x = gaussian_filter1d(rng.normal(0, 1, w), 1.3 if fino else 2.0, mode='wrap'); x /= x.std() + 1e-9
    edge = np.exp(-(np.minimum(u, 1 - u) / (.07 if not fino else .05)) ** 2)          # unión entre mechones
    base = .56 + .05 * x[None] - (.17 if not fino else .05) * edge * sstep(.02, .25, v)
    band = np.exp(-((v - .30 - .05 * np.sin(u * 2 * np.pi)) / .05) ** 2) * (1 - edge)
    img = base + (.22 if not fino else .07) * band * (.7 + .3 * (x[None] > 0)) - .08 * sstep(.8, 1, v) - .04 * (1 - sstep(0, .1, v))
    img = np.clip(img, 0, 1)
    return Image.fromarray((img * 255).astype('u1')).convert('RGB')

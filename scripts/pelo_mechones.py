"""Cabello de varón hecho con MECHONES (esquema, estilo anime), sobre la cabeza del modelo CC0 HairSample_Male.

Cada mechón es un tubo aplanado (sección de media luna: ancho, delgado, con los bordes curvados hacia la
cabeza) que nace cerca del remolino, sigue la forma del cráneo según un campo de peinado (desde un polo,
desde una raya, con gravedad, barrido, apertura de cortina, ondas) y termina en punta a la altura que pide
el corte en cada ángulo alrededor de la cabeza. Los mechones van en capas (abajo cortos y anchos que tapan,
encima los que dan la forma) y debajo hay una capa corta (`pelo_varon.fade`) que tapa el cuero cabelludo y
hace el degradado de los lados. La v de la textura es la distancia al polo: el brillo queda como un anillo.
Guía de forma: cortes de barbería comunes; no se copia ninguna imagen ni personaje.
"""
import numpy as np
from scipy.ndimage import gaussian_filter, map_coordinates
import pelo_varon as PV

sstep = PV.sstep
def nrm(v): return v / np.maximum(np.linalg.norm(v, axis=-1, keepdims=True), 1e-12)
def per(pts, th): return PV.periodic(pts, th, sim=min(a for a, _ in pts) >= 0)

# ---------------------------------------------------------------- cabeza: radio en cada dirección
class Cabeza:
    def __init__(s, M):
        H = PV.cabeza(M); s.H = H; s.eyeY = H['eyeY']
        s.C = np.array([0, s.eyeY + .035, (H['f0'][2] + H['f1'][2]) / 2 - .065])
        s.na, s.nb = 151, 240                       # α 0–150° desde arriba, β alrededor (0 = frente, + = izquierda)
        al = np.radians(np.linspace(0, 150, s.na)); be = np.linspace(-np.pi, np.pi, s.nb, endpoint=False)
        A, B = np.meshgrid(al, be, indexing='ij')
        D = np.stack([np.sin(A) * np.sin(B), np.cos(A), np.sin(A) * np.cos(B)], -1).reshape(-1, 3)
        R = PV.radio(H, s.C, D).reshape(s.na, s.nb)
        R = gaussian_filter(R, (1.0, 1.0), mode=('nearest', 'wrap'))
        s.R = np.concatenate([R[:, -3:], R, R[:, :3]], 1)      # relleno periódico para interpolar

    def r(s, d):
        a = np.degrees(np.arccos(np.clip(d[..., 1], -1, 1))); b = np.arctan2(d[..., 0], d[..., 2])
        ia = np.clip(a / 150 * (s.na - 1), 0, s.na - 1); ib = (b + np.pi) / (2 * np.pi) * s.nb + 3
        return map_coordinates(s.R, [ia.ravel(), ib.ravel()], order=3, mode='nearest').reshape(d.shape[:-1])

    def punto(s, d): return s.C + d * s.r(d)[..., None]

    def normal(s, d, e=.02):
        t1 = nrm(np.cross(d, np.where(np.abs(d[..., 1:2]) < .9, [0, 1., 0], [1., 0, 0])))
        t2 = np.cross(d, t1)
        p0 = s.punto(d); p1 = s.punto(nrm(d + e * t1)); p2 = s.punto(nrm(d + e * t2))
        n = nrm(np.cross(p1 - p0, p2 - p0)); n = np.where((np.sum(n * d, -1) < 0)[..., None], -n, n)
        return nrm(n * .85 + d * .15)

def tang(d, v):
    """Proyecta v en el plano tangente a la esfera en d."""
    return v - d * np.sum(v * d, -1, keepdims=True)

def rot(v, ax, ang):
    """Gira v alrededor de ax (unitario) un ángulo ang (por fila)."""
    c = np.cos(ang)[..., None]; s_ = np.sin(ang)[..., None]
    return v * c + np.cross(ax, v) * s_ + ax * np.sum(ax * v, -1, keepdims=True) * (1 - c)

# ---------------------------------------------------------------- un grupo de mechones
def grupo(K, G, rng):
    """G: dict con
       n, raices: ('polo', p, (φa, φb), (θa, θb))  o  ('raya', p0, p1, lado, (sa, sb), off)   [ángulos en grados]
       flujo: 'polo' | 'raya' | 'atras' (hacia atrás desde la frente)  ; polo / plano de la raya
       fin: [(grados, altura respecto de los ojos)] donde termina la punta ; finr: variación (m)
       ancho, grueso (m), h (altura sobre la piel), vol (altura extra en la raíz), curva (bordes hacia la cabeza)
       grav, barrido [(grados, rad)], abre (rad), onda (m), flick (m), lift (m, copete), punta (exponente del afinado)
       Lmax (m)"""
    n = G['n']; eyeY = K.eyeY
    pol = nrm(np.array(G.get('polo', (0, 1, 0)), float))
    # --- raíces (dirección desde el centro)
    tipo = G['raices'][0]
    if tipo == 'polo':
        _, (fa, fb), (ta, tb) = G['raices']
        e1 = nrm(tang(pol, np.array([0, 0, 1.]))); e2 = np.cross(pol, e1)
        if e2[0] < 0: e2 = -e2
        full = (tb - ta) >= 359
        th = np.radians(np.linspace(ta, tb, n, endpoint=not full)) + rng.uniform(-.5, .5, n) * np.radians((tb - ta) / n)
        fi = np.radians(fa + (fb - fa) * rng.random(n))
        d0 = nrm(np.cos(fi)[:, None] * pol + np.sin(fi)[:, None] * (np.cos(th)[:, None] * e1 + np.sin(th)[:, None] * e2))
    else:   # a lo largo de una raya: de p0 a p1 (direcciones), del lado `lado` (+1/-1) del plano
        _, p0, p1, lado, (sa, sb), off = G['raices']
        p0 = nrm(np.array(p0, float)); p1 = nrm(np.array(p1, float))
        ang = np.arccos(np.clip(p0 @ p1, -1, 1)); ax = nrm(np.cross(p0, p1))
        u = sa + (sb - sa) * (np.arange(n) + rng.uniform(.2, .8, n)) / n
        d0 = rot(np.repeat(p0[None], n, 0), np.repeat(ax[None], n, 0), u * ang)
        d0 = nrm(d0 + ax * lado * np.radians(off))
        G = dict(G); G['_plano'] = ax
    # --- campo de peinado e integración sobre el cráneo
    ds = .0035; NS = int(G.get('Lmax', .26) / ds)
    d = d0.copy(); P = [K.punto(d)]; D = [d.copy()]; vivo = np.ones(n, bool); largo = np.zeros(n)
    fin_j = rng.uniform(-1, 1, n) * G.get('finr', .008)
    sw = rng.uniform(.6, 1.35, n)
    for k in range(NS):
        if G['flujo'] == 'polo':
            t = nrm(tang(d, d - pol))
        elif G['flujo'] == 'raya':
            ax = G['_plano']; sd = np.sign(d @ ax + 1e-9)[:, None]
            t = nrm(tang(d, ax[None] * sd) + .35 * nrm(tang(d, d - pol)))
        elif G['flujo'] == 'atras':
            t = nrm(tang(d, np.array([0, .25, -1.])) + .25 * nrm(tang(d, d - pol)))
        g = nrm(tang(d, np.array([0, -1., 0])))
        p = K.punto(d); thw = np.arctan2(p[:, 0], p[:, 2])
        wg = G.get('grav', .5) * sstep(eyeY + .13, eyeY + .02, p[:, 1])
        t = nrm(t * (1 - wg[:, None]) + g * wg[:, None])
        if 'barrido' in G:    # el flequillo se va hacia un lado (girando alrededor de la normal)
            t = rot(t, d, per(G['barrido'], thw) * sw * sstep(eyeY + .11, eyeY + .05, p[:, 1]))
        if G.get('abre'):     # cortina: hacia afuera a cada lado de la línea media
            t = rot(t, d, -G['abre'] * sw**1.5 * np.tanh(p[:, 0] / .012) * sstep(eyeY + .12, eyeY + .06, p[:, 1]))
        d = nrm(d + t * (ds / K.r(d))[:, None])
        p2 = K.punto(d); yend = eyeY + per(G['fin'], np.arctan2(p2[:, 0], p2[:, 2])) + fin_j
        vivo &= (p2[:, 1] > yend)
        largo += vivo * ds
        P.append(p2); D.append(d.copy())
        if not vivo.any(): break
    P = np.stack(P, 1); D = np.stack(D, 1)                         # (n, pasos, 3)
    return d0, P, D, largo

def mechones(K, G, seed=1, NL=22, NC=7):
    rng = np.random.default_rng(seed)
    d0, P, D, largo = grupo(K, G, rng)
    n = len(d0); eyeY = K.eyeY
    pol = nrm(np.array(G.get('polo', (0, 1, 0)), float)); vpol = G.get('vpolo', pol)
    largo = largo * rng.uniform(1 - G.get('lr', .12), 1, n)
    Vs, Ns, Us, Is, NNs = [], [], [], [], []; off = 0
    s = np.linspace(-1, 1, NC)
    t = np.linspace(0, 1, NL)
    for i in range(n):
        L = max(largo[i], .02)
        # remuestreo uniforme por longitud (la punta queda en el largo L)
        steps = np.clip(np.round(t * L / .0035).astype(int), 0, P.shape[1] - 2)
        fr = t * L / .0035 - steps
        d = nrm(D[i, steps] * (1 - fr)[:, None] + D[i, steps + 1] * fr[:, None])
        S = K.punto(d); nn = K.normal(d)
        T = np.gradient(S, axis=0); T = nrm(T - nn * np.sum(T * nn, -1, keepdims=True))
        b = nrm(np.cross(nn, T))
        w0 = G['ancho'] * rng.uniform(.8, 1.2); k0 = G['grueso'] * rng.uniform(.85, 1.15)
        w = w0 * (.5 + .5 * sstep(0, .25, t)) * np.minimum(1, (1 - t) / G.get('punta', .5)) ** .85
        kk = k0 * sstep(0, .1, t) * np.minimum(1, (1 - t) / .6) ** .7
        h = G['h'] + rng.uniform(0, .0018) + G.get('vol', .006) * (1 - t) ** 1.3 + G.get('flick', 0) * rng.uniform(.3, 1.2) * t ** 2.5
        h = .0036 + (h - .0036) * sstep(0, .14, t)          # la raíz se hunde bajo la capa corta (no se ve el corte)
        if G.get('lift'):     # copete: la raíz de adelante sube y se curva hacia atrás
            fr_ = np.clip(S[0, 2] - K.C[2] - .03, 0, None) / .05
            h = h + G['lift'] * min(fr_, 1) * np.exp(-((t - .18) / .22) ** 2)
        yl = eyeY + per(PV.NACE, np.arctan2(S[:, 0] - K.C[0] * 0, S[:, 2]))      # bajo el nacimiento (frente, sienes) el pelo se apoya en la piel
        h = .0042 + (h - .0042) * (1 - .7 * sstep(yl - .004, yl - .03, S[:, 1]))
        lat = np.zeros(NL)
        if G.get('onda'):
            ph = rng.uniform(0, 2 * np.pi)
            lat = G['onda'] * np.sin(t * 2 * np.pi * G.get('ondas', 1.5) + ph) * sstep(.1, .5, t)
            h = h + .4 * G['onda'] * np.cos(t * 2 * np.pi * G.get('ondas', 1.5) + ph) * sstep(.1, .5, t)
        cv = G.get('curva', .18)
        # sección: arriba (bombeada) y abajo (más plana); bordes curvados hacia la cabeza
        top = h[:, None] + (kk[:, None] / 2) * np.sqrt(1 - s ** 2)[None] ** .8 - cv * w[:, None] * s[None] ** 2
        bot = h[:, None] - (kk[:, None] / 2) * .55 * np.sqrt(1 - s ** 2)[None] - cv * w[:, None] * s[None] ** 2
        top = np.maximum(top, .0052); bot = np.maximum(bot, .005)
        NNs.append(np.repeat(np.repeat(nn[:, None], NC, 1).reshape(-1, 3)[None], 2, 0).reshape(-1, 3))
        X = S[:, None] + b[:, None] * (s[None] * w[:, None] / 2 + lat[:, None])[..., None]
        Vt = X + nn[:, None] * top[..., None]; Vb = X + nn[:, None] * bot[..., None]
        # v = distancia al polo (anillo de brillo) ; u = a lo ancho del mechón
        vv = np.arccos(np.clip(d @ nrm(np.array(vpol, float)), -1, 1)) / 1.9
        U = np.stack(np.broadcast_arrays((s[None] + 1) / 2, vv[:, None]), -1)
        for V_, flip in ((Vt, False), (Vb, True)):
            I = []
            for a in range(NL - 1):
                for c in range(NC - 1):
                    q = a * NC + c; r_ = q + NC
                    I += ([q, q + 1, r_, r_, q + 1, r_ + 1] if not flip else [q, r_, q + 1, r_, r_ + 1, q + 1])
            I = np.array(I).reshape(-1, 3)
            Vs.append(V_.reshape(-1, 3)); Us.append(U.reshape(-1, 2)); Is.append(I + off); off += NL * NC
    V = np.concatenate(Vs); I = np.concatenate(Is); U = np.concatenate(Us)
    # normales por vértice (cada cara del mechón por separado: borde marcado)
    N = np.zeros_like(V); tri = V[I]; fn = np.cross(tri[:, 1] - tri[:, 0], tri[:, 2] - tri[:, 0])
    for j in range(3): np.add.at(N, I[:, j], fn)
    N = nrm(N); NN = np.concatenate(NNs)
    N = nrm(N * (1 - G.get('suave', .45)) + NN * G.get('suave', .45) * np.sign(np.sum(N * NN, -1, keepdims=True) + 1e-9))
    return V, N, U, I

# ---------------------------------------------------------------- cortes
PT = dict(ancho=.030, grueso=.007, h=.0068, vol=.004, curva=.16)
def g(**k):
    d = dict(PT); d.update(k); return d

CR = (0, .9, -.44)             # remolino en la coronilla
FR = (0, .36, .93)             # punto de la frente (para el copete)
RD = ((-.34, .78, .52), (-.30, .93, -.22))          # raya al lado (derecha del modelo): de adelante hacia atrás
RM = ((0, .70, .71), (0, .99, -.12))                # raya al medio
ATRAS = lambda n, seed, fin, **k: g(n=n, polo=CR, raices=('polo', (4, 30), (95, 265)), flujo='polo', grav=.6, fin=fin, finr=.008,
                                     ancho=.056, grueso=.009, h=.0072, vol=.006, curva=.09, seed=seed, punta=.5, **k)
EST = {
  'textura': dict(fade=[(0, .09), (60, .062), (90, .05), (130, .022), (180, .002)], capas=[
      g(n=22, polo=CR, raices=('polo', (6, 24), (0, 360)), flujo='polo', grav=.55, fin=[(0, .05), (40, .055), (65, .06), (100, .05), (140, .03), (180, .012)],
        finr=.008, ancho=.058, grueso=.008, h=.0066, vol=.005, curva=.09, seed=3, punta=.5),
      g(n=14, polo=CR, raices=('polo', (3, 16), (0, 360)), flujo='polo', grav=.45, fin=[(0, .036), (35, .04), (60, .052), (100, .054), (140, .036), (180, .02)],
        finr=.012, ancho=.056, grueso=.010, h=.0105, vol=.012, curva=.09, flick=.005, barrido=[(0, .4), (60, .18), (100, 0), (180, 0)], seed=5, lr=.22, punta=.5),
      g(n=6, polo=CR, raices=('polo', (22, 36), (-44, 44)), flujo='polo', grav=.7, fin=[(0, .026), (25, .028), (45, .036), (180, .04)],
        finr=.006, ancho=.044, grueso=.008, h=.0135, vol=.008, curva=.1, flick=.003, barrido=[(0, .5), (60, .3), (180, 0)], seed=7, lr=.25, punta=.6)]),
  # crop: arriba corto y con textura, flequillo recto hacia adelante a media frente, lados con fade alto
  'crop': dict(fade=[(0, .09), (60, .078), (90, .078), (130, .06), (180, .04)], capas=[
      g(n=26, polo=CR, raices=('polo', (4, 30), (0, 360)), flujo='polo', grav=.25, fin=[(0, .066), (40, .07), (65, .085), (100, .09), (140, .075), (180, .055)],
        finr=.006, ancho=.046, grueso=.008, h=.0068, vol=.004, curva=.1, seed=11, punta=.45, Lmax=.2),
      g(n=16, polo=CR, raices=('polo', (2, 24), (-120, 120)), flujo='polo', grav=.2, fin=[(0, .056), (40, .064), (65, .085), (100, .095), (180, .1)],
        finr=.008, ancho=.040, grueso=.009, h=.0098, vol=.009, curva=.1, flick=.006, seed=12, lr=.25, punta=.45, Lmax=.2)]),
  # copete: la parte de adelante sube y se va hacia atrás; lados cortos
  'copete': dict(fade=[(0, .09), (60, .07), (90, .068), (130, .045), (180, .02)], capas=[
      ATRAS(16, 21, [(0, .08), (60, .075), (90, .068), (130, .045), (180, .025)]),
      g(n=18, polo=FR, raices=('polo', (14, 30), (118, 242)), flujo='polo', grav=.35, fin=[(0, .09), (60, .075), (90, .07), (130, .05), (180, .03)],
        finr=.006, ancho=.054, grueso=.010, h=.0085, vol=.012, curva=.12, lift=.026, seed=22, lr=.1, punta=.5, vpolo=CR),
      g(n=10, polo=FR, raices=('polo', (13, 22), (140, 220)), flujo='polo', grav=.3, fin=[(0, .09), (60, .08), (90, .075), (180, .04)],
        finr=.006, ancho=.046, grueso=.010, h=.0115, vol=.014, curva=.12, lift=.034, seed=23, lr=.1, punta=.5, vpolo=CR)]),
  # raya al lado: el lado grande cruza por arriba hacia la izquierda; el chico baja
  'raya': dict(fade=[(0, .09), (60, .045), (90, .035), (130, .005), (180, -.02)], fadek=dict(raya_de=((-.34, .9, -.27), 1.5)), capas=[
      ATRAS(16, 31, [(0, .06), (60, .045), (90, .035), (130, .01), (180, -.012)]),
      g(n=8, polo=(-.7, .55, -.45), raices=('raya', RD[0], RD[1], -1, (0, .34), 1.0), flujo='polo', grav=.5, fin=[(0, .062), (30, .06), (60, .05), (180, .04)],
        finr=.006, ancho=.05, grueso=.010, h=.0105, vol=.013, curva=.12, lift=.008, seed=34, lr=.06, punta=.45, vpolo=RD[1]),
      g(n=20, polo=RD[0], raices=('raya', RD[0], RD[1], -1, (0, 1), 1.0), flujo='raya', grav=.55, fin=[(-60, .05), (0, .05), (40, .045), (70, .045), (100, .035), (150, .01), (180, 0)],
        finr=.006, ancho=.054, grueso=.009, h=.0078, vol=.013, curva=.1, seed=32, lr=.08, punta=.45, vpolo=RD[1]),
      g(n=8, polo=RD[0], raices=('raya', RD[0], RD[1], 1, (0, .9), 1.0), flujo='raya', grav=.7, fin=[(-60, .045), (0, .05), (60, .045), (180, 0)],
        finr=.004, ancho=.048, grueso=.008, h=.0072, vol=.006, curva=.1, seed=33, lr=.06, punta=.45, vpolo=RD[1])]),
  # cortina: raya al medio, el flequillo se abre a los lados de la frente
  'cortina': dict(fade=[(0, .09), (60, .05), (90, .042), (130, .012), (180, -.01)], fadek=dict(raya_de=((0, .96, .28), 1.6)), capas=[
      ATRAS(16, 41, [(0, .05), (60, .04), (90, .03), (130, .0), (180, -.02)]),
      g(n=8, polo=RM[1], raices=('raya', RM[0], RM[1], 1, (0, .42), 1.0), flujo='polo', grav=.6, abre=-.8, fin=[(0, .03), (15, .028), (30, .024), (50, .02), (180, 0)],
        finr=.005, ancho=.04, grueso=.010, h=.0105, vol=.012, curva=.14, seed=44, lr=.12, punta=.5, vpolo=RM[0]),
      g(n=8, polo=RM[1], raices=('raya', RM[0], RM[1], -1, (0, .42), 1.0), flujo='polo', grav=.6, abre=-.8, fin=[(0, .03), (15, .028), (30, .024), (50, .02), (180, 0)],
        finr=.005, ancho=.04, grueso=.010, h=.0105, vol=.012, curva=.14, seed=45, lr=.12, punta=.5, vpolo=RM[0]),
      g(n=12, polo=RM[0], raices=('raya', RM[0], RM[1], 1, (0, 1), 1.0), flujo='raya', grav=.75, abre=.0, fin=[(0, .02), (20, .012), (45, .0), (70, .0), (100, .01), (180, 0)],
        finr=.006, ancho=.052, grueso=.009, h=.0075, vol=.010, curva=.12, seed=42, lr=.08, punta=.5, vpolo=RM[0]),
      g(n=12, polo=RM[0], raices=('raya', RM[0], RM[1], -1, (0, 1), 1.0), flujo='raya', grav=.75, abre=.0, fin=[(0, .02), (-20, .012), (-45, .0), (-70, .0), (-100, .01), (-180, 0)],
        finr=.006, ancho=.052, grueso=.009, h=.0075, vol=.010, curva=.12, seed=43, lr=.08, punta=.5, vpolo=RM[0])]),
  # ondas: medio largo, mechones que serpentean
  'ondas': dict(fade=[(0, .09), (60, .05), (90, .04), (130, .01), (180, -.015)], capas=[
      g(n=24, polo=CR, raices=('polo', (6, 28), (0, 360)), flujo='polo', grav=.6, fin=[(0, .045), (40, .035), (65, .03), (100, .015), (140, -.005), (180, -.02)],
        finr=.01, ancho=.056, grueso=.009, h=.0072, vol=.007, curva=.1, onda=.006, ondas=1.6, seed=51, punta=.5, Lmax=.3),
      g(n=16, polo=CR, raices=('polo', (3, 20), (0, 360)), flujo='polo', grav=.5, fin=[(0, .035), (40, .03), (65, .025), (100, .012), (140, -.005), (180, -.012)],
        finr=.014, ancho=.052, grueso=.010, h=.0108, vol=.013, curva=.1, onda=.008, ondas=1.4, flick=.004, barrido=[(0, .35), (60, .15), (180, 0)], seed=52, lr=.18, punta=.5, Lmax=.3)]),
}

def construir(M, estilo, K=None):
    """Lista de capas (V, N, UV, I, textura, contorno) como pelo_varon.construir."""
    K = K or Cabeza(M); E = EST[estilo]; out = []
    if E.get('fade') is not None:
        F = PV.fade(E['fade'], **E.get('fadek', {}))
        V, N, U, I = PV.capa(K.H, K.C, F); out.append((V, N, U, I, 'fade', 0))
    Vs, Ns, Us, Is, o = [], [], [], [], 0
    for G in E['capas']:
        V, N, U, I = mechones(K, G, seed=G.get('seed', 1))
        Vs.append(V); Ns.append(N); Us.append(U); Is.append(I + o); o += len(V)
    out.append((np.concatenate(Vs), np.concatenate(Ns), np.concatenate(Us), np.concatenate(Is), 'mechon2', 1))
    return out

def textura(seed=1, w=128, h=512):
    """Textura gris de un mechón: u = a lo ancho (bordes algo más oscuros, rayitas finas), v = distancia al polo
    (anillo de brillo en zigzag hacia v ≈ 0,30; raíz algo más oscura)."""
    rng = np.random.default_rng(seed)
    u = np.linspace(0, 1, w)[None]; v = np.linspace(0, 1, h)[:, None]
    x = gaussian_filter(rng.normal(0, 1, (1, w)), (0, 1.2), mode='wrap'); x /= x.std()
    e = np.abs(2 * u - 1)
    ln = sum(np.exp(-((u - c) / .012) ** 2) for c in (.31, .68)) * sstep(.05, .2, v) * (1 - sstep(.6, .9, v))
    base = .56 + .006 * x - .07 * e ** 4 - .05 * (1 - sstep(0, .12, v)) - .045 * ln
    zz = .30 + .028 * np.abs(((u * 3.0) % 1) * 2 - 1) + .01 * x            # brillo en dientes de sierra
    band = np.exp(-((v - zz) / .022) ** 2) * (1 - e ** 2) + .45 * np.exp(-((v - zz - .035) / .012) ** 2) * (1 - e ** 2)
    img = np.clip(base + .26 * band, 0, 1)
    img = np.repeat(img, 1, 0)
    from PIL import Image
    return Image.fromarray((img * 255).astype('u1')).convert('RGB')

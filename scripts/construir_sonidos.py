"""Grabaciones reales de auscultación para Semiología -> snd/*.wav

Fuentes (licencias libres, citadas en CREDITOS.md y en la página):
- Corazón: CirCor DigiScope Phonocardiogram Dataset v1.0.3 (PhysioNet, ODC-By 1.0),
  copia abierta de PhysioNet en AWS: s3://physionet-open/circor-heart-sound/1.0.3/
- Pulmón: SPRSound, base de sonidos respiratorios pediátricos (SJTU, CC BY 4.0),
  https://github.com/SJTU-YONGFU-RESEARCH-GRP/SPRSound

Cada recorte se eligió mirando el espectrograma y las anotaciones de la base
(segmentación S1/sístole/S2/diástole en CirCor; eventos en SPRSound).
Proceso: recorte, filtro pasa banda, remuestreo a 8 kHz, nivel parejo con
limitador suave y fundidos de 60 ms.  Uso: python scripts/construir_sonidos.py
"""
import io, os, sys, urllib.request, wave
import numpy as np
from scipy.signal import butter, sosfiltfilt, resample_poly

AQUI = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(AQUI, '..', 'snd')
CIRCOR = 'https://physionet-open.s3.amazonaws.com/circor-heart-sound/1.0.3/training_data/'
SPR = 'https://raw.githubusercontent.com/SJTU-YONGFU-RESEARCH-GRP/SPRSound/main/BioCAS2022/train2022_wav/'

# nombre de salida: (url, inicio s, fin s, banda Hz)
CLIPS = {
    # corazón (CirCor; la base anota "Murmur: Absent" o el tipo de soplo)
    'cor_apex':   (CIRCOR + '85136_MV.wav', 4.0, 12.0, (20, 700)),   # sin soplo, foco mitral: R1 > R2
    'cor_base':   (CIRCOR + '84987_PV.wav', 1.0, 9.0, (20, 700)),    # sin soplo, foco pulmonar: R2 > R1
    'soplo_holo': (CIRCOR + '85261_TV.wav', 0.3, 8.3, (20, 900)),    # holosistólico, en meseta, III/VI, rudo
    'soplo_eyec': (CIRCOR + '85002_AV.wav', 6.6, 13.2, (20, 900)),   # mesosistólico, en diamante, III/VI, rudo
    # pulmón (SPRSound; niños: frecuencia respiratoria mayor que la del adulto)
    'ves':        (SPR + '65097128_5.6_1_p1_2332.wav', 0.5, 10.5, (80, 2500)),   # normal
    'crep_finos': (SPR + '41187871_3.8_1_p1_3259.wav', 0.5, 10.5, (80, 3000)),   # Fine Crackle
    'crep_gruesos': (SPR + '64913238_0.6_1_p2_2997.wav', 5.4, 15.3, (80, 3000)), # Coarse Crackle
    'sibilancias': (SPR + '41173389_4.1_1_p3_1554.wav', 0.5, 10.5, (80, 3000)),  # Wheeze
    'roncus':     (SPR + '41226005_3.9_1_p4_980.wav', 0.5, 12.5, (60, 2500)),    # Rhonchi
    'estridor':   (SPR + '41267028_0.2_0_p1_2439.wav', 4.5, 13.5, (80, 3000)),   # Stridor
}


def leer(url):
    raw = urllib.request.urlopen(url, timeout=60).read()
    # algunos encabezados de SPRSound traen nBlockAlign mal escrito: se leen los datos a mano
    i = raw.find(b'fmt ')
    ch = int.from_bytes(raw[i + 10:i + 12], 'little')
    sr = int.from_bytes(raw[i + 12:i + 16], 'little')
    bits = int.from_bytes(raw[i + 22:i + 24], 'little')
    j = raw.find(b'data')
    n = int.from_bytes(raw[j + 4:j + 8], 'little')
    x = np.frombuffer(raw[j + 8:j + 8 + n], dtype='<i2' if bits == 16 else '<i4').astype(float)
    if ch > 1:
        x = x.reshape(-1, ch).mean(1)
    return sr, x


def procesar(sr, x, a, b, banda):
    x = x[int(a * sr):int(b * sr)]
    lo, hi = banda
    hi = min(hi, sr / 2 * 0.95)
    x = sosfiltfilt(butter(4, [lo, hi], 'bandpass', fs=sr, output='sos'), x)
    if sr != 8000:
        x = resample_poly(x, 8000, sr)
        sr = 8000
    x = x / (np.percentile(np.abs(x), 99.8) / 0.55 + 1e-9)
    x = np.tanh(x) * 0.93                      # limitador suave: sin picos que asusten
    f = int(0.06 * sr)
    x[:f] *= np.linspace(0, 1, f)
    x[-f:] *= np.linspace(1, 0, f)
    return sr, x


def guardar(path, sr, x):
    with wave.open(path, 'wb') as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(sr)
        w.writeframes((x * 32767).astype('<i2').tobytes())


def main():
    os.makedirs(OUT, exist_ok=True)
    for k, (url, a, b, banda) in CLIPS.items():
        sr, x = leer(url)
        sr, y = procesar(sr, x, a, b, banda)
        p = os.path.join(OUT, k + '.wav')
        guardar(p, sr, y)
        print(f'{k:14s} {len(y) / sr:5.1f} s  {os.path.getsize(p) // 1024} KB  <- {url.rsplit("/", 1)[-1]}')


if __name__ == '__main__':
    main()

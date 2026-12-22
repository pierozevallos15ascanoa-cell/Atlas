"""Videos de endoscopía para imagenes.html (HyperKvasir, CC BY 4.0).

Descarga los videos etiquetados desde el repositorio oficial en OSF (files.osf.io)
y los recorta y recomprime en vid/*.mp4 (H.264, sin audio) con una imagen de portada.
Se quita el audio (ruido de sala) y se tapa el recuadro del navegador del colonoscopio.
Uso: python scripts/construir_videos.py
"""
import os, subprocess, sys, urllib.request

B = "https://files.osf.io/v1/resources/mh9sj/providers/osfstorage"
TMP = "/tmp/vid"
OUT = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "vid")
# nombre: (ruta WaterButler, carpeta de HyperKvasir, inicio s, fin s, tapar recuadro [x,y,w,h] o None)
VIDS = {
    "v_zlinea":       ("/5dfbb640fad251000b6b37d9", "upper-gi-tract/anatomical-landmarks/z-line/7940116d-cb1c-4f77-8ebc-248f5995d236.avi", 1.5, None, None),
    "v_papila":       ("/5dfbc1cca95d73000c3b7854", "upper-gi-tract/therapeutic-interventions/ercp/de9c6a36-6b2b-43a1-8d6a-a6e34d82a05e.avi", 2, 35, None),
    "v_ulcera":       ("/5dfb988e0236b8000c74dfb1", "upper-gi-tract/pathological-findings/ulcer/2eb34265-6359-4233-bdbb-71f3389e220a.avi", 4, 58, None),
    "v_polipectomia": ("/5dfba318fad251000b6b19d1", "lower-gi-tract/therapeutic-interventions/snare-resection/99b387e7-d07b-4268-9226-4df450c2a198.avi", 5, None, (34, 380, 216, 176)),
    "v_cu":           ("/5dfbc5bdfad25100096a434a", "lower-gi-tract/pathological-findings/colitis/fc79c489-b358-4368-b965-330615af73d4.avi", 1.5, 15.5, None),
    # tanda 2
    "v_retro":        ("/5dfbb63aa95d73000c3b6191", "upper-gi-tract/anatomical-landmarks/retroflex-stomach/16963978-a8e4-4769-a5de-b7585c7323a5.avi", 1, None, "auto"),
    "v_ciego":        ("/5dfba333fad251000a6a3fcd", "lower-gi-tract/anatomical-landmarks/cecum/164c76bd-cf72-46f6-a643-ddfecb6448d7.avi", 1, None, "auto"),
    "v_barrett":      ("/5dfbabe00236b8000a73e6d3", "upper-gi-tract/pathological-findings/barretts/3111f67f-9081-4d11-8e27-61b56aebd727.avi", 24, 66, "auto"),
    "v_cancer_eso":   ("/5dfba2faa95d73000c3b4294", "upper-gi-tract/pathological-findings/cancer/91dd39bd-f38e-4918-9d53-0cecaf1ca8b0.avi", 2, 31, "auto"),
    "v_cancer_gas":   ("/5dfbc09ca95d73000c3b76d7", "upper-gi-tract/pathological-findings/cancer/cf81b36b-952b-4ac2-ad23-7251e7355de8.avi", 1, 50, "auto"),
    "v_gave":         ("/5dfbb7bafad251000b6b3b1d", "upper-gi-tract/pathological-findings/gastric-antral-vascular-ectasia/a82312fa-a3b2-4df4-be16-6b48bbe035b6.avi", 1, None, "auto"),
    "v_varices":      ("/5eb7d97f877c5e016e3a21ec", "upper-gi-tract/pathological-findings/varices/78fae1ce-66d9-407e-ac6e-5eb132885815.avi", 1, None, "auto"),
    "v_polipos_gas":  ("/5dfb9fd6a95d73000c3b3cd1", "upper-gi-tract/pathological-findings/polyps/30cc095b-4ce7-442e-814a-3014daa3c71a.avi", 1, 20, "auto"),
    "v_ccr":          ("/5dfbac3c0236b8000a73e732", "lower-gi-tract/pathological-findings/colorectal-cancer/6784f92f-286c-4f02-afd2-17ab2d6234a3.avi", 12, 26, "auto"),
    "v_parasitos":    ("/5dfbc35f0236b8000c7533e1", "lower-gi-tract/pathological-findings/parasites/e214dcc1-6e71-4dd1-ac11-ccee8d9e734c.avi", 2, 16, "auto"),
    "v_clip":         ("/5dfb9fc1a95d73000c3b3cac", "lower-gi-tract/therapeutic-interventions/clip-placement/30bee289-c6ba-46c1-bb6a-4b3cf231b3aa.avi", 62, 110, "auto"),
    "v_inyeccion":    ("/5dfb9bfb0236b8000973af40", "lower-gi-tract/therapeutic-interventions/dyed-lifted-polyps/7b2a3d16-aaef-4210-b907-805b499731ca.avi", 1, None, "auto"),
    "v_bbps_mala":    ("/5eb1d88f69d3e1019bdec30a", "lower-gi-tract/quality-of-mucosal-view/BBPS-0-1/06f3ca2f-5aba-4133-b22b-a295012ed43e.avi", 0.5, None, "auto"),
    "v_bbps_buena":   ("/5eb1d83d62d4ab01936c7b23", "lower-gi-tract/quality-of-mucosal-view/BBPS-2-3/30bc2ab9-f04a-47ca-ad4c-4672dcca32f1.avi", 0.5, None, "auto"),
    "v_stent":        ("/5eac22d6e4f08102eb076bd1", "lower-gi-tract/therapeutic-interventions/self-expanding-stents/3c46c5c1-b449-4ecf-8460-42bdf056f270.avi", 1, 55, "auto"),
    "v_anastomosis":  ("/5dfba09c0236b8000c74efba", "lower-gi-tract/therapeutic-interventions/anastomosis/44f1e701-2d9a-4f25-a5a8-424bb549844d.avi", 1, 32, "auto"),
}

def caja_auto(src, t):
    """Busca el recuadro verde azulado del navegador del colonoscopio (ScopeGuide) en un cuadro."""
    import numpy as np
    from PIL import Image
    f = os.path.join(TMP, "_cuadro.png")
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", src, "-ss", str(t + 1), "-frames:v", "1", f], check=True)
    a = np.asarray(Image.open(f).convert("RGB")).astype(int)
    m = (a[:, :, 1] > 120) & (a[:, :, 2] > 100) & (a[:, :, 0] < 60)
    if m.sum() < 2000:
        return None
    ys, xs = np.nonzero(m)
    return (max(0, xs.min() - 4), max(0, ys.min() - 4), xs.max() - xs.min() + 9, ys.max() - ys.min() + 9)

def main():
    os.makedirs(TMP, exist_ok=True); os.makedirs(OUT, exist_ok=True)
    solo = sys.argv[1:]
    for k, (wb, carpeta, t0, t1, box) in VIDS.items():
        if solo and k not in solo:
            continue
        src = os.path.join(TMP, os.path.basename(carpeta))
        if not os.path.exists(src):
            urllib.request.urlretrieve(B + wb, src)
        if box == "auto":
            box = caja_auto(src, t0)
        vf = "scale=640:-2"
        if box:
            vf = "drawbox=x=%d:y=%d:w=%d:h=%d:color=black:t=fill," % box + vf
        # se decodifica desde el principio (-ss después de -i) porque los AVI no empiezan en un cuadro clave
        cmd = ["ffmpeg", "-v", "error", "-y", "-i", src, "-ss", str(t0)]
        if t1: cmd += ["-t", str(t1 - t0)]
        cmd += ["-an", "-vf", vf + ",fps=25", "-c:v", "libx264", "-preset", "slow", "-crf", "29",
                "-pix_fmt", "yuv420p", "-profile:v", "main", "-movflags", "+faststart", os.path.join(OUT, k + ".mp4")]
        subprocess.run(cmd, check=True)
        subprocess.run(["ffmpeg", "-v", "error", "-y", "-ss", "1", "-i", os.path.join(OUT, k + ".mp4"),
                        "-frames:v", "1", "-q:v", "4", os.path.join(OUT, k + ".jpg")], check=True)
        print(k, os.path.getsize(os.path.join(OUT, k + ".mp4")) // 1024, "KB")

if __name__ == "__main__":
    main()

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
}

def main():
    os.makedirs(TMP, exist_ok=True); os.makedirs(OUT, exist_ok=True)
    for k, (wb, carpeta, t0, t1, box) in VIDS.items():
        src = os.path.join(TMP, os.path.basename(carpeta))
        if not os.path.exists(src):
            urllib.request.urlretrieve(B + wb, src)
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

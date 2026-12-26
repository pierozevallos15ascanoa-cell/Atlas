"""Arma las páginas grandes a partir de sus partes en src/ (se concatenan en este orden).
Uso: python3 scripts/armar.py            -> arma todas
     python3 scripts/armar.py fis        -> solo fisiopatologia.html
     python3 scripts/armar.py --check    -> comprueba que los .html publicados coinciden con src/
Edita siempre las partes de src/ y vuelve a armar; no edites a mano los .html armados."""
import os,sys
ROOT=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PAGINAS={
 'index':('index.html',['1_head.html','2_ui.js','3_organos3d.js','4_farmaco_rotulos.js','5_fin.html']),
 'fis':('fisiopatologia.html',['1_head.html','2_puntos.js','3a_datos.js','3b_datos.js','3c_datos.js','3d_datos.js','3e_datos.js','3f_preguntas.js','5_app.js','6_fin.html']),
 'fp':('farmacologia.html',['1_head.html','2_motor.js','3a_escenas.js','3b_escenas.js','3c_escenas.js','3d_escenas.js','3e_escenas.js','4_datos.js','4a_anti.js','4b_mol3d.js','4c_recorrido.js','4d_jrn.js','4e_jrn2.js','4f_dig.js','4g_resp.js','4h_obst.js','4i_mol2.js','4j_abmapa.js','4k_preguntas.js','5_app.js']),
 'ecoe':('ecoe.html',['1_head.html','../cl/5_ecg.js','2_estaciones.js','2b_mas.js','2c_mas.js','2d_preguntas.js','2e_pert.js','3_juego.js','4_fin.html']),
 'cl':('clinica.html',['1_head.html','2_puntos.js','2b_util.js','3_pleuro.js','4_lab.js','5_ecg.js','6_neuro.js','7_ddx.js','8a_vitales.js','8b_pase.js','8c_casos.js','../ecoe/2_estaciones.js','../ecoe/2b_mas.js','../ecoe/2c_mas.js','../ecoe/2d_preguntas.js','8d_ecoe.js','8e_zoom.js','8f_guardia.js','8g_rxt.js','8_app.js','9_fin.html']),
 'proc':('procedimientos.html',['1_head.html','2_datos.js','3_app.js','4_eco.js','5_rx.js','9_fin.html']),
 'sg':('signos.html',['1_head.html','2_puntos.js','2_rig.js','3_signos.js','4_motor.js','4b_subs.js','5_inf.js','5c_infq.js','5b_hc.js','6_app.js','6_fin.html']),
}
def armar(k):
    out,partes=PAGINAS[k];return b''.join(open(os.path.join(ROOT,'src',k,p),'rb').read() for p in partes),os.path.join(ROOT,out)
args=[a for a in sys.argv[1:] if a!='--check'];check='--check' in sys.argv
mal=0
for k in (args or PAGINAS):
    data,dest=armar(k)
    if check:
        ok=os.path.exists(dest) and open(dest,'rb').read()==data;mal+=not ok;print(('ok    ' if ok else 'DIFIERE ')+os.path.basename(dest))
    else:
        open(dest,'wb').write(data);print('armado',os.path.basename(dest),len(data),'bytes')
sys.exit(1 if mal else 0)

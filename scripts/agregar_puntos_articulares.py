"""Agrega a semiologia.json los puntos de la exploración articular (lado derecho del paciente).
Se ubican lanzando un rayo desde fuera hacia la piel ya construida (no hace falta rehacer
construir_semiologia.py). Uso: python3 scripts/agregar_puntos_articulares.py"""
import json,base64,numpy as np,os
F=os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))),'semiologia.json')
d=json.load(open(F))
m=[m for m in d['meshes'] if m['name']=='piel'][0]
q=np.frombuffer(base64.b64decode(m['pos']),np.uint16).reshape(-1,3).astype(float)
p=np.array(m['min'])+q/65535*(np.array(m['max'])-np.array(m['min']))
n=np.frombuffer(base64.b64decode(m['nor']),np.int8).reshape(-1,3)/127.
def ray(o,dv,xmin=-9,xmax=9,r=.012):
    o=np.array(o,float);dv=np.array(dv,float);dv/=np.linalg.norm(dv)
    v=p-o;t=v@dv;perp=np.linalg.norm(v-np.outer(t,dv),axis=1)
    i=np.where((perp<r)&(p[:,0]>xmin)&(p[:,0]<xmax)&(t>0))[0];j=i[np.argmin(t[i])]
    nn=n[j]/np.linalg.norm(n[j]);return [round(float(x),4) for x in list(p[j])+list(nn)]
P={
 'a_atm':ray([-1,1.385,.035],[1,0,0]),
 'a_hombro':ray([-.355,1.06,1],[0,0,-1]),
 'a_hombro_lat':ray([-1,1.04,-.04],[1,0,0],xmin=-.6),
 'a_epicondilo':ray([-1,.6,-.07],[1,0,0],xmin=-.6),
 'a_tabaquera':ray([-1,.1,.02],[1,0,0],xmin=-.7),
 'a_mcf':ray([-.64,-.06,1],[0,0,-1]),
 'a_cadera':ray([-1,-.03,-.07],[1,0,0],xmin=-.4,xmax=0,r=.035),
 'a_rotula':ray([-.172,-.80,1],[0,0,-1]),
 'a_rod_medial':ray([-.12,-.875,1],[0,0,-1]),
 'a_maleolo':ray([-1,-1.51,-.06],[1,0,0],xmin=-.3),
 'a_mtp':ray([-.11,-1.2,.22],[0,-1,0],xmin=-.3,xmax=0),
 'a_cervical':ray([0,1.16,-1],[0,0,1]),
 'a_lumbar':ray([0,.36,-1],[0,0,1]),
 'a_sacroiliaca':ray([-.055,.13,-1],[0,0,1]),
}
d['points'].update(P)
json.dump(d,open(F,'w'),separators=(',',':'))
for k,v in P.items():print(k,v)

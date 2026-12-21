# Atlas clínico 3D

Sitio web de estudio para un estudiante de Medicina (Universidad Continental, Perú). Cubre Introducción a la Clínica y Farmacología con modelos 3D anatómicos y moleculares **reales**, en un estilo oscuro, futurista y médico. Todo el texto de la interfaz va en **español**.

## Estado actual (diciembre 2026)
- `index.html`: el sitio completo en un solo archivo (Three.js r147 por CDN de jsDelivr, sin build).
  - Pestaña **Sistemas**: menú lateral estilo videojuego (7 sistemas, recuadro dorado al elegir), visor 3D al centro, tarjetas a la derecha (avance tipo nivel/XP, capas del módulo, temas, fármacos clave). Tienen modelo: **Cardiovascular** (`corazon.json`), **Renal** (`rinon.json`), **Respiratorio** (`pulmones.json`), **Nervioso** (`encefalo.json`), **Endocrino** (`endocrino.json`) y **Digestivo** (`digestivo.json`). Falta **Infecciones** (todavía muestra el corazón).
  - Un sistema puede tener varias **vistas** (`views` en `SYS`): una flecha a la derecha del visor (y puntos) pasa de un órgano a otro del mismo sistema. Cardiovascular: Corazón → **Circulación pulmonar** (`circulacion_pulmonar.json`) → **Aorta y sus ramas** (`aorta.json`) → **Arterias del cuerpo** (`arterias.json`) → **Venas del cuerpo** (`venas.json`, porta en morado) → **Miembro inferior** (`miembro_inferior.json`). Nervioso: Encéfalo → **Cerebelo** (`cerebelo.json`) → **Médula espinal** (`medula.json`) → cortes transversales **cervical C6** (`medula_corte.json`), **torácico T6** con asta lateral y tronco simpático (`medula_corte_t.json`) y **lumbar** (`medula_corte_l.json`); los niveles se definen en `NIVELES` de `scripts/construir_neuro.py`. Renal: Riñones → **Vasos del riñón** (`rinon_vasos.json`) → **Corte coronal** (esquema, `rinon_corte.json`). Respiratorio: Pulmones → **Bronquios por segmento** (`bronquios.json`, S1–S10 con un color por segmento) → **Laringe** (`laringe.json`). Endocrino: Glándulas → **Hipófisis e hipotálamo** (`hipofisis.json`) → **Tiroides y paratiroides** (esquema, `tiroides.json`). Digestivo: Aparato digestivo → **Hígado por segmentos de Couinaud** (`higado.json`) → **Páncreas, duodeno y vías biliares** (`pancreas_duodeno.json`). En `ORG`: `matte` (mallas sin barniz, para caras de corte planas), `glass` (mallas siempre translúcidas), `rotX`, `x/y/z`, `occTol` (tolerancia de oclusión de rótulos). Cada vista con `org` apunta a una entrada de `ORG`.
  - Corazón por dentro (`corazon_interior.json`, se carga después de `corazon.json`): cavidades reales de las 4 cámaras (en "Ver interior"), botón **Corte** (4 cámaras / eje corto, con deslizador; planos calculados con el eje largo real del VI; la cara cortada se pinta con las caras traseras del miocardio), rótulos internos y botón **Conducción (esquema)**: nodos SA y AV, haz de His, ramas y red de Purkinje trazados sobre el tabique y el endocardio reales, con el impulso animado; el corazón pasa a modo "vidrio".
  - Rendimiento: el fondo se dibuja en un trazo por color y se pausa en Agrandar; rótulos con `transform`; oclusión repartida entre cuadros y apagada al arrastrar; resolución adaptativa solo al arrastrar en equipos lentos (quieto vuelve a nitidez completa). No bajar calidad de modelos ni materiales sin que el usuario lo pida.
  - Farmacodinámica: la animación corre a `PD_SPEED` (0,42) para que cada paso se pueda leer.
  - Los modelos de los sistemas (salvo el corazón) se declaran en `ORG` dentro de `index.html` (archivo, mallas que se vuelven transparentes con "Ver interior", escala, rotación) y se cargan solo al elegir el sistema. Los colores van en `OMAT`. Los rótulos vienen dentro de cada JSON (`anchors`).
  - Pestaña **Farmacología general** (sin sistemas): escena de farmacodinámica con la estructura real **PDB 3SN6** (`receptor.json`): receptor β2 + Gs en membrana cortada, agonista, GDP→GTP, Gαs→adenilato ciclasa (esquema)→AMPc, animada en 5 pasos.
  - **Semiología** (`semiologia.html`, página aparte enlazada desde el menú, misma estética): cuerpo de MakeHuman (CC0) posado con su esqueleto en la dirección de los huesos reales y ceñido a la piel de BodyParts3D (cabeza, manos y pies conservan su forma), con órganos, huesos y arterias reales debajo (`semiologia.json`) con 6 grupos (precordio, tórax y pulmones, abdomen, cuello, pulsos, reflejos) y ~52 puntos por maniobra (inspección, palpación, percusión, auscultación). Cada punto: dónde, cómo, normal, hallazgos patológicos y sonido de referencia sintetizado (WebAudio). Botones: ver por detrás, ver debajo de la piel, proyección de órganos (zona por vértice de la piel), regiones (9) / cuadrantes (4) del abdomen trazadas en el shader. Organizada por sistema y maniobra; **el enlace a enfermedades se hace al final** (lo pidió el usuario).
  - **Imágenes** (`imagenes.html`, imágenes en `img/`): visor de radiografías y TC de tórax **reales** (Imaging Data Commons / TCIA, CC BY; ver `CREDITOS.md`). Casos en `CASES`: tórax normal (PA y lateral), derrame pleural, atelectasia del lóbulo medio, neumonía bilateral por COVID-19, cardiomegalia con DAI y marcapasos (con índice cardiotorácico dibujado); TC con contraste de 63 cortes cada 4 mm y 3 ventanas (pulmón, mediastino, hueso) guardada como mosaicos JPG (`img/tc_*.jpg`, metadatos en `img/imagenes_meta.json`). Rótulos en % de la imagen ([x, y, nombre]; en la TC por rango de cortes en `TCL`), con 3 modos y desencimado, modo pregunta, mover/acercar con dedos, contraste e invertir. Textos marcados como docentes (no son informe radiológico). **Modo estudio** (pedido por el usuario): sesiones de 10 rondas mezcladas ("¿qué muestra esta imagen?" con 4 opciones y "ubica la estructura" con 2 oportunidades, también en cortes de TC), XP con racha, niveles con rango (Estudiante → Interno → Residente…) en la píldora dorada del encabezado, estrellas por caso al completar "Modo pregunta"; todo se guarda en `localStorage` (`atlas_imagenes_v1`), nada sale del navegador. Faltan neumotórax y neumoperitoneo: no se encontraron con licencia libre.
- Fondo: filamentos de luz animados en canvas; en modo **Agrandar** se usa `fondo.jpg` (imagen original generada por `scripts/generar_fondo.py`).
- Los modelos se guardan como JSON compacto (posiciones uint16 cuantizadas, normales int8, índices uint16/uint32, en base64), no como .glb. Ver los cargadores `fetch('corazon.json')` y `fetch('receptor.json')` en `index.html`.

## Cómo se generan los datos
```
pip install -r scripts/requirements.txt
git clone --depth 1 https://github.com/ashemag/human-atlas /tmp/human-atlas
python scripts/extraer_corazon.py /tmp/human-atlas   # -> corazon.json + imprime ANCHORS para index.html
mkdir -p /tmp/bp3d && for id in 7333 7337 7370 7371 7383; do curl -sfo /tmp/bp3d/FMA$id.stl https://raw.githubusercontent.com/Kevin-Mattheus-Moerman/BodyParts3D/HEAD/assets/BodyParts3D_data/stl/FMA$id.stl; done
python scripts/extraer_sistemas.py /tmp/human-atlas /tmp/bp3d   # -> rinon, pulmones, encefalo, endocrino, digestivo, circulacion_pulmonar, aorta, arterias, venas, miembro_inferior, rinon_vasos, bronquios, laringe, hipofisis, higado, pancreas_duodeno .json
python scripts/extraer_corazon_interior.py /tmp/human-atlas      # -> corazon_interior.json (cavidades, cortes, conducción)
curl -sfo /tmp/bp3d/FMA67944.stl https://raw.githubusercontent.com/Kevin-Mattheus-Moerman/BodyParts3D/HEAD/assets/BodyParts3D_data/stl/FMA67944.stl
python scripts/construir_neuro.py /tmp/human-atlas /tmp/bp3d   # -> cerebelo, medula, medula_corte(_t,_l) .json (necesita shapely y mapbox_earcut)
python scripts/construir_esquemas.py /tmp/human-atlas /tmp/bp3d   # -> rinon_corte, tiroides .json (necesita scikit-image)
git clone -q --depth 1 --filter=blob:none --sparse https://github.com/makehumancommunity/makehuman /tmp/mh && git -C /tmp/mh sparse-checkout set makehuman/data/3dobjs makehuman/data/targets/macrodetails makehuman/data/rigs
python scripts/ajustar_cuerpo.py /tmp/human-atlas   # -> /tmp/cuerpo_mh.npz (cuerpo de MakeHuman, CC0, posado y ajustado a la piel real)
python scripts/construir_semiologia.py /tmp/human-atlas /tmp/bp3d   # -> semiologia.json (piel, órganos, puntos, zonas)
python scripts/construir_receptor.py                  # datos/3SN6.pdb -> receptor.json
python scripts/generar_fondo.py                       # -> fondo.jpg
python scripts/construir_imagenes.py todo   # -> img/rx_*.jpg, img/tc_*.jpg, img/imagenes_meta.json (descarga de IDC en AWS; series en scripts/imagenes_fuentes.json)
```

## Decisiones que hay que respetar
- **Realismo anatómico**: los órganos que existen en datos reales no se dibujan a mano (salían "riñones cuadrados"); ver abajo la excepción autorizada para lo que no existe. Usar datos reales:
  - Anatomía: **BodyParts3D** (© DBCLS, CC BY 4.0), basado en RM de un adulto de referencia. Hay que dar crédito en la página.
  - Moléculas: **PDB** (dominio público, CC0). Se citan los autores de la estructura.
  - Moléculas pequeñas: RDKit desde SMILES.
- **Derechos de autor**: no copiar imágenes ni modelos de terceros sin una licencia que lo permita. Las imágenes de `referencias/` son solo inspiración de estilo, **no** se usan en el sitio.
- Colores de atlas: arterias en rojo y venas en azul (las venas pulmonares en rojo y el tronco pulmonar en azul).
- Rótulos 3D: el botón "Rótulos" cicla 3 modos (`labelMode`): **Rótulos** (si se enciman, el de menor prioridad queda como punto; prioridad = orden de la lista), **Solo puntos** (se toca un punto para leer su nombre, queda en dorado; tocar el modelo lo suelta) y **Sin rótulos**. Se atenúan cuando algo opaco los tapa (`occluded()`: vale para todos los órganos, el interior, el corte y la conducción; lo transparente no tapa y en el corte no cuenta lo cortado). En pantallas pequeñas empiezan en "Solo puntos".
- Diseño: base oscura (#070912), acentos violeta/celeste, dorado (#e9b949) para la selección y el avance. Fuente Manrope.
- Todo lo que sea esquemático y no dato real se marca como "esquema" en la página.
- **Modelos hechos a mano (autorizado por el usuario, dic. 2026)**: para lo que no existe en ninguna fuente libre (sistema de conducción, estructuras para fisiopatología y fármacos) se puede modelar con código, con estas condiciones: nivel de realismo ~8/10 (geometría suave y densa: curvas, tubos con grosor variable, superficies redondeadas; nunca cajas ni primitivas sueltas), **apoyado sobre la geometría real** cuando se pueda (p. ej. la conducción sigue el tabique y el endocardio reales) y marcado como "esquema". Las láminas de atlas con derechos de autor (Netter, Yokochi…) sirven solo como guía de qué mostrar y cómo nombrarlo: no se suben, no se calcan ni se imita su estilo.

## Pendiente (en orden)
1. ~~Riñón, respiratorio, nervioso, endocrino y digestivo~~: listos (`scripts/extraer_sistemas.py`). Límites de BodyParts3D: el riñón no trae corteza/médula/pelvis separadas, **no hay glándula tiroides** (la del sitio es un esquema sobre la laringe y la tráquea reales, `scripts/construir_esquemas.py`) ni **médula espinal** (ni en la 4.0 ni en la 3.0; la médula del sitio es un esquema trazado por el conducto de las vértebras reales), y los pulmones solo existen en la 3.0 (CC BY-SA 2.1 JP, alineados a la 4.0 con el árbol bronquial).
2. Botón para **cargar cualquier archivo .pdb** en Farmacología (vista de átomos o cintas).
3. Dividir `index.html` en módulos (un archivo por sistema/tema) cuando crezca.
4. Sistema de **Infecciones** (bacteria: probablemente desde estructuras del PDB, p. ej. ribosoma).
5. Enlazar Semiología con enfermedades (al final, cuando haya fisiopatología).
6. Pestaña **Imágenes**: tórax listo. Siguen abdomen y otros sistemas; buscar neumotórax y neumoperitoneo con licencia libre. **No** usar Radiopaedia, libros ni imágenes de pacientes del usuario.
7. ~~Publicar en GitHub Pages~~: listo con `.github/workflows/pages.yml` (publica `*.html`, `*.json`, `*.jpg`, `CREDITOS.md` y la carpeta `img/` desde `main`). Si un sistema nuevo usa otro tipo de archivo, agrégalo a ese workflow.

## Sobre el usuario
- Organiza su propio estudio: no le propongas planes de repaso. Él pide lo que necesita.
- Prefiere que se le explique primero y luego se le pida aplicar.
- Trabaja a menudo desde una tablet Android.

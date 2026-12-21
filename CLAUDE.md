# Atlas clínico 3D

Sitio web de estudio para un estudiante de Medicina (Universidad Continental, Perú). Cubre Introducción a la Clínica y Farmacología con modelos 3D anatómicos y moleculares **reales**, en un estilo oscuro, futurista y médico. Todo el texto de la interfaz va en **español**.

## Estado actual (diciembre 2026)
- `index.html`: el sitio completo en un solo archivo (Three.js r147 por CDN de jsDelivr, sin build).
  - Pestaña **Sistemas**: menú lateral estilo videojuego (7 sistemas, recuadro dorado al elegir), visor 3D al centro, tarjetas a la derecha (avance tipo nivel/XP, capas del módulo, temas, fármacos clave). Por ahora solo **Cardiovascular** tiene modelo: `corazon.json`.
  - Pestaña **Farmacología general** (sin sistemas): escena de farmacodinámica con la estructura real **PDB 3SN6** (`receptor.json`): receptor β2 + Gs en membrana cortada, agonista, GDP→GTP, Gαs→adenilato ciclasa (esquema)→AMPc, animada en 5 pasos.
  - Pestaña **Imágenes**: deshabilitada ("pronto").
- Fondo: filamentos de luz animados en canvas; en modo **Agrandar** se usa `fondo.jpg` (imagen original generada por `scripts/generar_fondo.py`).
- Los modelos se guardan como JSON compacto (posiciones uint16 cuantizadas, normales int8, índices uint16/uint32, en base64), no como .glb. Ver los cargadores `fetch('corazon.json')` y `fetch('receptor.json')` en `index.html`.

## Cómo se generan los datos
```
pip install -r scripts/requirements.txt
git clone --depth 1 https://github.com/ashemag/human-atlas /tmp/human-atlas
python scripts/extraer_corazon.py /tmp/human-atlas   # -> corazon.json + imprime ANCHORS para index.html
python scripts/construir_receptor.py                  # datos/3SN6.pdb -> receptor.json
python scripts/generar_fondo.py                       # -> fondo.jpg
```

## Decisiones que hay que respetar
- **Realismo anatómico**: nada de órganos dibujados a mano con código (salen "riñones cuadrados"). Usar datos reales:
  - Anatomía: **BodyParts3D** (© DBCLS, CC BY 4.0), basado en RM de un adulto de referencia. Hay que dar crédito en la página.
  - Moléculas: **PDB** (dominio público, CC0). Se citan los autores de la estructura.
  - Moléculas pequeñas: RDKit desde SMILES.
- **Derechos de autor**: no copiar imágenes ni modelos de terceros sin una licencia que lo permita. Las imágenes de `referencias/` son solo inspiración de estilo, **no** se usan en el sitio.
- Colores de atlas: arterias en rojo y venas en azul (las venas pulmonares en rojo y el tronco pulmonar en azul).
- Los rótulos 3D se atenúan cuando la estructura queda oculta. En pantallas pequeñas empiezan apagados.
- Diseño: base oscura (#070912), acentos violeta/celeste, dorado (#e9b949) para la selección y el avance. Fuente Manrope.
- Todo lo que sea esquemático y no dato real se marca como "esquema" en la página.

## Pendiente (en orden)
1. **Riñón** (sistema renal) con BodyParts3D, mismo método que `extraer_corazon.py` (cambiar CORE y grupos: corteza/médula, pelvis, uréter, arteria y vena renal).
2. Botón para **cargar cualquier archivo .pdb** en Farmacología (vista de átomos o cintas).
3. Dividir `index.html` en módulos (un archivo por sistema/tema) cuando crezca.
4. Resto de sistemas: respiratorio, nervioso, endocrino, digestivo, infecciones.
5. Pestaña **Imágenes**: radiografías/TC reales con anotaciones (solo de fuentes con licencia libre).
6. ~~Publicar en GitHub Pages~~: listo con `.github/workflows/pages.yml` (publica `*.html`, `*.json`, `*.jpg` y `CREDITOS.md` desde `main`). Si un sistema nuevo usa otro tipo de archivo, agrégalo a ese workflow.

## Sobre el usuario
- Organiza su propio estudio: no le propongas planes de repaso. Él pide lo que necesita.
- Prefiere que se le explique primero y luego se le pida aplicar.
- Trabaja a menudo desde una tablet Android.

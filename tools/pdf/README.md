# Generador de PDFs (no se publica)

`node tools/pdf/generar.js --id 1.2 --out /tmp/pdf` (un reto), sin `--id` todos los retos, `--simulacro` el simulacro.
Requiere `pdflatex` con circuitikz. Los números salen de `simulaciones/geee-pec2/engine`; el logo es `assets/logo-horizontal-color.pdf` (de `assets/brand/*.svg` con `rsvg-convert -f pdf`).
Semillas: `pec2-<id>` por misión; simulacro `pec2-sim-b1|b2|b3` (3/3/4 puntos).

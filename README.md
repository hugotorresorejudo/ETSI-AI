# ETSI-AI Open Lab

Web de **ETSI-AI Open Lab**, comunidad abierta de IA para estudiantes y docentes de ingeniería, nacida en el Máster en Ingeniería de la Energía de la UPM. Diseño y contenido: Hugo Torres (Founder & Lead).

Web: https://etsiai.es/

## Rutas

| Ruta | Página |
|---|---|
| `/` | Inicio |
| `/quienes-somos/` | Quiénes somos |
| `/proposito/` | Propósito y acciones |
| `/recursos/` | Recursos (Biblioteca Virtual) |
| `/examenes/` | Banco de Exámenes |
| `/metodologia/` | Metodología |
| `/uso-responsable-ia/` | Guía de uso responsable de la IA |
| `/participa/` | Participa |
| `/novedades/` | Novedades |
| `/aviso-legal/` | Aviso legal y privacidad |
| `/tests/` | Tests y simulaciones |
| `/tests/energy-storage/` | Test de Energy Storage |
| `/tests/impactos-medioambientales/` | Test de Impactos Medioambientales |

## Estructura

- `assets/etsiai.css`: identidad web del Lab (marco de 1180 px con líneas finas, Inter, azul marino #0B2545 y azul cielo #00A8E8). Toda página nueva la enlaza.
- `assets/brand/`: logotipo, símbolo y favicons. `assets/og/`: imágenes para compartir (1200×627).
- Los enlaces internos usan la ruta base `/`. Si algún día se usa un dominio propio, hay que cambiarla.
- Cada test es un HTML autónomo con su banco de preguntas (`BLOCKS`, `EXAMS`, `QS`, `DIAG`) y la lógica del cuestionario. El progreso se guarda en el navegador.

Material de estudio no oficial: contrasta siempre con los apuntes de la asignatura. #ETSIAI

## Páginas de asignatura y /recursos/

- `assets/asignatura.js` convierte cada `<section id>` de una asignatura en una fila desplegable. Añadir una sección al HTML añade su fila; las de examen (`simulacros`, `modelos-pec2`) se juntan en una sola, que abre `/examenes/?asignatura=<slug>`.
- La cabecera de `/recursos/` es una estantería: un lomo por asignatura, con `--docs` igual a su número de documentos. Los lomos van en el HTML; `node --test tools/test-portada.mjs` avisa si dejan de coincidir con `catalogo.json`.
- `/recursos/` lista los documentos por tipo desde `asignaturas/catalogo.json` (`docs` e `interactivos`): un PDF que no esté ahí no sale.

## Portada

- Las cifras de los dos botones grandes van escritas en `index.html`. `node --test tools/test-portada.mjs` avisa si dejan de coincidir con `catalogo.json` y `examenes.json`.
- El recorrido «Cómo funcionamos» está en `assets/portada.js`.

## Quiénes somos, Propósito, Metodología y Participa

Comparten identidad con la portada, pero cada una tiene su propia composición y su script:

- `assets/quienes-somos.js`: círculos de quién hace qué y las cuatro reglas.
- `assets/proposito.js`: dos maneras de usar la IA, que cambian el color de la cabecera.
- `assets/metodologia.js`: comparador de borrador y versión publicada, y juego «¿Tú lo publicarías?». Los ejemplos están en `CASOS`.
- `assets/participa.js`: convierte la frase con huecos en un mensaje y lo abre en el correo. No envía ni guarda datos. `/participa/#profesores` entra con el perfil de profesor.

## Miniaturas de ejemplo

`/recursos/` enseña cada tipo de material con una miniatura (`assets/ejemplos/<id>.webp`). Si cambia el PDF, el simulador o el test que sale en una, se regenera con `node tools/clips/generar.js <id>`, que también genera el clip `.mp4`, hoy sin usar en la web.

## Banco de Exámenes

`/examenes/` lee `examenes/examenes.json`. Se puede enlazar ya filtrado, por ejemplo `/examenes/?asignatura=economia-energia&tipo=final`. Los PDF no se copian: `ruta` apunta al original.

Las tres hojas de la cabecera son la primera página de tres modelos (`assets/examenes/*.webp`) y abren su PDF. Si cambia un PDF, hay que volver a sacar su imagen.

Cada examen es una línea de `examenes`:

| Campo | Valor |
|---|---|
| `titulacion` | `id` de la titulación en `asignaturas/planes.json` |
| `asignatura` | `slug` de la asignatura en `asignaturas/planes.json` |
| `titulo` | Texto que se muestra |
| `tipo` | `final`, `parcial` o `practica` |
| `anio` | Año de la convocatoria (o de elaboración, si no imita ninguna) |
| `convocatoria` | Mes en minúscula, o `null` |
| `origen` | `oficial` o `modelo` |
| `autoriza` | Obligatorio si es `oficial`: quién ha autorizado publicarlo |
| `solucion` | `true` si incluye la solución |
| `nivel` | Opcional |
| `ruta`, `paginas`, `kb` | PDF dentro del repositorio, páginas y tamaño |

Para añadir otra escuela: su entrada en `universidades`, su titulación en `asignaturas/planes.json` y sus exámenes. Después, `node --test tools/test-examenes.mjs`.

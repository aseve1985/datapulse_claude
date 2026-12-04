# Modo claro con la paleta de Anticipo

Fecha: 2026-12-04
Rama: feature/modo-claro
Autor: Heber Zapata

## 1. Objetivo

El modo claro de la web pasa a usar la paleta de Anticipo. Reemplaza al claro neutro
(slate + azul); no es un tercer modo. El botón sol/luna, la clave `datapulse-theme`,
la clase `light` y la variante `light:` no cambian. El modo oscuro queda idéntico a
`HEAD`. La versión sigue en 1.1.0 (la rama no se publicó).

## 2. Paleta y decisiones

Paleta: `#1AC677` (verde brillante), `#0D4029` (verde oscuro), `#092C25` (verde muy
oscuro), `#F3F9F7` (menta), `#5E5D5D` (gris) y blanco.

- **Botones:** `#0B7444` con texto blanco (5,84:1); hover `#0C7F4A`. El `#1AC677` no
  lleva texto blanco (2,24:1).
- **Foco, bordes e indicadores:** `#109557` (3,85:1, cumple el 3:1 de elementos de
  interfaz). Texto de acento en `#0D5C38`.
- **Fondos y texto:** página menta, tarjetas blancas, texto `#0D4029`, tenue `#64736D`
  / `#727171` (≥ 4,5:1 sobre blanco y menta).
- **Marca solo en interfaz:** botones, pestañas, foco, links y header. Los datos
  conservan su semántica: positivo en emerald-700 `#047857` (siempre con signo o
  flecha), rojo y ámbar sin cambios. El verde de marca nunca pinta números.
- **Datos en azul:** "Proy:" de FlujoFinanciero (`--ff-blue`), categorías y series
  quedan azules o índigo en claro.
- **Gráficos:** solo los genéricos de DashboardView (área, barras, dispersión) pasan
  al verde de marca. Las series de los submódulos y de las herramientas no cambian;
  la torta (`COLORS`) tampoco.
- **Origen de los hex:** los hex de la paleta se tomaron de una captura de
  anticipo.com.ar, no de un manual de marca: son aproximados. Si hay valores
  oficiales, se reemplazan en los bloques `html.light`.

## 3. Alcance

**App**
- `src/index.css`: en `html.light` se redefinen `--color-slate-*`, `--color-zinc-*`,
  `--color-blue-*`, `--color-indigo-*` y los tonos 200/300/400 de emerald y green;
  overrides fuera de `@layer` para `hover:bg-blue-500` y `text-blue-500`; variables
  `--ff-*` de FlujoFinanciero, con `--ff-accent*` nuevas en `:root` (mismo valor que
  tenían inline).
- `index.html` y `src/theme.ts`: `theme-color` claro `#F3F9F7`.
- `src/chartTheme.ts`: `UI_LIGHT` con la paleta; `ChartUi` suma `primary`,
  `primaryFill`, `secondary` y `scatter` (en oscuro, los hex de antes); `convert()`
  lleva el blanco a verde muy oscuro.
- `DashboardView.tsx`: los 7 hex de los gráficos genéricos pasan a `chartUi.*`.
- `FlujoFinancieroSubmodule.tsx`: `FF_CHART.light` y el botón de actualizar con
  `--ff-accent*`.
- Componentes con overrides `light:` para datos: LandingPage, OperadoresVentas,
  BoardConversionRenovadores, MktCostosPorOrigen, RiCarreraScores, Uif,
  AdmGastosProveedores y MktComunicaciones.

**Herramientas (`tools_libgot/`)**
- `calculadora-breakeven.html` y `forecaster_ventas_argentina.html`: variables
  `--data-*` en `:root` (en oscuro, igual que `--primary`), bloque `html.light` con la
  paleta, `.btn-primary` en `#0B7444` y, en el forecaster, `CHART_PALETTE.light`.

## 4. Cómo marcar un dato para que quede azul en claro

- **App:** las clases `blue-*` e `indigo-*` pasan a verde en claro. Si un número o
  categoría usa una de ellas, agregar `light:text-[#2563eb]` (o `light:bg-[...]` con
  el color original) en ese elemento.
- **`/tools/`:** usar `var(--data-primary)`, `--data-primary-light` o
  `--data-accent-border` en lugar de `--primary`.
- **Canvas (Chart.js):** no resuelve `var()`; usar `useChartTheme()` o la paleta JS
  doble de cada herramienta.

## 5. Verificación

- Oscuro idéntico a `HEAD`: CSS compilado de la app comparado regla por regla (la
  única diferencia son las 3 `--ff-accent*`, con los valores que antes estaban
  inline); en las herramientas, variables resueltas y bloques de claro quitados.
- `npm run lint` y `npx tsc --noEmit` sin errores; los `<script>` inline de las
  herramientas compilan.
- Revisión a ojo en claro: landing, login, header y botones, pestañas y foco, KPIs y
  tablas con positivos y negativos, gráficos, FlujoFinanciero ("Proy:" azul),
  calculadora y forecaster (NUEVO azul, botones verdes), y sincronización del tema
  entre pestañas.

## 6. Pendientes fuera de alcance

- Forecaster: borrar la copia muerta de `renderCharts` conservando `let _charts = {};`.
- 4 campos de fecha (AdmGastos y MktComunicaciones) con el ícono del calendario oscuro
  en modo oscuro (ya existía).
- `@tailwindcss/typography` no está instalado: las clases `prose` no generan CSS.
- `ChatPanel.tsx` es código muerto.
- Revisar los campos con `[color-scheme:dark]`: ícono y popup en los dos modos.
- Definir si el modo por defecto pasa a ser el claro (hoy sigue siendo el oscuro); es
  decisión del jefe.

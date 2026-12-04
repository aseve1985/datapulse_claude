import { useMemo } from 'react';
import { Chart, type ChartConfiguration } from 'chart.js';
import { useTheme } from './theme';

// Colores de los gráficos según el tema. No lee el tema por su cuenta: lo recibe
// (chartTheme(isLight)) o lo toma del hook useChartTheme(), que se actualiza con el botón.

/** Colores de interfaz de Recharts (grilla, ejes, tooltip) y de las series de los gráficos genéricos de
 *  un solo indicador de DashboardView (primary, primaryFill, secondary, scatter). Los oscuros son los
 *  que la app ya usaba; los claros, la paleta de Anticipo. Las series con significado (cobrado, mora,
 *  proyección) y las de los submódulos no salen de acá: conservan sus tonos. */
export interface ChartUi {
  grid: string; tick: string; tooltipBg: string; tooltipBorder: string; tooltipText: string;
  primary: string; primaryFill: string; secondary: string; scatter: string;
}

const UI_DARK: ChartUi = {
  grid: '#1e293b', tick: '#64748b', tooltipBg: '#0f172a', tooltipBorder: '#1e293b', tooltipText: '#f1f5f9',
  primary: '#3b82f6', primaryFill: '#3b82f6', secondary: '#6366f1', scatter: '#06b6d4',
};
const UI_LIGHT: ChartUi = {
  grid: '#E4EFEA', tick: '#5E5D5D', tooltipBg: '#FFFFFF', tooltipBorder: '#CFE0D8', tooltipText: '#0D4029',
  primary: '#0B7444',      // línea del área y texto del tooltip: 5,8:1
  primaryFill: '#1AC677',  // relleno degradado del área (decorativo, con opacidad 0,3 → 0)
  secondary: '#0D4029',    // barras
  scatter: '#109557',      // puntos: 3,85:1 (objeto gráfico ≥ 3:1, igual que el foco)
};

export interface ChartTheme {
  isLight: boolean;
  ui: ChartUi;
  /** Adapta un color de serie o grilla al tema. En oscuro lo devuelve tal cual. */
  c: (color: string) => string;
  /** Adapta un color de TEXTO (ticks, leyendas, etiquetas que dibujan los plugins). En claro,
   *  los grises se oscurecen más que con c() para que se lean. En oscuro lo devuelve tal cual. */
  text: (color: string) => string;
  /** Copia de un config de Chart.js con los colores adaptados. En oscuro devuelve el mismo config. */
  themed: <T extends ChartConfiguration>(cfg: T) => T;
  /** new Chart(el, themed(cfg)). */
  chart: (el: HTMLCanvasElement, cfg: ChartConfiguration) => Chart;
}

// ── Conversión de colores para modo claro ────────────────────────────────────
function parse(color: string): [number, number, number, number] | null {
  const s = color.trim();
  // #rgb, #rgba, #rrggbb y #rrggbbaa (los dos últimos dígitos son el alfa: 00–ff → 0–1).
  let m = /^#([0-9a-f]{3,4}|[0-9a-f]{6}|[0-9a-f]{8})$/i.exec(s);
  if (m) {
    const h = m[1].length <= 4 ? m[1].split('').map(x => x + x).join('') : m[1];
    const a = h.length === 8 ? Math.round((parseInt(h.slice(6, 8), 16) / 255) * 1000) / 1000 : 1;
    return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16), a];
  }
  m = /^rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)\s*(?:,\s*([\d.]+)\s*)?\)$/i.exec(s);
  return m ? [+m[1], +m[2], +m[3], m[4] === undefined ? 1 : +m[4]] : null;
}

function hslToRgb(h: number, s: number, l: number): [number, number, number] {
  const k = (n: number) => (n + h / 30) % 12;
  const a = s * Math.min(l, 1 - l);
  const f = (n: number) => l - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1)));
  return [Math.round(f(0) * 255), Math.round(f(8) * 255), Math.round(f(4) * 255)];
}

/** Tono (0–360), saturación y luminosidad (0–1) HSL, más la diferencia entre el canal máximo y el mínimo. */
function analyze(r: number, g: number, b: number) {
  const rn = r / 255, gn = g / 255, bn = b / 255;
  const max = Math.max(rn, gn, bn), min = Math.min(rn, gn, bn), l = (max + min) / 2, d = max - min;
  const s = d === 0 ? 0 : d / (1 - Math.abs(2 * l - 1));
  const h = d === 0 ? 0
    : max === rn ? 60 * (((gn - bn) / d) % 6)
    : max === gn ? 60 * ((bn - rn) / d + 2)
    : 60 * ((rn - gn) / d + 4);
  return { h: (h + 360) % 360, s, l, d };
}

/** Convierte un color pensado para fondo oscuro en uno que se lea sobre blanco.
 *  neutralShift: cuánto bajar la luminosidad de los grises (saturación < 0.15). */
function convert(color: string, neutralShift: number, cache: Map<string, string>): string {
  const hit = cache.get(color);
  if (hit) return hit;
  const p = parse(color);
  let out = color;
  if (p) {
    const [r, g, b, a] = p;
    const { h, s, l, d } = analyze(r, g, b);
    if (l > 0.85 && d < 0.1) {
      // Blanco o casi blanco (grillas, bordes resaltados, textos) → verde muy oscuro de marca, con el doble de opacidad.
      out = `rgba(9, 44, 37, ${Math.min(1, a * 2)})`;
    } else if (l > 0.5) {
      const shift = s < 0.15 ? neutralShift : 0.25;
      const [nr, ng, nb] = hslToRgb(h, s, Math.max(0.3, l - shift));
      out = a === 1 ? `rgb(${nr}, ${ng}, ${nb})` : `rgba(${nr}, ${ng}, ${nb}, ${a})`;
    } // l ≤ 0.5: ya es oscuro y se lee sobre blanco → sin cambios
  }
  cache.set(color, out);
  return out;
}

const seriesCache = new Map<string, string>();
const textCache = new Map<string, string>();
/** Series, rellenos y grillas: resta 0.25 de luminosidad (también a los grises). */
const toLight = (color: string) => convert(color, 0.25, seriesCache);
/** Textos (ticks, leyendas, etiquetas): a los grises les resta 0.40 para que se lean sobre blanco. */
const toLightText = (color: string) => convert(color, 0.40, textCache);

const mapColor = (v: unknown, c: (s: string) => string): unknown =>
  typeof v === 'string' ? c(v) : Array.isArray(v) ? v.map(x => (typeof x === 'string' ? c(x) : x)) : v;

const DS_KEYS = ['borderColor', 'backgroundColor', 'pointBackgroundColor', 'pointBorderColor'] as const;

function themeConfig<T extends ChartConfiguration>(cfg: T, ui: ChartUi, c: (s: string) => string, t: (s: string) => string): T {
  const out: any = { ...cfg, data: { ...cfg.data }, options: { ...cfg.options } };
  out.data.datasets = cfg.data.datasets.map((ds: any) => {
    const copy = { ...ds };
    for (const key of DS_KEYS) if (key in copy) copy[key] = mapColor(copy[key], c);
    return copy;
  });
  const scales: any = cfg.options?.scales;
  if (scales) {
    out.options.scales = Object.fromEntries(Object.entries(scales).map(([id, sc]: [string, any]) => [id, {
      ...sc,
      ...(sc?.grid?.color !== undefined && { grid: { ...sc.grid, color: mapColor(sc.grid.color, c) } }),
      ...(sc?.ticks?.color !== undefined && { ticks: { ...sc.ticks, color: mapColor(sc.ticks.color, t) } }),
    }]));
  }
  const plugins: any = cfg.options?.plugins;
  if (plugins) {
    out.options.plugins = { ...plugins };
    if (plugins.legend?.labels?.color !== undefined)
      out.options.plugins.legend = { ...plugins.legend, labels: { ...plugins.legend.labels, color: mapColor(plugins.legend.labels.color, t) } };
    if (plugins.tooltip) {
      // Tooltips con colores fijos de modo oscuro → tooltip claro.
      const t = plugins.tooltip;
      out.options.plugins.tooltip = {
        ...t,
        ...(t.backgroundColor !== undefined && { backgroundColor: ui.tooltipBg }),
        ...(t.borderColor !== undefined && { borderColor: ui.tooltipBorder }),
        ...(t.titleColor !== undefined && { titleColor: ui.tooltipText }),
        ...(t.bodyColor !== undefined && { bodyColor: ui.tooltipText }),
      };
    }
  }
  return out;
}

export function chartTheme(isLight: boolean): ChartTheme {
  const ui = isLight ? UI_LIGHT : UI_DARK;
  const c = isLight ? toLight : (s: string) => s;
  const text = isLight ? toLightText : (s: string) => s;
  const themed = <T extends ChartConfiguration>(cfg: T): T => (isLight ? themeConfig(cfg, ui, c, text) : cfg);
  return { isLight, ui, c, text, themed, chart: (el, cfg) => new Chart(el, themed(cfg)) };
}

/** Tema de gráficos actual. Cambia (y re-renderiza al componente) cuando se aprieta el botón de tema. */
export function useChartTheme(): ChartTheme {
  const { isLight } = useTheme();
  return useMemo(() => chartTheme(isLight), [isLight]);
}

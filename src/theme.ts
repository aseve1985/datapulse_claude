import { useSyncExternalStore } from 'react';

// Tema de la web (oscuro / claro).
// Las herramientas de /tools/ usan la misma clave, así que la elección se comparte.
// El script de <head> en index.html aplica la clase `light` en <html> antes de pintar.
export const THEME_KEY = 'datapulse-theme';
export type Theme = 'light' | 'dark';

const THEME_COLOR: Record<Theme, string> = { dark: '#0f172a', light: '#F3F9F7' };
const listeners = new Set<() => void>();

export function getTheme(): Theme {
  if (typeof document === 'undefined') return 'dark';
  return document.documentElement.classList.contains('light') ? 'light' : 'dark';
}

function applyTheme(t: Theme) {
  document.documentElement.classList.toggle('light', t === 'light');
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', THEME_COLOR[t]);
  listeners.forEach(l => l());
}

export function setTheme(t: Theme) {
  try {
    localStorage.setItem(THEME_KEY, t);
  } catch {
    // Sin almacenamiento (modo privado, bloqueado): el tema dura hasta recargar.
  }
  applyTheme(t);
}

// Sincroniza si el tema cambia en otra pestaña (por ejemplo, desde una herramienta de /tools/).
if (typeof window !== 'undefined') {
  window.addEventListener('storage', e => {
    if (e.key === THEME_KEY) applyTheme(e.newValue === 'light' ? 'light' : 'dark');
  });
}

function subscribe(cb: () => void) {
  listeners.add(cb);
  return () => { listeners.delete(cb); };
}

/** Tema actual y función para alternarlo. Los gráficos usan `isLight` para elegir su paleta. */
export function useTheme() {
  const theme = useSyncExternalStore(subscribe, getTheme, (): Theme => 'dark');
  return {
    theme,
    isLight: theme === 'light',
    toggle: () => setTheme(theme === 'light' ? 'dark' : 'light'),
  };
}

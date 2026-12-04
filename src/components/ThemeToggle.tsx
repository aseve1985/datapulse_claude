import { Moon, Sun } from 'lucide-react';
import { useTheme } from '../theme';

interface ThemeToggleProps {
  /** true: botón fijo arriba a la derecha (pantallas sin header: Landing, Login, loaders). */
  floating?: boolean;
}

/** Botón para alternar modo oscuro / claro. La elección se guarda en localStorage ('datapulse-theme'). */
export default function ThemeToggle({ floating = false }: ThemeToggleProps) {
  const { isLight, toggle } = useTheme();
  const label = isLight ? 'Cambiar a modo oscuro' : 'Cambiar a modo claro';

  return (
    <button
      type="button"
      onClick={toggle}
      aria-label={label}
      aria-pressed={isLight}
      title={label}
      className={`flex items-center justify-center w-8 h-8 bg-slate-800 hover:bg-slate-700 border border-slate-700 text-zinc-400 hover:text-zinc-100 rounded-lg transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 ${
        floating ? 'fixed top-4 right-4 z-[110] shadow-lg' : 'shrink-0'
      }`}
    >
      {isLight ? <Moon className="w-4 h-4" /> : <Sun className="w-4 h-4" />}
    </button>
  );
}

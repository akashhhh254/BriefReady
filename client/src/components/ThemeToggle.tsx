import { Moon, Sun } from 'lucide-react';
import type { ReactElement } from 'react';
import { useTheme } from '../context/ThemeContext.js';
import { cn } from '../utils/cn.js';

export function ThemeToggle({
  showLabel = false,
  className,
}: {
  showLabel?: boolean;
  className?: string;
}): ReactElement {
  const { theme, toggleTheme } = useTheme();
  const isDark = theme === 'dark';
  const label = isDark ? 'Switch to light theme' : 'Switch to dark theme';

  return (
    <button
      type="button"
      onClick={toggleTheme}
      className={cn(
        showLabel
          ? 'flex w-full items-center justify-between gap-3 rounded-lg px-2.5 py-2 text-xs font-medium text-muted transition-colors hover:bg-ink/5 hover:text-ink'
          : 'btn-ghost h-9 w-9 p-0',
        className,
      )}
      aria-label={label}
      aria-pressed={isDark}
      title={label}
    >
      {showLabel ? <span>Appearance</span> : null}
      <span className="flex items-center gap-1.5">
        {showLabel ? <span className="text-ink">{isDark ? 'Dark' : 'Light'}</span> : null}
        {isDark ? (
          <Sun className="h-4 w-4" aria-hidden="true" />
        ) : (
          <Moon className="h-4 w-4" aria-hidden="true" />
        )}
      </span>
    </button>
  );
}

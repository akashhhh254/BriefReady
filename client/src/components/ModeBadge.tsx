import { Bot, FlaskConical, Loader2, WifiOff } from 'lucide-react';
import type { ReactElement } from 'react';
import { useConfig } from '../hooks/useConfig.js';

export function ModeBadge({ showDisclosure = false }: { showDisclosure?: boolean }): ReactElement {
  const { config, loading, error } = useConfig();

  if (loading) {
    return (
      <span className="badge border-line bg-surface text-muted">
        <Loader2 className="h-3 w-3 animate-spin" aria-hidden="true" />
        Checking mode
      </span>
    );
  }

  if (error || !config) {
    return (
      <span className="badge border-warning-line bg-warning-soft text-warning">
        <WifiOff className="h-3 w-3" aria-hidden="true" />
        Server offline
      </span>
    );
  }

  const ai = config.mode === 'ai';
  return (
    <span
      className={
        ai
          ? 'badge border-accent/30 bg-accent-soft text-accent-ink'
          : 'badge border-line bg-surface-2 text-muted'
      }
      title={config.disclosure}
    >
      {ai ? (
        <Bot className="h-3 w-3" aria-hidden="true" />
      ) : (
        <FlaskConical className="h-3 w-3" aria-hidden="true" />
      )}
      {ai ? `AI mode · ${config.provider}` : 'Local rules mode'}
      {showDisclosure ? <span className="sr-only">{config.disclosure}</span> : null}
    </span>
  );
}

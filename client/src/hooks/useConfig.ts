import { useCallback, useEffect, useState } from 'react';
import { api, errorMessage } from '../services/api.js';
import type { PublicConfig } from '../types/analysis.js';

interface ConfigState {
  config: PublicConfig | null;
  loading: boolean;
  error: string | null;
  reload: () => void;
}

export function useConfig(): ConfigState {
  const [config, setConfig] = useState<PublicConfig | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [nonce, setNonce] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    let active = true;
    setLoading(true);
    setError(null);

    api
      .getConfig(controller.signal)
      .then((value) => {
        if (active) setConfig(value);
      })
      .catch((requestError: unknown) => {
        if (active && !controller.signal.aborted) setError(errorMessage(requestError));
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
      controller.abort();
    };
  }, [nonce]);

  const reload = useCallback(() => setNonce((value) => value + 1), []);

  return { config, loading, error, reload };
}

import { useState, useEffect } from 'react';
import { api } from '../api';

export function useHealth(intervalMs = 3000) {
  const [health, setHealth] = useState<any>(null);

  useEffect(() => {
    const poll = () => api.getHealth().then(setHealth).catch(() => {});
    poll();
    const id = setInterval(poll, intervalMs);
    return () => clearInterval(id);
  }, [intervalMs]);

  return health;
}

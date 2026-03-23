import { useState, useEffect, useCallback } from 'react';
import { api } from '../api';

export function useScenarios() {
  const [scenarios, setScenarios] = useState<any[]>([]);
  const [state, setState] = useState<any>({ scenario: null, autoRun: false, traffic: false });

  const refresh = useCallback(() => {
    api.getState().then(setState).catch(() => {});
  }, []);

  useEffect(() => {
    api.getScenarios().then(setScenarios).catch(() => {});
    refresh();
    const id = setInterval(refresh, 2000);
    return () => clearInterval(id);
  }, [refresh]);

  const start = async (id: string) => {
    await api.startScenario(id);
    refresh();
  };

  const stop = async () => {
    await api.stopScenario();
    refresh();
  };

  const toggleAutoRun = async () => {
    if (state.autoRun) await api.stopAutoRun();
    else await api.startAutoRun();
    refresh();
  };

  const toggleTraffic = async () => {
    if (state.traffic) await api.stopTraffic();
    else await api.startTraffic();
    refresh();
  };

  return { scenarios, state, start, stop, toggleAutoRun, toggleTraffic };
}

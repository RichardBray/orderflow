import { Router } from 'express';
import { startScenario, stopScenario, getScenarioState } from '../scenarios/engine';
import { getScenario, listScenarios } from '../scenarios/registry';
import { startAutoRun, stopAutoRun, isAutoRunning } from '../scenarios/auto-runner';
import { startTraffic, stopTraffic, isTrafficRunning } from '../traffic/generator';

const router = Router();

router.get('/', (_req, res) => {
  const scenarios = listScenarios().map((s) => ({
    id: s.id,
    name: s.name,
    description: s.description,
    stages: s.stages.map((st) => ({ name: st.name, durationMs: st.durationMs })),
  }));
  res.json(scenarios);
});

router.get('/state', (_req, res) => {
  res.json({
    scenario: getScenarioState(),
    autoRun: isAutoRunning(),
    traffic: isTrafficRunning(),
  });
});

router.post('/stop', (_req, res) => {
  stopScenario();
  res.json({ status: 'stopped' });
});

router.post('/auto-run/start', (_req, res) => {
  startAutoRun();
  res.json({ autoRun: true });
});

router.post('/auto-run/stop', (_req, res) => {
  stopAutoRun();
  res.json({ autoRun: false });
});

router.post('/traffic/start', (_req, res) => {
  startTraffic();
  res.json({ traffic: true });
});

router.post('/traffic/stop', (_req, res) => {
  stopTraffic();
  res.json({ traffic: false });
});

// Must be after specific routes to avoid matching "traffic", "auto-run", etc.
router.post('/:id/start', (req, res) => {
  const definition = getScenario(req.params.id);
  if (!definition) {
    res.status(404).json({ error: `Scenario "${req.params.id}" not found` });
    return;
  }

  try {
    const state = startScenario(definition);
    res.json(state);
  } catch (err: any) {
    res.status(409).json({ error: err.message });
  }
});

export default router;

// Mocked data and utilities for demo
window.MockData = (function() {
  function randomId(prefix = "id") { return prefix + Math.random().toString(36).slice(2, 9); }
  function randomKey() { return Array.from(crypto.getRandomValues(new Uint8Array(24))).map(b => b.toString(16).padStart(2, '0')).join('').slice(0, 48); }
  function randomLatency() { return 50 + Math.round(Math.random() * 150); }
  function ts() { return new Date().toLocaleTimeString(); }

  const pipelineSteps = [
    { id: 'queued', label: 'Queued in CircleCI' },
    { id: 'build', label: 'Build & Validate Artifact' },
    { id: 'ecr', label: 'Push to ECR' },
    { id: 'deploy', label: 'Deploy to SageMaker' },
    { id: 'lambda', label: 'Create Lambda for Cache Lookup' },
    { id: 'gateway', label: 'Configure Apigee Gateway' },
    { id: 'endpoint', label: 'Expose Endpoint & API Key' },
    { id: 'smoke', label: 'Run Smoke Test' },
  ];

  function simulatePipeline(env, opts, onUpdate, onDone) {
    let i = 0;
    const results = { env, steps: [], startedAt: Date.now(), id: randomId('deploy_') };
    const iid = setInterval(() => {
      const step = pipelineSteps[i];
      if (!step) {
        clearInterval(iid);
        results.endedAt = Date.now();
        results.endpoint = `https://${env}.api.example.com/${randomId('model_')}`;
        results.apiKey = randomKey();
        onDone && onDone(results);
        return;
      }
      const duration = 300 + Math.random() * 900;
      results.steps.push({ id: step.id, label: step.label, status: 'done', duration });
      onUpdate && onUpdate({ step, idx: i, total: pipelineSteps.length, status: 'done', duration });
      i++;
    }, 600);
  }

  function simulateTest(onUpdate, onDone) {
    const started = Date.now();
    const total = 5 + Math.floor(Math.random() * 5);
    let i = 0; let ok = 0; let fail = 0;
    const iid = setInterval(() => {
      const passed = Math.random() > 0.15;
      if (passed) ok++; else fail++;
      i++;
      onUpdate && onUpdate({ i, total, passed, latency: randomLatency() });
      if (i >= total) {
        clearInterval(iid);
        const duration = Date.now() - started;
        const p95 = 250 + Math.round(Math.random() * 80);
        const p50 = 120 + Math.round(Math.random() * 40);
        onDone && onDone({ duration, ok, fail, total, p50, p95, rps: (total / (duration/1000)).toFixed(2) });
      }
    }, 500);
  }

  function fakeDeployments() {
    return [
      { id: randomId('dep_'), env: 'dev', status: 'ready', endpoint: 'https://dev.api.example.com/model_abc123', updatedAt: ts() },
      { id: randomId('dep_'), env: 'stage', status: 'ready', endpoint: 'https://stage.api.example.com/model_def456', updatedAt: ts() },
      { id: randomId('dep_'), env: 'prod', status: 'running', endpoint: 'https://prod.api.example.com/model_xyz789', updatedAt: ts() },
    ];
  }

  return { pipelineSteps, simulatePipeline, simulateTest, fakeDeployments, randomId };
})();


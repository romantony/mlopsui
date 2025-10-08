/* MLOps Onboarding UI (static demo) */
(function() {
  const $ = (sel) => document.querySelector(sel);
  const $$ = (sel) => Array.from(document.querySelectorAll(sel));

  // Nav
  $$('.nav-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      $$('.nav-btn').forEach(b => b.classList.toggle('active', b === btn));
      const view = btn.dataset.view;
      $$('.view').forEach(v => v.classList.remove('active'));
      $(`#view-${view}`).classList.add('active');
      if (view === 'deployments') renderDeployments();
    });
  });

  // Deployment progress
  const stepsEl = $('#deploy-steps');
  const logEl = $('#deploy-log');
  const postDeployEl = $('#post-deploy');
  const promoteEl = $('#promote');
  const promoteProgressEl = $('#promote-progress');
  const stageProdEndpoints = $('#stage-prod-endpoints');

  function resetProgress() {
    stepsEl.innerHTML = '';
    logEl.innerHTML = '';
    MockData.pipelineSteps.forEach((s, i) => {
      const row = document.createElement('div');
      row.className = 'step pending';
      row.innerHTML = `<div class="dot"></div><div class="label">${i+1}. ${s.label}</div><div class="time">pending</div>`;
      stepsEl.appendChild(row);
    });
  }

  function appendLog(msg) {
    const entry = document.createElement('div');
    entry.className = 'entry';
    entry.textContent = `[${new Date().toLocaleTimeString()}] ${msg}`;
    logEl.appendChild(entry);
    logEl.scrollTop = logEl.scrollHeight;
  }

  function updateStep(idx, state, time = '') {
    const row = stepsEl.children[idx];
    if (!row) return;
    row.className = `step ${state}`;
    row.querySelector('.time').textContent = time || state;
  }

  // Deploy button
  $('#btn-deploy').addEventListener('click', () => {
    const repo = $('#gitlab-url').value.trim();
    const image = $('#ecr-image').value.trim();
    const engine = $('#engine').value;
    const machineSize = $('#machine-size').value;
    const instanceCount = parseInt($('#instance-count').value, 10) || 1;
    const trigger = $('#trigger').value;
    const scaleUp = parseInt($('#scale-up').value, 10) || (trigger === 'cpu' ? 70 : 100);
    const scaleDown = parseInt($('#scale-down').value, 10) || (trigger === 'cpu' ? 30 : 20);
    const peakFrom = $('#peak-from').value || '09:00';
    const peakTo = $('#peak-to').value || '18:00';
    const peakTime = `${peakFrom}-${peakTo} CET`;
    const months = Array.from(document.querySelectorAll('#months-grid .month.selected')).map(el => el.dataset.month);
    const env = document.querySelector('input[name="env"]:checked').value;
    const opts = {
      repo, image, engine, machineSize, instanceCount, trigger, scaleUp, scaleDown, peakTime, months,
      paas: {
        cache: $('#opt-cache').checked,
        queue: $('#opt-queue').checked,
        multiZone: $('#opt-multizone').checked,
        multiRegion: $('#opt-multiregion').checked,
      }
    };

    if (!repo && !image) {
      alert('Provide either a GitLab repo or an ECR image.');
      return;
    }

    resetProgress();
    appendLog(`Starting deployment to ${env.toUpperCase()} via CircleCI...`);
    appendLog(`Engine: ${engine}, Machine: ${machineSize}, Instances: ${instanceCount}`);
    const unit = trigger === 'cpu' ? '%' : ' count';
    appendLog(`Trigger: ${trigger === 'cpu' ? 'CPU Utilization' : 'Requests in Queue'}`);
    appendLog(`Scale up @ ${scaleUp}${unit}, down @ ${scaleDown}${unit}`);
    appendLog(`Peak: ${peakTime}, months: ${months.join(', ') || 'all'}`);
    appendLog(`PaaS: cache=${opts.paas.cache}, queue=${opts.paas.queue}, multizone=${opts.paas.multiZone}, multiregion=${opts.paas.multiRegion}`);

    // Simulate pipeline
    MockData.simulatePipeline(env, opts, ({ step, idx, status }) => {
      updateStep(idx, 'done', 'done');
      appendLog(`${step.label}... done.`);
    }, (result) => {
      appendLog(`Deployment completed in ${(result.endedAt - result.startedAt)/1000}s`);
      $('#dev-endpoint').value = result.endpoint;
      $('#dev-apikey').value = result.apiKey;
      postDeployEl.style.display = 'grid';
      promoteEl.style.display = 'block';
    });
  });

  // Clipboard helpers
  $('#copy-endpoint').addEventListener('click', () => {
    const v = $('#dev-endpoint').value; navigator.clipboard.writeText(v); alert('Endpoint copied');
  });
  $('#copy-apikey').addEventListener('click', () => {
    const v = $('#dev-apikey').value; navigator.clipboard.writeText(v); alert('API key copied');
  });

  // Testing
  let lastTestSummary = null;
  $('#btn-run-test').addEventListener('click', async () => {
    const file = $('#test-file').files[0];
    const folder = $('#test-folder').files;
    const chosen = file ? file.name : (folder && folder.length ? `${folder.length} files` : 'none');
    if (chosen === 'none') { alert('Select a JMX file or a folder.'); return; }

    const resultsEl = $('#test-results');
    resultsEl.innerHTML = '<div class="entry">Starting test run...</div>';
    $('#btn-download-results').disabled = true;

    const metricsEl = document.createElement('div');
    metricsEl.className = 'metrics';
    const m = (k, v) => `<div class="metric"><div class="k">${k}</div><div class="v">${v}</div></div>`;
    metricsEl.innerHTML = m('Total', '—') + m('Passed', '—') + m('Failed', '—') + m('p95', '—');
    resultsEl.appendChild(metricsEl);
    const bar = document.createElement('div'); bar.className = 'bar'; bar.innerHTML = '<span></span>';
    resultsEl.appendChild(bar);

    let completed = 0, total = 0;
    MockData.simulateTest(({ i, total: t, passed }) => {
      total = t; completed = i;
      const pct = Math.round((i / t) * 100);
      bar.firstElementChild.style.width = pct + '%';
      resultsEl.querySelector('.metric:nth-child(1) .v').textContent = t;
      const passedEl = resultsEl.querySelector('.metric:nth-child(2) .v');
      const failedEl = resultsEl.querySelector('.metric:nth-child(3) .v');
      const currentPassed = parseInt(passedEl.textContent === '—' ? '0' : passedEl.textContent, 10);
      const currentFailed = parseInt(failedEl.textContent === '—' ? '0' : failedEl.textContent, 10);
      if (passed) passedEl.textContent = currentPassed + 1; else failedEl.textContent = currentFailed + 1;
    }, (summary) => {
      lastTestSummary = summary;
      resultsEl.querySelector('.metric:nth-child(4) .v').textContent = summary.p95 + ' ms';
      const detail = document.createElement('div');
      detail.className = 'entry';
      detail.textContent = `Done in ${(summary.duration/1000).toFixed(2)}s • RPS: ${summary.rps} • Passed: ${summary.ok} / ${summary.total}`;
      resultsEl.appendChild(detail);
      $('#btn-download-results').disabled = false;
    });
  });

  $('#btn-download-results').addEventListener('click', () => {
    if (!lastTestSummary) return;
    const blob = new Blob([JSON.stringify(lastTestSummary, null, 2)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `test-results-${Date.now()}.json`;
    a.click();
    URL.revokeObjectURL(a.href);
  });

  // Promotion
  function simulatePromotion(targetEnv, outId) {
    promoteProgressEl.innerHTML = '';
    const steps = ['Prepare Release', `Promote to ${targetEnv.toUpperCase()}`, 'Smoke Test', 'Expose Endpoint'];
    steps.forEach(s => {
      const el = document.createElement('div');
      el.className = 'step pending';
      el.innerHTML = `<div class="dot"></div><div class="label">${s}</div><div class="time">pending</div>`;
      promoteProgressEl.appendChild(el);
    });
    let i = 0;
    const iid = setInterval(() => {
      const row = promoteProgressEl.children[i];
      if (!row) { clearInterval(iid); stageProdEndpoints.style.display = 'grid'; return; }
      row.className = 'step done'; row.querySelector('.time').textContent = 'done';
      if (i === steps.length - 1) {
        const endpoint = `https://${targetEnv}.api.example.com/${MockData.randomId('model_')}`;
        if (targetEnv === 'stage') $('#stage-endpoint').value = endpoint; else $('#prod-endpoint').value = endpoint;
      }
      i++;
    }, 500);
  }

  $('#btn-promote-stage').addEventListener('click', () => simulatePromotion('stage'));
  $('#btn-promote-prod').addEventListener('click', () => simulatePromotion('prod'));

  // Deployments view
  function renderDeployments() {
    const container = $('#deployments-list');
    container.innerHTML = '';
    MockData.fakeDeployments().forEach(d => {
      const el = document.createElement('div');
      el.className = 'item';
      el.innerHTML = `
        <div>
          <div><strong>${d.env.toUpperCase()}</strong> • ${d.status}</div>
          <div class="meta">${d.endpoint}</div>
        </div>
        <div class="meta">Updated ${d.updatedAt}</div>
      `;
      container.appendChild(el);
    });
  }

  // Init
  resetProgress();

  // Months grid toggle behavior
  const monthsGrid = document.getElementById('months-grid');
  const quartersBar = document.getElementById('quarters');
  const quarterMap = {
    Q1: ['Jan','Feb','Mar'],
    Q2: ['Apr','May','Jun'],
    Q3: ['Jul','Aug','Sep'],
    Q4: ['Oct','Nov','Dec'],
  };

  function updateQuarterButtons() {
    if (!quartersBar) return;
    Array.from(quartersBar.querySelectorAll('.quarter')).forEach(btn => {
      const q = btn.dataset.quarter;
      const months = quarterMap[q] || [];
      const allSelected = months.every(m => monthsGrid.querySelector(`.month[data-month="${m}"]`)?.classList.contains('selected'));
      btn.classList.toggle('active', allSelected);
    });
  }

  monthsGrid?.addEventListener('click', (e) => {
    const btn = e.target.closest('.month');
    if (!btn) return;
    btn.classList.toggle('selected');
    updateQuarterButtons();
  });

  // Trigger unit switching
  const triggerSelect = document.getElementById('trigger');
  function applyTriggerUnits() {
    const t = triggerSelect.value;
    const up = document.getElementById('scale-unit-up');
    const down = document.getElementById('scale-unit-down');
    const upInput = document.getElementById('scale-up');
    const downInput = document.getElementById('scale-down');
    if (t === 'cpu') {
      up.textContent = '(%)';
      down.textContent = '(%)';
      upInput.min = 1; upInput.max = 100; upInput.placeholder = 'e.g., 70';
      downInput.min = 1; downInput.max = 100; downInput.placeholder = 'e.g., 30';
    } else {
      up.textContent = '(count)';
      down.textContent = '(count)';
      upInput.min = 1; upInput.removeAttribute('max'); upInput.placeholder = 'e.g., 100';
      downInput.min = 1; downInput.removeAttribute('max'); downInput.placeholder = 'e.g., 20';
    }
  }
  triggerSelect?.addEventListener('change', applyTriggerUnits);
  applyTriggerUnits();

  // Quarters bulk toggle
  quartersBar?.addEventListener('click', (e) => {
    const btn = e.target.closest('.quarter');
    if (!btn) return;
    const q = btn.dataset.quarter;
    const months = quarterMap[q] || [];
    const allSelected = months.every(m => monthsGrid.querySelector(`.month[data-month="${m}"]`)?.classList.contains('selected'));
    months.forEach(m => {
      const el = monthsGrid.querySelector(`.month[data-month="${m}"]`);
      if (!el) return;
      if (allSelected) {
        el.classList.remove('selected');
      } else {
        el.classList.add('selected');
      }
    });
    updateQuarterButtons();
  });

  // Fixed dark theme (no toggle)
})();

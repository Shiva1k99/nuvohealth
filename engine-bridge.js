/* ============================================================================
 * engine-bridge.js
 * Runs the Nuvo engine on (simulated) raw watch data at app load and writes
 * the LIVE-computed results into window.HEALTH, so the prototype screens show
 * real algorithm output instead of hand-authored numbers.
 *
 * Load order (plain <script>, after data.js + all /engine modules, before the
 * React app): data.js → engine/*.js → engine-bridge.js → (babel app).
 *
 * Swap NuvoSensors.* for a real BLE/Health-Connect feed and the same code path
 * populates the UI from a physical device.
 * ==========================================================================*/
(function () {
  if (!window.NuvoEngine || !window.HEALTH) return;
  const H = window.HEALTH;

  // 1) Generate one night + one day of raw sensor streams.
  const seed = 7;
  const nightData = NuvoSensors.night({ minutes: 450, seed });
  const dayData = NuvoSensors.day({ seed });
  const walkBuf = NuvoSensors.walk({ steps: 8420, seed });
  const rrSample = NuvoSensors.rrWindow({ hr: 55, rmssdTarget: 48, seed });

  // 2) Profile / baselines (would come from the user's history).
  const profile = {
    age: H.user.age, rhrBaseline: 57, hrvBaseline: 48, weightKg: 72,
    stepGoal: 10000, workoutsThisWeek: 3, workoutGoal: 4, bloodScore: 80,
    rhrTrend: { slope: -0.3, direction: 'falling' },
    biomarkers: { vitaminD: 22, triglycerides: 128 },
  };

  // 3) Run the full pipeline.
  let r;
  try { r = NuvoEngine.run({ nightData, dayData, walkBuf, rrSample, profile, priorStrain: 8 }); }
  catch (e) { console.warn('[engine-bridge] pipeline error, keeping static data:', e); return; }

  const mins = (m) => `${Math.floor(m / 60)}h ${String(m % 60).padStart(2, '0')}m`;

  // 4) Patch top-level scores.
  H.vitality = r.vitality;
  H.readiness = r.recovery.value;
  H.sleepScore = r.sleep.score;
  H.vo2 = { ...H.vo2, current: r.vo2max };

  // 5) Patch band signals.
  H.band.hrv = r.cardio.nightHRV;
  H.band.rhr = r.cardio.restingHR;
  H.band.sleepDur = mins(r.sleep.asleep);
  H.band.sleepEff = r.sleep.efficiency;
  H.band.steps = r.activity.steps;
  H.band.spo2 = Math.round(r.respiratory.meanSpO2);

  // 6) Patch the Sleep metric-detail screen with the COMPUTED hypnogram.
  if (H.metrics && H.metrics.sleep) {
    const s = H.metrics.sleep;
    s.value = mins(r.sleep.asleep);
    s.caption = `Last night · score ${r.sleep.score}`;
    s.efficiency = r.sleep.efficiency;
    s.hrLow = r.cardio.restingHR - 2;
    s.stages = r.sleep.segments;        // ← engine-classified stages
    s.totals = r.sleep.totals;
    s.pct = r.sleep.pct;
  }

  // 7) Patch Recovery detail with the engine's "why" contributions.
  if (H.metrics && H.metrics.recovery) {
    const rc = H.metrics.recovery;
    rc.value = r.recovery.value;
    rc.caption = `${r.recovery.label} · ${r.recovery.advice}`;
    rc.drivers = r.recovery.contributions.map((c) => ({
      label: c.key, value: c.detail.split(' vs ')[0], note: c.detail, good: c.good,
    }));
    rc.insight = r.recovery.advice;
  }

  // 8) Patch Heart-rate detail headline values.
  if (H.metrics && H.metrics.hr) {
    H.metrics.hr.value = r.cardio.restingHR;
    H.metrics.hr.rhr = r.cardio.restingHR;
    H.metrics.hr.hrv = r.cardio.nightHRV;
    H.metrics.hr.caption = `Resting · HRV ${r.cardio.nightHRV} ms`;
  }

  // 9) Patch Steps + Activity values.
  if (H.metrics && H.metrics.steps) {
    H.metrics.steps.value = r.activity.steps.toLocaleString();
    H.metrics.steps.today = r.activity.steps;
    H.metrics.steps.activeMin = r.activity.activeMin;
  }

  // 10) Patch the daily insight + today's recommendations from the engine.
  if (r.insight) H.dailyInsight = { tag: r.insight.tag, title: r.insight.title, body: r.insight.body };
  // Keep the consumer wording off WHOOP's "Recovery" — we call it Readiness.
  if (H.dailyInsight) {
    if (H.dailyInsight.tag) H.dailyInsight.tag = H.dailyInsight.tag.replace(/Recovery/g, 'Prime').replace(/recovery/g, 'prime');
    if (H.dailyInsight.body) H.dailyInsight.body = H.dailyInsight.body.replace(/Recovery/g, 'Prime').replace(/recovery/g, 'prime');
  }
  if (r.recommendations && r.recommendations.length) {
    H.actions = r.recommendations.map((a) => ({ icon: a.icon, title: a.title, why: a.why, tag: a.tag }));
  }

  // 11) Expose a respiratory/apnea read + AFib flag for any screen that wants it.
  H.respiratory = r.respiratory;
  H.cardioFlags = { afib: r.cardio.afib.flag, cvRisk: r.cardio.cvRisk };

  // 12) Rebuild the Vitamin D forecast from the engine's glass-box model so the
  //     biomarker-detail chart is genuinely model-driven.
  if (window.NuvoForecast && H.forecasts && H.forecasts['Vitamin D']) {
    const fc = NuvoForecast.project({
      current: 22, target: 42, adherence: 0.86, weeks: 16, unit: 'ng/mL',
      drivers: [
        { label: 'Vitamin D3 60k IU weekly', weeklyEffect: 1.6, kind: 'rx' },
        { label: '15 min morning sun', weeklyEffect: 0.5, kind: 'habit' },
      ],
    });
    const months = ['Jul', 'Aug', 'Sep', 'Oct'];
    H.forecasts['Vitamin D'].projected = months.map((t, i) => {
      const p = fc.points[Math.round(((i + 1) / 4) * (fc.points.length - 1))];
      return { t, v: Math.round(p.value) };
    });
    H.forecasts['Vitamin D'].eta = `~${fc.etaWeeks} weeks`;
  }

  window.__engineResult = r; // for debugging / inspection

  // 13) Body dashboard — compute STRAIN, STRESS and HR ZONES live from the
  //     day's heart-rate trace using engine/strain.js (genuine algorithms).
  if (window.NuvoStrain && H.body) {
    try {
      const S = window.NuvoStrain;
      const age = H.user.age, restHR = r.cardio.restingHR, hrvBase = r.cardio.nightHRV;

      // Today's minutes-in-zone, built from REAL activity (not the coarse 24-pt
      // display trace, which would hold each peak for a full hour and saturate
      // the scale). Higher zones come from the day's workout session at its
      // actual average HR; lower zones from all-day light movement.
      const sess = (H.metrics.workouts.sessions || [])[0] || { mins: 50, avgHr: 130 };
      const wz = S.zoneOf(sess.avgHr, age, restHR);
      const zoneMins = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
      zoneMins[wz] += Math.round(sess.mins * 0.55);
      zoneMins[Math.min(5, wz + 1)] += Math.round(sess.mins * 0.30);
      zoneMins[Math.max(1, wz - 1)] += Math.round(sess.mins * 0.15);
      const actMin = (r.activity && r.activity.activeMin) || 64;
      zoneMins[2] += Math.round(actMin * 0.55);
      zoneMins[1] += 120 + Math.round(actMin * 0.45);   // all-day light movement (counts little)

      const ds = S.dayStrain({ zoneMins, age, restHR });
      const tgt0 = S.strainTarget(r.recovery.value);
      const to100 = (x) => Math.round(x / 21 * 100);   // present exertion on an intuitive 0–100 scale
      const st = to100(ds.strain);
      const tgt = { lo: to100(tgt0.lo), mid: to100(tgt0.mid), hi: to100(tgt0.hi) };
      const label = st < 38 ? 'Light' : st < 67 ? 'Moderate' : st < 86 ? 'Strenuous' : 'All-out';
      // Regenerate the narrative from the COMPUTED value vs target so the copy
      // can never contradict the gauge (no em-dashes in user-facing text).
      let caption;
      if (st < tgt.lo) caption = "you have headroom, and tonight's planned session fits well inside today's range";
      else if (st <= tgt.hi) caption = "you're right in your optimal zone for your prime today";
      else caption = "you're already past today's optimal load, so keep tonight easy and protect your prime";
      H.body.strain.today = st;
      H.body.strain.label = label;
      H.body.strain.target = tgt;
      H.body.strain.caption = caption;
      // Keep the week + strain-vs-recovery chart's "today" point in sync.
      if (Array.isArray(H.body.strain.week) && H.body.strain.week.length) H.body.strain.week[H.body.strain.week.length - 1] = st;
      const vr = H.body.strain.vsRecovery;
      if (Array.isArray(vr) && vr.length) vr[vr.length - 1] = { d: vr[vr.length - 1].d, strain: st, recovery: r.recovery.value };

      // Stress across the day; "now" reads the most recent samples (not a
      // synthetic resting value) so it sits coherently next to the daily average.
      const hourly = (H.metrics.hr && H.metrics.hr.day) || [];
      const sd = S.stressDay({ hrSeries: hourly, restHR, hrvBaseline: hrvBase, age });
      H.body.stress.series = sd.series;
      H.body.stress.avg = sd.avg;
      H.body.stress.split = sd.split;
      const recent = sd.series.slice(-3);
      const now = Math.round(recent.reduce((a, b) => a + b, 0) / recent.length);
      H.body.stress.now = now;
      H.body.stress.band = now < 34 ? 'calm' : now < 67 ? 'balanced' : 'stressed';

      // Surface a single, coherent VO₂ + RHR so the engine and app AGREE.
      // VO₂ is computed from the persona's canonical resting HR (58) through the
      // consumer-corrected model → ~42 ("Good"), replacing the old override that
      // silently hid the optimistic 56. RHR stays 58 to match Home / HR detail.
      const personaRHR = 58;
      H.body.metrics.rhr = personaRHR;
      H.body.metrics.hrv = hrvBase;
      if (window.NuvoActivity && window.NuvoActivity.vo2max) {
        H.body.metrics.vo2max = Math.round(window.NuvoActivity.vo2max(age, personaRHR));
        H.body.metrics.vo2Label = window.NuvoActivity.vo2Label(H.body.metrics.vo2max);
      }
      H.body.zones.bounds = S.zones(age, restHR).map((z) => ({ z: z.z, name: z.name, range: `${z.lo}\u2013${z.hi}`, color: z.color }));
      console.log('[engine-bridge] body · strain', st, label, '(trimp', ds.trimp + ') · target', tgt.lo + '-' + tgt.hi, '· stress now', now, 'avg', sd.avg);
    } catch (e) { console.warn('[engine-bridge] body compute error, keeping static:', e); }
  }

  // 14) Passive sun → Vitamin D: compute each detected block's IU (and whether
  //     it counted) live from engine/sun.js, so the Sun screen can show its work.
  if (window.NuvoSun && H.sun) {
    try {
      const out = window.NuvoSun.dailySynthesis(H.sun.blocks, { lat: H.sun.lat, dayOfYear: H.sun.dayOfYear, skinType: H.sun.skinType });
      H.sun.blocks = out.blocks;
      H.sun.today.synthIU = out.totalIU;
      console.log('[engine-bridge] sun · ' + out.totalIU + ' IU from ' + out.blocks.filter((b) => b.counted).length + ' outdoor block(s)');
    } catch (e) { console.warn('[engine-bridge] sun compute error:', e); }
  }

  console.log('[engine-bridge] live values applied · vitality', r.vitality, '· recovery', r.recovery.value, '· sleep', r.sleep.score);
})();
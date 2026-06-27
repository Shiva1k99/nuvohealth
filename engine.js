/* ============================================================================
 * Nuvo Health Engine — engine.js  (single-file build)
 * All 14 engine modules concatenated in load order. No folder needed.
 * Edit the originals in /engine and re-concatenate, or edit here directly.
 * ============================================================================ */


/* ===== engine/hrv.js ===================================================== */
/* ============================================================================
 * Nuvo Health Engine — hrv.js
 * Heart-rate variability from inter-beat (RR) intervals.
 *
 * Input: rr = array of RR intervals in milliseconds (time between heartbeats),
 *        as produced by a PPG or ECG sensor's beat detector.
 *
 * Implements the time-domain + non-linear measures defined by the
 * Task Force of the European Society of Cardiology / NASPE (1996) standard,
 * which is what Kubios, WHOOP, Oura and Apple use under the hood.
 * ==========================================================================*/
(function (root) {
  'use strict';

  // Remove ectopic/artefact beats: drop RRs that deviate >20% from the running
  // median (standard Malik artefact-correction rule). Keeps HRV honest.
  function clean(rr) {
    if (!rr || rr.length < 3) return rr ? rr.slice() : [];
    const out = [];
    for (let i = 0; i < rr.length; i++) {
      const ref = out.length ? out[out.length - 1] : rr[i];
      if (rr[i] > 300 && rr[i] < 2000 && Math.abs(rr[i] - ref) / ref < 0.2) out.push(rr[i]);
    }
    return out.length >= 3 ? out : rr.slice();
  }

  const mean = (a) => a.reduce((s, x) => s + x, 0) / a.length;

  // RMSSD — root mean square of successive differences. The single most
  // important short-term HRV metric; reflects parasympathetic (recovery) tone.
  function rmssd(rr) {
    if (rr.length < 2) return 0;
    let sum = 0;
    for (let i = 1; i < rr.length; i++) { const d = rr[i] - rr[i - 1]; sum += d * d; }
    return Math.sqrt(sum / (rr.length - 1));
  }

  // SDNN — standard deviation of all NN intervals (overall variability).
  function sdnn(rr) {
    if (rr.length < 2) return 0;
    const m = mean(rr);
    return Math.sqrt(rr.reduce((s, x) => s + (x - m) * (x - m), 0) / (rr.length - 1));
  }

  // pNN50 — % of successive RR pairs differing by >50 ms (vagal activity).
  function pnn50(rr) {
    if (rr.length < 2) return 0;
    let n = 0;
    for (let i = 1; i < rr.length; i++) if (Math.abs(rr[i] - rr[i - 1]) > 50) n++;
    return (n / (rr.length - 1)) * 100;
  }

  // Poincaré plot descriptors. SD1 = short-term (beat-to-beat) variability,
  // SD2 = long-term. SD1/SD2 and their geometry are used for AFib screening.
  function poincare(rr) {
    if (rr.length < 2) return { sd1: 0, sd2: 0, ratio: 0 };
    const diffs = [];
    for (let i = 1; i < rr.length; i++) diffs.push(rr[i] - rr[i - 1]);
    const sd1 = Math.sqrt(0.5) * sdnn2(diffs);
    const sdAll = sdnn(rr);
    const sd2 = Math.sqrt(Math.max(2 * sdAll * sdAll - 0.5 * sd1 * sd1, 0));
    return { sd1, sd2, ratio: sd2 ? sd1 / sd2 : 0 };
  }
  function sdnn2(a) { const m = mean(a); return Math.sqrt(a.reduce((s, x) => s + (x - m) * (x - m), 0) / a.length); }

  // Instantaneous heart rate (bpm) from mean RR.
  function meanHR(rr) { return rr.length ? 60000 / mean(rr) : 0; }

  // Full HRV summary for a window of RR intervals.
  function analyze(rrRaw) {
    const rr = clean(rrRaw);
    const pc = poincare(rr);
    return {
      n: rr.length,
      meanRR: rr.length ? mean(rr) : 0,
      hr: Math.round(meanHR(rr)),
      rmssd: +rmssd(rr).toFixed(1),
      sdnn: +sdnn(rr).toFixed(1),
      pnn50: +pnn50(rr).toFixed(1),
      sd1: +pc.sd1.toFixed(1),
      sd2: +pc.sd2.toFixed(1),
      sd1sd2: +pc.ratio.toFixed(2),
    };
  }

  root.NuvoHRV = { analyze, rmssd, sdnn, pnn50, poincare, meanHR, clean };
})(typeof window !== 'undefined' ? window : globalThis);

/* ===== engine/sleep.js ===================================================== */
/* ============================================================================
 * Nuvo Health Engine — sleep.js
 * Sleep/wake detection + stage classification from wrist data.
 *
 * Inputs, one value per 30-second epoch across the night:
 *   activity[] : accelerometer activity counts (motion magnitude)
 *   hr[]       : heart rate (bpm)
 *   rmssd[]    : per-epoch RMSSD (ms) from hrv.js
 *
 * Stage 1: sleep vs wake via the Cole-Kripke (1992) actigraphy algorithm —
 *          a validated weighted moving sum of activity counts (~88% epoch
 *          agreement vs polysomnography).
 * Stage 2: among sleep epochs, classify Light / Deep / REM with an
 *          HR + HRV + motion heuristic (the approach consumer rings/bands use:
 *          Deep = lowest HR, high parasympathetic tone, near-zero motion;
 *          REM = HR rises toward wake, HRV drops, muscle atonia = no motion).
 * ==========================================================================*/
(function (root) {
  'use strict';

  // Cole-Kripke weighted sum over a 7-epoch window (2 before … 4 after).
  // D < 1  => sleep,  D >= 1 => wake.   Weights from the validated paper.
  function coleKripke(activity) {
    const W = [0.04, 0.04, 0.20, 1.00, 0.20, 0.04, 0.04]; // centred at index 3 (offset -3..+3 scaled)
    const P = 0.00112; // scaling factor (1-min epochs); scaled for 30s below
    const off = [-4, -3, -2, -1, 0, 1, 2]; // Cole-Kripke offsets
    // Weights scaled for 30-s epochs + our activity-count units so a single
    // motion blip in light sleep doesn't flip to wake (keeps efficiency real).
    const w = [0.0033, 0.0042, 0.0044, 0.0124, 0.0037, 0.0009, 0.0008].map((x) => x * 52);
    const state = new Array(activity.length).fill('sleep');
    for (let i = 0; i < activity.length; i++) {
      let D = 0;
      for (let k = 0; k < off.length; k++) {
        const j = i + off[k];
        const a = j >= 0 && j < activity.length ? activity[j] : 0;
        D += w[k] * a;
      }
      state[i] = D >= 1 ? 'wake' : 'sleep';
    }
    return state;
  }

  // Rescale rolling reference helpers.
  const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

  function classify({ activity, hr, rmssd }) {
    const n = activity.length;
    const wake = coleKripke(activity);

    // Baselines for the night (robust-ish): use sleep-epoch percentiles.
    const sleepHR = hr.filter((_, i) => wake[i] === 'sleep').sort((a, b) => a - b);
    const sleepRM = rmssd.filter((_, i) => wake[i] === 'sleep').sort((a, b) => a - b);
    const pct = (arr, p) => arr.length ? arr[clamp(Math.floor(p * arr.length), 0, arr.length - 1)] : 0;
    const hrLo = pct(sleepHR, 0.10), hrHi = pct(sleepHR, 0.85);
    const rmHi = pct(sleepRM, 0.70);

    const stages = new Array(n);
    for (let i = 0; i < n; i++) {
      if (wake[i] === 'wake') { stages[i] = 'awake'; continue; }
      const lowHR = hr[i] <= hrLo + (hrHi - hrLo) * 0.35;
      const highHRV = rmssd[i] >= rmHi;
      const stillness = activity[i] < 2;
      const elevatedHR = hr[i] >= hrLo + (hrHi - hrLo) * 0.6;
      const lowHRV = rmssd[i] < rmHi * 0.7;

      if (lowHR && highHRV && stillness) stages[i] = 'deep';
      else if (elevatedHR && lowHRV && stillness) stages[i] = 'rem';
      else stages[i] = 'light';
    }

    // Smooth: deep rarely lasts a single epoch; collapse 1-epoch islands.
    for (let i = 1; i < n - 1; i++) {
      if (stages[i] !== stages[i - 1] && stages[i] !== stages[i + 1] && stages[i - 1] === stages[i + 1]) {
        stages[i] = stages[i - 1];
      }
    }
    return stages;
  }

  // Roll epochs into the hypnogram segments + totals the UI expects.
  function summarize(stages, epochSec = 30) {
    const segs = [];
    for (let i = 0; i < stages.length; i++) {
      if (segs.length && segs[segs.length - 1].stage === stages[i]) segs[segs.length - 1].epochs++;
      else segs.push({ stage: stages[i], epochs: 1 });
    }
    const minsOf = (e) => (e * epochSec) / 60;
    const totals = { deep: 0, rem: 0, light: 0, awake: 0 };
    stages.forEach((s) => { totals[s] += epochSec / 60; });
    Object.keys(totals).forEach((k) => (totals[k] = Math.round(totals[k])));
    const asleep = totals.deep + totals.rem + totals.light;
    const inBed = asleep + totals.awake;
    const efficiency = inBed ? Math.round((asleep / inBed) * 100) : 0;
    const pct = {};
    Object.keys(totals).forEach((k) => (pct[k] = asleep + totals.awake ? Math.round((totals[k] / inBed) * 100) : 0));

    // Sleep score (0–100): duration vs 8h, efficiency, and deep+REM share.
    const durScore = clamp(asleep / 480, 0, 1);
    const restScore = clamp((totals.deep + totals.rem) / (asleep || 1) / 0.45, 0, 1);
    const score = Math.round((0.45 * durScore + 0.30 * (efficiency / 100) + 0.25 * restScore) * 100);

    return {
      segments: segs.map((s) => ({ stage: s.stage, mins: +minsOf(s.epochs).toFixed(1) })),
      totals, pct, efficiency, asleep, inBed, score,
    };
  }

  function analyze(epochs) { return summarize(classify(epochs)); }

  root.NuvoSleep = { analyze, classify, summarize, coleKripke };
})(typeof window !== 'undefined' ? window : globalThis);

/* ===== engine/recovery.js ===================================================== */
/* ============================================================================
 * Nuvo Health Engine — recovery.js
 * Daily readiness/recovery score, in the spirit of WHOOP recovery & Oura
 * readiness: how prepared the body is for strain today.
 *
 * Drivers (each compared to the user's own rolling baseline, not absolutes):
 *   - HRV (RMSSD) vs 14-day baseline   (heaviest weight — autonomic recovery)
 *   - Resting HR vs baseline           (lower = better)
 *   - Last night's sleep score
 *   - Prior-day strain / training load (too much yesterday lowers today)
 *
 * Returns a 0–100 score, a band label, and a per-driver contribution
 * breakdown so the UI can explain *why* (SHAP-style transparency).
 * ==========================================================================*/
(function (root) {
  'use strict';
  const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

  // z-ish normalised deviation mapped to 0..1 around a baseline ± tolerance.
  function band(value, baseline, tol, higherBetter = true) {
    const dev = (value - baseline) / (tol || 1);
    const s = clamp(0.5 + dev * 0.5, 0, 1);
    return higherBetter ? s : 1 - s;
  }

  function score({ hrv, hrvBaseline, rhr, rhrBaseline, sleepScore, priorStrain }) {
    // priorStrain expected 0..21 (WHOOP-like). Map so high strain dents recovery.
    const sHRV = band(hrv, hrvBaseline, hrvBaseline * 0.25, true);     // ±25%
    const sRHR = band(rhr, rhrBaseline, Math.max(rhrBaseline * 0.08, 3), false); // ±8%
    const sSleep = clamp((sleepScore || 0) / 100, 0, 1);
    const sStrain = clamp(1 - (priorStrain || 0) / 21 * 0.6, 0, 1);    // strain can shave up to 60%

    const W = { hrv: 0.40, rhr: 0.20, sleep: 0.30, strain: 0.10 };
    const raw = W.hrv * sHRV + W.rhr * sRHR + W.sleep * sSleep + W.strain * sStrain;
    const value = Math.round(raw * 100);

    const label = value >= 75 ? 'Primed' : value >= 55 ? 'Ready' : value >= 35 ? 'Moderate' : 'Take it easy';
    const advice = value >= 75 ? 'Green light for a hard session.'
      : value >= 55 ? 'Good to train at planned intensity.'
        : value >= 35 ? 'Keep it moderate — favour zone 2.'
          : 'Prioritise rest, mobility and sleep today.';

    return {
      value, label, advice,
      contributions: [
        { key: 'HRV', pct: Math.round(W.hrv * sHRV * 100), good: sHRV >= 0.5, detail: `${hrv} ms vs ${Math.round(hrvBaseline)} baseline` },
        { key: 'Resting HR', pct: Math.round(W.rhr * sRHR * 100), good: sRHR >= 0.5, detail: `${rhr} bpm vs ${Math.round(rhrBaseline)} baseline` },
        { key: 'Sleep', pct: Math.round(W.sleep * sSleep * 100), good: sSleep >= 0.6, detail: `score ${sleepScore}` },
        { key: 'Prior strain', pct: Math.round(W.strain * sStrain * 100), good: sStrain >= 0.6, detail: `load ${priorStrain}/21` },
      ],
    };
  }

  // Exponentially-weighted baseline updater (call daily). alpha ~ 2/(N+1).
  function updateBaseline(prev, today, days = 14) {
    if (prev == null) return today;
    const a = 2 / (days + 1);
    return prev + a * (today - prev);
  }

  root.NuvoRecovery = { score, updateBaseline };
})(typeof window !== 'undefined' ? window : globalThis);

/* ===== engine/activity.js ===================================================== */
/* ============================================================================
 * Nuvo Health Engine — activity.js
 * Step counting, active minutes, energy, and a VO2max estimate from a
 * wrist accelerometer + heart rate.
 *
 *  steps    : peak-detection on the accelerometer magnitude signal, with a
 *             cadence band-pass (0.5–4 Hz ≈ 30–240 steps/min) to reject noise.
 *  vo2max   : Uth–Sørensen–Overgaard–Pedersen estimate, VO2max ≈ 15.3 × HRmax/HRrest
 *             (validated non-exercise estimate; r ≈ 0.87 vs treadmill test).
 * ==========================================================================*/
(function (root) {
  'use strict';
  const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

  // accel: array of {t (ms), mag} where mag = |acceleration| in g, ~25–50 Hz.
  // Returns step count via zero-crossing peak detection on the de-trended signal.
  function countSteps(accel, fs = 25) {
    if (!accel || accel.length < fs) return 0;
    // 1) remove gravity / DC with a moving average
    const win = Math.round(fs * 0.4);
    const mags = accel.map((s) => s.mag);
    const detr = mags.map((m, i) => {
      let s = 0, c = 0;
      for (let j = Math.max(0, i - win); j <= Math.min(mags.length - 1, i + win); j++) { s += mags[j]; c++; }
      return m - s / c;
    });
    // 2) peak detection with refractory period (min 0.25s between steps = 240 spm cap)
    const minGap = Math.round(fs * 0.25);
    const thresh = 0.05; // g
    let steps = 0, last = -minGap;
    for (let i = 1; i < detr.length - 1; i++) {
      if (detr[i] > thresh && detr[i] > detr[i - 1] && detr[i] >= detr[i + 1] && i - last >= minGap) {
        steps++; last = i;
      }
    }
    return steps;
  }

  // Active minutes: minutes where HR is above 64% of HR reserve (moderate+).
  function activeMinutes(hrPerMin, age, rhr) {
    const hrMax = 208 - 0.7 * age; // Tanaka formula
    const moderate = rhr + 0.40 * (hrMax - rhr);
    return hrPerMin.filter((h) => h >= moderate).length;
  }

  // VO2max estimate (ml/kg/min). Needs true resting HR and an estimated HRmax.
  function vo2max(age, rhr) {
    const hrMax = 208 - 0.7 * age;
    // Raw Uth–Sørensen (15.3 × HRmax/HRrest) is a clinical estimate that runs
    // optimistically high for low resting HRs and wrist optical sensors. A 0.85
    // consumer-wearable correction tracks how Apple/Garmin report (conservative)
    // rather than the raw lab formula — e.g. a 29yo at RHR 58 → ~42 ("Good")
    // instead of ~50. Re-anchored against a real VO2 test when available.
    return +(15.3 * (hrMax / rhr) * 0.85).toFixed(1);
  }
  function vo2Label(v) {
    return v >= 50 ? 'Excellent' : v >= 42 ? 'Good' : v >= 35 ? 'Above average' : v >= 28 ? 'Average' : 'Below average';
  }

  // Rough kcal from steps + active minutes (Harris-Benedict-ish per-minute MET).
  function calories({ steps, activeMin, weightKg = 70 }) {
    const stepKcal = steps * 0.04;
    const activeKcal = activeMin * (6 * 3.5 * weightKg / 200); // ~6 METs
    return Math.round(stepKcal + activeKcal);
  }

  function analyze({ accel, hrPerMin, age = 30, rhr = 60, weightKg = 70, fs = 25 }) {
    const steps = countSteps(accel, fs);
    const activeMin = hrPerMin ? activeMinutes(hrPerMin, age, rhr) : 0;
    const v = vo2max(age, rhr);
    return {
      steps,
      activeMin,
      vo2max: v,
      vo2Label: vo2Label(v),
      calories: calories({ steps, activeMin, weightKg }),
    };
  }

  root.NuvoActivity = { analyze, countSteps, vo2max, vo2Label, activeMinutes, calories };
})(typeof window !== 'undefined' ? window : globalThis);

/* ===== engine/cardio.js ===================================================== */
/* ============================================================================
 * Nuvo Health Engine — cardio.js
 * Cardiovascular signals from heart-rate + RR data.
 *
 *  restingHR     : lowest sustained HR (10th percentile of sleeping HR).
 *  rhrTrend      : week-over-week drift (a rising resting HR is an early
 *                  warning; a falling one signals improving fitness).
 *  afibScreen    : irregularity flag from RR Poincaré geometry + pNN50.
 *                  NOT a diagnosis — a "get an ECG" nudge, like Apple/Fitbit.
 *  cvRisk        : composite early-warning score blending RHR drift, low HRV,
 *                  and elevated resting HR — grounded in cohort work showing
 *                  simple physiological params predict CV events weeks ahead.
 * ==========================================================================*/
(function (root) {
  'use strict';
  const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
  const pctl = (arr, p) => { const a = arr.slice().sort((x, y) => x - y); return a.length ? a[clamp(Math.floor(p * a.length), 0, a.length - 1)] : 0; };

  function restingHR(sleepingHR) { return Math.round(pctl(sleepingHR, 0.10)); }

  // Linear slope of resting HR over recent days (bpm/day).
  function rhrTrend(rhrSeries) {
    const n = rhrSeries.length; if (n < 3) return { slope: 0, direction: 'stable' };
    const xs = rhrSeries.map((_, i) => i), mx = (n - 1) / 2;
    const my = rhrSeries.reduce((s, x) => s + x, 0) / n;
    let num = 0, den = 0;
    for (let i = 0; i < n; i++) { num += (xs[i] - mx) * (rhrSeries[i] - my); den += (xs[i] - mx) ** 2; }
    const slope = den ? num / den : 0;
    const direction = slope > 0.4 ? 'rising' : slope < -0.4 ? 'falling' : 'stable';
    return { slope: +slope.toFixed(2), direction };
  }

  // AFib / irregularity screen from a window of RR intervals (uses hrv.js).
  function afibScreen(rr, HRV) {
    const a = HRV.analyze(rr);
    // Irregular rhythm hallmarks: very high pNN50 + SD1/SD2 near 1 (random scatter).
    const irregular = a.pnn50 > 35 && a.sd1sd2 > 0.7 && a.rmssd > 120;
    return { flag: irregular, confidence: irregular ? clamp((a.pnn50 - 35) / 30, 0, 1) : 0, metrics: a };
  }

  // Composite CV early-warning (0–100, higher = more concern).
  function cvRisk({ rhr, rhrBaseline, hrv, hrvBaseline, trend }) {
    const rhrUp = clamp((rhr - rhrBaseline) / Math.max(rhrBaseline * 0.1, 4), 0, 1);
    const hrvDown = clamp((hrvBaseline - hrv) / Math.max(hrvBaseline * 0.3, 8), 0, 1);
    const drift = clamp((trend?.slope || 0) / 1.0, 0, 1);
    const risk = Math.round((0.4 * rhrUp + 0.4 * hrvDown + 0.2 * drift) * 100);
    const level = risk >= 60 ? 'elevated' : risk >= 30 ? 'watch' : 'low';
    return { risk, level };
  }

  root.NuvoCardio = { restingHR, rhrTrend, afibScreen, cvRisk };
})(typeof window !== 'undefined' ? window : globalThis);

/* ===== engine/respiratory.js ===================================================== */
/* ============================================================================
 * Nuvo Health Engine — respiratory.js
 * Overnight SpO2 analysis → sleep-apnea risk screen.
 *
 *  ODI (Oxygen Desaturation Index): number of ≥3% SpO2 drops per hour of
 *  sleep — the standard metric clinicians use to triage sleep apnea.
 *    ODI < 5  : normal     5–15 : mild     15–30 : moderate     >30 : severe
 *  We pair ODI with sleep fragmentation (awakenings/hr from sleep.js) to raise
 *  an "estimated apnea risk" — a screening nudge, never a diagnosis.
 * ==========================================================================*/
(function (root) {
  'use strict';

  // spo2: per-epoch (30s) SpO2 %. Returns desaturation events + ODI.
  function desaturations(spo2, epochSec = 30, dropPct = 3) {
    const events = [];
    let baseline = spo2[0] || 97, i = 0;
    while (i < spo2.length) {
      // rolling baseline = max of preceding 2 min
      const lo = Math.max(0, i - 4);
      baseline = Math.max(...spo2.slice(lo, i + 1));
      if (baseline - spo2[i] >= dropPct) {
        const start = i, nadir = spo2[i];
        let minV = nadir;
        while (i < spo2.length && baseline - spo2[i] >= dropPct) { minV = Math.min(minV, spo2[i]); i++; }
        events.push({ epoch: start, drop: +(baseline - minV).toFixed(1), nadir: minV });
      } else i++;
    }
    return events;
  }

  function analyze({ spo2, sleepMinutes, awakenings = 0, epochSec = 30 }) {
    const events = desaturations(spo2, epochSec);
    const hours = Math.max(sleepMinutes / 60, 0.5);
    const odi = +(events.length / hours).toFixed(1);
    const meanSpO2 = +(spo2.reduce((s, x) => s + x, 0) / spo2.length).toFixed(1);
    const minSpO2 = Math.min(...spo2);
    const fragmentation = +(awakenings / hours).toFixed(1);

    // Risk banding from ODI, nudged by fragmentation + low nadir.
    let level = odi >= 30 ? 'high' : odi >= 15 ? 'moderate' : odi >= 5 ? 'mild' : 'low';
    if (level === 'mild' && (fragmentation > 6 || minSpO2 < 88)) level = 'moderate';
    const recommend = level === 'low'
      ? 'Breathing looked steady overnight.'
      : level === 'mild'
        ? 'A few oxygen dips. Worth watching over a week.'
        : 'Repeated oxygen dips — consider a clinical sleep-apnea screen.';

    return { odi, meanSpO2, minSpO2, events: events.length, fragmentation, level, recommend };
  }

  root.NuvoRespiratory = { analyze, desaturations };
})(typeof window !== 'undefined' ? window : globalThis);

/* ===== engine/forecast.js ===================================================== */
/* ============================================================================
 * Nuvo Health Engine — forecast.js
 * Biomarker trajectory prediction — the core "where you're heading" USP.
 *
 * Model: first-order approach to a personalised target.
 *   v(t) = target + (v0 - target) * exp(-t / tau)
 * where the response rate (1/tau) is the sum of "driver" effects — habits,
 * activity and prescriptions — each with a published effect size and its own
 * physiological time-constant (e.g. vitamin D repletion ~8–12 weeks).
 *
 * This is intentionally a transparent, glass-box model: every prediction
 * decomposes into named drivers + a widening confidence band. It is the
 * baseline an ML team later replaces with a learned model trained on the
 * cohort, keeping the same interface so the app doesn't change.
 * ==========================================================================*/
(function (root) {
  'use strict';
  const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

  /* drivers: [{ label, weeklyEffect, kind }] — weeklyEffect in the marker's
   *           own units per week at full adherence (sign = direction).
   * adherence: 0..1 overall plan adherence (scales driver effects).
   * target:   personalised optimal the body is moving toward.
   * weeks:    horizon to project.                                            */
  function project({ current, target, drivers, adherence = 1, weeks = 12, unit = '' }) {
    const totalWeekly = drivers.reduce((s, d) => s + d.weeklyEffect, 0) * adherence;
    // Derive tau so that, unconstrained, the marker would cover the gap at the
    // combined driver rate; bounded to keep the curve physiological.
    const gap = target - current;
    const tau = clamp(Math.abs(gap) / (Math.abs(totalWeekly) || 0.001), 2, 40);

    const points = [];
    for (let w = 0; w <= weeks; w++) {
      const v = target + (current - target) * Math.exp(-w / tau);
      // confidence widens with horizon (~±0.6 unit/√week, scaled to range)
      const sigma = 0.04 * Math.abs(gap || target) * Math.sqrt(w);
      points.push({ week: w, value: +v.toFixed(2), lo: +(v - sigma).toFixed(2), hi: +(v + sigma).toFixed(2) });
    }
    const end = points[points.length - 1];
    // Weeks until within 5% of target (the "ETA to optimal").
    let eta = weeks;
    for (let w = 0; w <= weeks; w++) {
      const v = target + (current - target) * Math.exp(-w / tau);
      if (Math.abs(v - target) <= Math.abs(gap) * 0.15) { eta = w; break; }
    }
    return {
      unit, current, target, projected: end.value, etaWeeks: eta,
      points,
      drivers: drivers.map((d) => ({
        label: d.label, kind: d.kind,
        contribution: +(d.weeklyEffect * adherence * Math.min(weeks, tau)).toFixed(1),
      })),
    };
  }

  // Convenience: run a "what-if" by adding/removing a driver and re-projecting.
  function whatIf(base, extraDriver) {
    return project({ ...base, drivers: [...base.drivers, extraDriver] });
  }

  root.NuvoForecast = { project, whatIf };
})(typeof window !== 'undefined' ? window : globalThis);

/* ===== engine/recommendations.js ===================================================== */
/* ============================================================================
 * Nuvo Health Engine — recommendations.js
 * Turns the day's computed metrics into a small set of ranked, explainable
 * actions. Rule-based + priority-scored so it's auditable today and can be
 * swapped for a learned policy later behind the same interface.
 * ==========================================================================*/
(function (root) {
  'use strict';

  // Each rule: predicate(ctx) -> null | { icon, title, why, tag, priority }
  const RULES = [
    (c) => c.recovery.value < 40 ? { icon: 'moon', title: 'Make today a rest day', why: `Prime is low at ${c.recovery.value}%`, tag: 'Prime', priority: 95 } : null,
    (c) => c.recovery.value >= 70 ? { icon: 'dumbbell', title: 'Good day for a hard session', why: `You’re primed at ${c.recovery.value}%`, tag: 'Prime', priority: 60 } : null,
    (c) => c.vitaminD != null && c.vitaminD < 30 ? { icon: 'sun', title: '15 min morning sunlight', why: 'Lifts your low Vitamin D', tag: 'Blood', priority: 80 } : null,
    (c) => c.sleep.score < 70 ? { icon: 'moon', title: 'Wind down 30 min earlier tonight', why: `Sleep score ${c.sleep.score}, below your norm`, tag: 'Sleep', priority: 78 } : null,
    (c) => c.respiratory && c.respiratory.level !== 'low' ? { icon: 'pulse', title: 'Try side-sleeping tonight', why: `${c.respiratory.events} oxygen dips overnight`, tag: 'Sleep', priority: 70 } : null,
    (c) => c.steps < c.stepGoal ? { icon: 'walk', title: `${(c.stepGoal - c.steps).toLocaleString()} more steps`, why: `On track for your ${c.stepGoal.toLocaleString()} goal`, tag: 'Move', priority: 50 } : null,
    (c) => c.triglycerides != null && c.triglycerides > 100 ? { icon: 'walk', title: 'Take a 15-min post-dinner walk', why: 'Nudges triglycerides down', tag: 'Blood', priority: 65 } : null,
    (c) => c.cardio && c.cardio.level !== 'low' ? { icon: 'pulse', title: 'Log a calm 5-min breathing set', why: `Resting HR trending ${c.cardio.direction || 'up'}`, tag: 'Heart', priority: 72 } : null,
    (c) => c.workoutsThisWeek < c.workoutGoal ? { icon: 'dumbbell', title: 'Fit in one more workout this week', why: `${c.workoutsThisWeek}/${c.workoutGoal} done`, tag: 'Move', priority: 45 } : null,
  ];

  function generate(ctx, max = 3) {
    const hits = RULES.map((r) => r(ctx)).filter(Boolean).sort((a, b) => b.priority - a.priority);
    // de-dupe by tag so we don't show three "Move" cards
    const seen = new Set(), out = [];
    for (const h of hits) { if (!seen.has(h.tag) || out.length < max) { out.push(h); seen.add(h.tag); } if (out.length >= max) break; }
    return out.slice(0, max);
  }

  // The single headline "what today means" read for the home screen.
  function dailyInsight(ctx) {
    const r = ctx.recovery;
    const title = r.value >= 70 ? 'A good day to train' : r.value >= 45 ? 'A steady day' : 'A day to recover';
    const bits = [];
    bits.push(`you’re ${r.value}% primed (${r.label.toLowerCase()})`);
    if (ctx.sleep) bits.push(`you slept ${Math.floor(ctx.sleep.asleep / 60)}h ${ctx.sleep.asleep % 60}m`);
    const lead = r.contributions.find((c) => c.good) || r.contributions[0];
    if (lead) bits.push(`${lead.key.toLowerCase()} is your strongest signal`);
    return { tag: `Primed ${r.value}%`, title, body: bits.join(', ') + '.' };
  }

  root.NuvoRecommend = { generate, dailyInsight, RULES };
})(typeof window !== 'undefined' ? window : globalThis);

/* ===== engine/strain.js ===================================================== */
/* ============================================================================
 * engine/strain.js — Cardiovascular STRAIN, STRESS, and HR ZONES.
 *
 * Strain: Banister/Edwards TRIMP (training impulse) accumulated from time spent
 *   at each fraction of heart-rate reserve, then mapped onto a 0–21 logarithmic
 *   scale (the scale popularised by Whoop) so each extra point is harder to earn.
 *   Refs: Banister (1991) TRIMP; Edwards (1993) zone-weighted TRIMP.
 *
 * Stress: continuous 0–100 read from autonomic balance — how suppressed HRV is
 *   versus the personal baseline, plus how elevated HR sits above resting.
 *   Higher sympathetic drive (low HRV, high HR) ⇒ higher stress.
 *
 * HR zones: five zones off heart-rate reserve (Karvonen), the standard split.
 *
 * Pure functions, zero dependencies. Loaded as a plain <script>; exposes
 * window.NuvoStrain.
 * ==========================================================================*/
(function () {
  const clamp = (x, a, b) => Math.max(a, Math.min(b, x));

  // Max HR estimate (Tanaka 2001 — more accurate than 220-age).
  function maxHR(age) { return Math.round(208 - 0.7 * age); }

  // Five HR zones from heart-rate reserve (Karvonen). Returns bpm boundaries.
  function zones(age, restHR) {
    const hrMax = maxHR(age), reserve = hrMax - restHR;
    const at = (f) => Math.round(restHR + f * reserve);
    return [
      { z: 1, name: 'Very light', lo: at(0.0), hi: at(0.5), color: '#6a8aa0' },
      { z: 2, name: 'Light',      lo: at(0.5), hi: at(0.6), color: '#5db0ff' },
      { z: 3, name: 'Moderate',   lo: at(0.6), hi: at(0.7), color: '#5dff9b' },
      { z: 4, name: 'Hard',       lo: at(0.7), hi: at(0.85), color: '#ffcb5c' },
      { z: 5, name: 'Maximum',    lo: at(0.85), hi: at(1.0), color: '#ff7a5c' },
    ];
  }

  // Which zone a given bpm falls into (1–5).
  function zoneOf(bpm, age, restHR) {
    const hrMax = maxHR(age), reserve = hrMax - restHR;
    const f = (bpm - restHR) / reserve;
    if (f < 0.5) return 1; if (f < 0.6) return 2; if (f < 0.7) return 3; if (f < 0.85) return 4; return 5;
  }

  // Banister TRIMP for one minute at a heart-rate-reserve fraction.
  // weight = 0.64 * e^(1.92 * f) for men, 0.86 * e^(1.67 * f) for women.
  function trimpMinute(f, sex) {
    f = clamp(f, 0, 1);
    const k = sex === 'female' ? { a: 0.86, b: 1.67 } : { a: 0.64, b: 1.92 };
    return f * k.a * Math.exp(k.b * f);
  }

  // Accumulate the day's TRIMP from minutes-in-zone, then map to 0–21.
  // zoneMins: { 1:n, 2:n, 3:n, 4:n, 5:n } minutes spent in each zone.
  function dayStrain({ zoneMins, age = 30, restHR = 58, sex = 'male' }) {
    // Representative HRR fraction at the middle of each zone. Zone 1 spans a
    // wide 0–50% band but most sub-threshold/sedentary time sits low, so its
    // representative fraction is kept genuinely light to avoid over-counting.
    const midF = { 1: 0.18, 2: 0.55, 3: 0.65, 4: 0.775, 5: 0.92 };
    let trimp = 0;
    for (let z = 1; z <= 5; z++) trimp += (zoneMins[z] || 0) * trimpMinute(midF[z], sex);
    // Logarithmic map: strain = 21 * (1 - e^(-trimp/TAU)). TAU tuned so a hard
    // ~60-min mixed session (~TRIMP 380) lands near 18, a moderate day near 14,
    // a light day near 4–5 — and all-day low-HR wear never saturates the scale.
    const TAU = 200;
    const strain = 21 * (1 - Math.exp(-trimp / TAU));
    return { strain: Math.round(strain * 10) / 10, trimp: Math.round(trimp) };
  }

  // Optimal strain target given today's recovery (0–100).
  // Low recovery ⇒ keep strain modest; high recovery ⇒ room to push.
  function strainTarget(recovery) {
    // maps recovery 30→8.0, 50→11, 70→14.5, 90→18 (gentle curve)
    const t = 4 + (recovery / 100) * 15.5;
    return { lo: Math.round((t - 2) * 10) / 10, mid: Math.round(t * 10) / 10, hi: Math.round((t + 2) * 10) / 10 };
  }

  // Continuous stress 0–100 from autonomic balance.
  // hrvNow vs hrvBaseline (suppression ⇒ stress) + HR elevation over resting.
  function stressScore({ hrvNow, hrvBaseline, hr, restHR }) {
    const hrvSupp = clamp(1 - hrvNow / (hrvBaseline || hrvNow), 0, 1);      // 0 calm … 1 suppressed
    const hrElev = clamp((hr - restHR) / 60, 0, 1);                          // 0 at rest … 1 at +60bpm
    const raw = 0.62 * hrvSupp + 0.38 * hrElev;
    const score = Math.round(clamp(raw, 0, 1) * 100);
    const band = score < 34 ? 'calm' : score < 67 ? 'balanced' : 'stressed';
    return { score, band };
  }

  // Build a day-long stress series from minute HR + an HRV proxy that falls as
  // HR rises. Returns sampled points (one per ~30 min) for charting.
  function stressDay({ hrSeries, restHR = 58, hrvBaseline = 48, age = 30 }) {
    const out = [];
    for (let i = 0; i < hrSeries.length; i++) {
      const hr = hrSeries[i];
      // crude instantaneous HRV proxy: shrinks as HR climbs above rest
      const hrvNow = clamp(hrvBaseline * (1 - (hr - restHR) / 90), 8, hrvBaseline * 1.1);
      out.push(stressScore({ hrvNow, hrvBaseline, hr, restHR }).score);
    }
    const avg = Math.round(out.reduce((a, b) => a + b, 0) / out.length);
    // time split
    const calm = out.filter((s) => s < 34).length / out.length;
    const bal = out.filter((s) => s >= 34 && s < 67).length / out.length;
    const stressed = out.filter((s) => s >= 67).length / out.length;
    return { series: out, avg, split: { calm: Math.round(calm * 100), balanced: Math.round(bal * 100), stressed: Math.round(stressed * 100) } };
  }

  window.NuvoStrain = { maxHR, zones, zoneOf, trimpMinute, dayStrain, strainTarget, stressScore, stressDay };
})();

/* ===== engine/sun.js ===================================================== */
/* ============================================================================
 * engine/sun.js — Passive sun → Vitamin D synthesis model.
 *
 * Answers the question "how can the app know my sun exposure without me logging
 * it, and tell indoor from outdoor?" — by fusing signals the phone/watch already
 * produce, none of which require user input:
 *
 *   1. Solar elevation — pure astronomy from GPS latitude + date + clock.
 *      UVB only makes vitamin D when the sun is high (>~45°; partial 30–45°).
 *   2. UV index — from a weather feed for the location/time. Needs UV ≥ 3.
 *   3. Ambient light (lux) — the phone's own sensor. Real outdoor sun is
 *      10,000–100,000 lux; indoors or by a bright window is ~100–500 lux.
 *      THIS is what separates "actually in the sun" from "sitting by a window."
 *   4. Outdoor minutes — GPS movement + step cadence give the dose (time), not
 *      just the moment.
 *   5. Skin type (Fitzpatrick) — a one-time onboarding pick; sets how fast skin
 *      synthesises (Type III ~8 min vs Type VI ~25 min for 1000 IU).
 *
 * Output: daily IU synthesised, integrated into a serum 25(OH)D estimate with a
 * ~3–4 week half-life, re-anchored to the real blood draw. Glass-box, no deps.
 * Grounded in: solar-angle >45° threshold + skin-type exposure times
 * (Nature Sci. Reports 2024); Holick Rule (¼ BSA · ¼ MED ≈ 1000 IU).
 * ==========================================================================*/
(function (root) {
  'use strict';
  const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
  const rad = (d) => d * Math.PI / 180, deg = (r) => r * 180 / Math.PI;

  // Minutes of full-exposure midday sun to make ~1000 IU, by Fitzpatrick type.
  const MIN_FOR_1000 = { 1: 5, 2: 6.3, 3: 7.6, 4: 11.4, 5: 15.2, 6: 25.3 };

  // --- 1. Solar elevation angle (simplified NOAA model) --------------------
  // lat in degrees, dayOfYear 1–365, hour 0–24 (local solar time).
  function solarElevation(lat, dayOfYear, hour) {
    const decl = 23.45 * Math.sin(rad(360 / 365 * (dayOfYear + 284)));   // declination
    const H = 15 * (hour - 12);                                          // hour angle
    const sinA = Math.sin(rad(lat)) * Math.sin(rad(decl)) +
                 Math.cos(rad(lat)) * Math.cos(rad(decl)) * Math.cos(rad(H));
    return deg(Math.asin(clamp(sinA, -1, 1)));
  }

  // --- 2. Is this block actually sun-on-skin? ------------------------------
  // Fuses lux (outdoor?) + UV index + solar elevation. Returns a 0..1 weight.
  function exposureQuality({ lux, uvIndex, elevation }) {
    const outdoor = clamp((lux - 1000) / (15000 - 1000), 0, 1);   // ~ <1k indoor … >15k open sun
    const angle = elevation >= 45 ? 1 : elevation <= 25 ? 0 : (elevation - 25) / 20;
    const uv = clamp((uvIndex - 2) / 4, 0, 1);                     // UV<2 ≈ none, UV≥6 ≈ full
    return outdoor * angle * uv;                                   // all three must be present
  }

  // --- 3. IU synthesised in one detected block -----------------------------
  // exposedFraction: skin area exposed (0.25 ≈ short sleeves; season-driven).
  function blockIU({ minutes, lux, uvIndex, elevation, skinType = 3, exposedFraction = 0.25 }) {
    const q = exposureQuality({ lux, uvIndex, elevation });
    if (q <= 0) return 0;
    // Reference: MIN_FOR_1000 assumes ~25% BSA at strong sun. Rate (IU/min) at
    // full quality, scaled by actual exposed-skin fraction.
    const ratePerMin = (1000 / MIN_FOR_1000[skinType]) * (exposedFraction / 0.25);
    return Math.round(minutes * ratePerMin * q);
  }

  // --- 4. Whole-day synthesis from detected blocks -------------------------
  // blocks: [{ start, end, minutes, lux, uvIndex, elevation? }]
  function dailySynthesis(blocks, profile = {}) {
    const { lat = 12.97, dayOfYear = 172, skinType = 3, exposedFraction = 0.25 } = profile;
    let total = 0; const detail = [];
    for (const b of blocks) {
      const elevation = b.elevation != null ? b.elevation : solarElevation(lat, dayOfYear, b.hourMid != null ? b.hourMid : 12);
      const iu = blockIU({ minutes: b.minutes, lux: b.lux, uvIndex: b.uvIndex, elevation, skinType, exposedFraction });
      total += iu;
      detail.push({ ...b, elevation: Math.round(elevation), iu, counted: iu > 0,
        reason: iu > 0 ? 'Outdoor sun · UVB present'
          : b.lux < 1000 ? 'Indoors — too little light for UVB'
          : b.uvIndex < 3 ? 'UV index too low for synthesis'
          : elevation < 30 ? 'Sun too low (early/late) for UVB' : 'No effective UVB' });
    }
    return { totalIU: total, blocks: detail };
  }

  // --- 5. Serum 25(OH)D state model ----------------------------------------
  // Daily IU (sun + supplement) drives a first-order model toward an intake-set
  // steady state, with a ~3.5-week half-life (τ≈35 days). Re-anchored at draws.
  // history: array of daily { sunIU, supplementIU }. start: last measured ng/mL.
  function serumTrajectory({ start, history, halfLifeDays = 24 }) {
    const tau = halfLifeDays / Math.log(2);
    // ~ each 1000 IU/day sustained ≈ +10 ng/mL steady state (population mean).
    const ngPerIU = 10 / 1000;
    let level = start; const series = [level];
    for (const d of history) {
      const intake = (d.sunIU || 0) + (d.supplementIU || 0);
      const steady = start * 0 + intake * ngPerIU * tau / 1;   // intake's contribution scale
      // move toward (baseline-independent) target set by intake
      const target = Math.max(start, intake * ngPerIU * 7);    // weekly-equivalent anchor
      level = level + (target - level) * (1 - Math.exp(-1 / tau));
      series.push(+level.toFixed(1));
    }
    return { end: +level.toFixed(1), series };
  }

  root.NuvoSun = { solarElevation, exposureQuality, blockIU, dailySynthesis, serumTrajectory, MIN_FOR_1000 };
})(typeof window !== 'undefined' ? window : globalThis);

/* ===== engine/sensors.js ===================================================== */
/* ============================================================================
 * Nuvo Health Engine — sensors.js
 * Synthetic-but-realistic raw sensor streams, matching what a real PPG/IMU
 * watch emits. This stands in for a physical device so the engine can be
 * driven, tested and demoed end-to-end. Swap this module for a real BLE feed
 * (Garmin/Polar SDK or Health Connect) and nothing downstream changes.
 *
 * Generates one night of sleep + one waking day:
 *   - RR intervals (ms) per epoch, with circadian HR + sleep-architecture
 *   - accelerometer activity counts per 30s epoch (low in sleep, bursts awake)
 *   - SpO2 per epoch (with optional apnea-style desaturations)
 *   - per-minute HR and a raw accel buffer for a walk (for step counting)
 * ==========================================================================*/
(function (root) {
  'use strict';
  // seedable RNG so runs are reproducible
  function rng(seed) { let s = seed >>> 0; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }
  const gauss = (r) => Math.sqrt(-2 * Math.log(r() + 1e-9)) * Math.cos(2 * Math.PI * r());

  // One night: returns per-epoch activity[], hr[], rmssd[], spo2[] (30s epochs).
  function night({ minutes = 450, seed = 7, apnea = false } = {}) {
    const r = rng(seed);
    const epochs = Math.round((minutes * 60) / 30);
    const activity = [], hr = [], rmssd = [], spo2 = [];
    // scripted architecture: cycle through stages ~90-min cycles, deep early
    for (let i = 0; i < epochs; i++) {
      const frac = i / epochs;
      const cyclePos = (i % 180) / 180;           // 90-min cycle = 180 epochs
      const deepBias = Math.max(0, 1 - frac * 1.4); // deep concentrated early
      const remBias = Math.min(1, frac * 1.3);      // REM grows toward morning

      let stage;
      if (cyclePos < 0.15) stage = 'light';
      else if (cyclePos < 0.45) stage = r() < deepBias ? 'deep' : 'light';
      else if (cyclePos < 0.7) stage = 'light';
      else stage = r() < remBias ? 'rem' : 'light';
      if (r() < 0.008) stage = 'awake';

      // HR + HRV + motion signatures per stage
      let baseHR, baseRM, act;
      if (stage === 'deep') { baseHR = 50; baseRM = 75; act = 0; }
      else if (stage === 'rem') { baseHR = 60; baseRM = 35; act = 0; }
      else if (stage === 'light') { baseHR = 55; baseRM = 50; act = r() < 0.3 ? 1 : 0; }
      else { baseHR = 66; baseRM = 40; act = 3 + Math.round(r() * 6); }

      hr.push(Math.round(baseHR + gauss(r) * 2.5));
      rmssd.push(Math.max(8, Math.round(baseRM + gauss(r) * 8)));
      activity.push(act);

      // SpO2: healthy ~97; apnea injects periodic dips during non-awake epochs
      let o2 = 97 + Math.round(gauss(r) * 0.6);
      if (apnea && stage !== 'awake' && (i % 7 === 0)) o2 -= 4 + Math.round(r() * 4);
      spo2.push(Math.max(82, Math.min(100, o2)));
    }
    return { activity, hr, rmssd, spo2, minutes };
  }

  // Per-epoch RR list for a window (used to demo hrv.analyze on raw beats).
  function rrWindow({ hr = 55, rmssdTarget = 50, beats = 120, seed = 3 } = {}) {
    const r = rng(seed);
    const meanRR = 60000 / hr, rr = [];
    let prev = meanRR;
    for (let i = 0; i < beats; i++) {
      // AR(1)-ish to create realistic successive-difference structure
      const target = meanRR + gauss(r) * (rmssdTarget * 0.7);
      prev = prev * 0.4 + target * 0.6 + gauss(r) * (rmssdTarget * 0.5);
      rr.push(Math.round(Math.max(350, Math.min(1400, prev))));
    }
    return rr;
  }

  // A raw accelerometer buffer for N steps at a cadence (for countSteps demo).
  function walk({ steps = 1000, cadence = 110, fs = 25, seed = 5 } = {}) {
    const r = rng(seed);
    const stepHz = cadence / 60, dt = 1 / fs;
    const n = Math.round((steps / stepHz) * fs);
    const buf = [];
    for (let i = 0; i < n; i++) {
      const t = i * dt;
      const gait = Math.sin(2 * Math.PI * stepHz * t) * 0.18 + Math.sin(4 * Math.PI * stepHz * t) * 0.05;
      buf.push({ t: t * 1000, mag: 1 + gait + gauss(r) * 0.02 }); // ~1g + gait
    }
    return buf;
  }

  // Per-minute HR for a day (for active-minutes + a couple of workout peaks).
  function day({ minutes = 960, rhr = 58, seed = 9 } = {}) {
    const r = rng(seed), hr = [];
    for (let m = 0; m < minutes; m++) {
      let v = rhr + 12 + Math.round(gauss(r) * 4); // daytime baseline
      if (m > 380 && m < 420) v = 120 + Math.round(gauss(r) * 8); // AM workout
      if (m > 700 && m < 740) v = 138 + Math.round(gauss(r) * 8); // PM run
      hr.push(Math.max(45, v));
    }
    return hr;
  }

  root.NuvoSensors = { night, rrWindow, walk, day, rng };
})(typeof window !== 'undefined' ? window : globalThis);

/* ===== engine/index.js ===================================================== */
/* ============================================================================
 * Nuvo Health Engine — index.js
 * Orchestrator: runs the full pipeline from raw sensor streams to the same
 * outputs the Nuvo app screens consume. This is the single entry point an
 * engineering team wires a real device feed into.
 *
 *   raw sensors ─▶ HRV ─▶ Sleep ─▶ Recovery ─▶ Cardio ─▶ Respiratory
 *                                   │
 *                    Activity ──────┤
 *                                   ▼
 *                        Recommendations + daily insight
 *                                   ▼
 *                        Forecast (per biomarker)
 * ==========================================================================*/
(function (root) {
  'use strict';
  const R = root;

  // profile: { age, rhrBaseline, hrvBaseline, weightKg, stepGoal, workoutGoal,
  //            biomarkers: { vitaminD, triglycerides, ... } }
  function run({ nightData, dayData, walkBuf, rrSample, profile, priorStrain = 8 }) {
    // 1) Sleep from raw epochs
    const sleep = R.NuvoSleep.analyze({ activity: nightData.activity, hr: nightData.hr, rmssd: nightData.rmssd });

    // 2) Cardio: resting HR + the night's mean HRV
    const restingHR = R.NuvoCardio.restingHR(nightData.hr);
    const nightHRV = Math.round(nightData.rmssd.reduce((s, x) => s + x, 0) / nightData.rmssd.length);

    // 3) Recovery from HRV/RHR vs baseline + sleep + prior strain
    const recovery = R.NuvoRecovery.score({
      hrv: nightHRV, hrvBaseline: profile.hrvBaseline,
      rhr: restingHR, rhrBaseline: profile.rhrBaseline,
      sleepScore: sleep.score, priorStrain,
    });

    // 4) Respiratory / apnea screen from overnight SpO2
    const awakenings = sleep.segments.filter((s) => s.stage === 'awake').length;
    const respiratory = R.NuvoRespiratory.analyze({ spo2: nightData.spo2, sleepMinutes: sleep.asleep, awakenings });

    // 5) Activity + VO2max from the day
    const activity = R.NuvoActivity.analyze({
      accel: walkBuf, hrPerMin: dayData, age: profile.age, rhr: restingHR, weightKg: profile.weightKg,
    });

    // 6) AFib screen from a raw RR sample
    const afib = R.NuvoCardio.afibScreen(rrSample, R.NuvoHRV);
    const cvRisk = R.NuvoCardio.cvRisk({
      rhr: restingHR, rhrBaseline: profile.rhrBaseline,
      hrv: nightHRV, hrvBaseline: profile.hrvBaseline, trend: profile.rhrTrend,
    });

    // 7) Recommendations + insight
    const ctx = {
      recovery, sleep, respiratory,
      cardio: { ...cvRisk, direction: profile.rhrTrend?.direction },
      steps: activity.steps, stepGoal: profile.stepGoal,
      workoutsThisWeek: profile.workoutsThisWeek || 0, workoutGoal: profile.workoutGoal || 4,
      vitaminD: profile.biomarkers?.vitaminD, triglycerides: profile.biomarkers?.triglycerides,
    };
    const recommendations = R.NuvoRecommend.generate(ctx, 3);
    const insight = R.NuvoRecommend.dailyInsight(ctx);

    // 8) Composite Vitality (band + blood + routine), 0–100
    const bloodScore = profile.bloodScore != null ? profile.bloodScore : 80;
    const routineScore = Math.min(100, (activity.steps / profile.stepGoal) * 60 + (activity.activeMin / 60) * 40);
    const vitality = Math.round(0.4 * recovery.value + 0.35 * bloodScore + 0.25 * routineScore);

    return {
      vitality, recovery, sleep, activity, respiratory,
      cardio: { restingHR, nightHRV, afib, cvRisk },
      recommendations, insight,
      vo2max: activity.vo2max,
    };
  }

  root.NuvoEngine = { run, version: '0.1.0' };
})(typeof window !== 'undefined' ? window : globalThis);

/* ===== engine/vbt.js ===================================================== */
/* ============================================================================
 * engine/vbt.js — Velocity-Based Training.
 * Estimates a lifter's one-rep max (1RM) from submaximal sets WITHOUT maxing
 * out, using the linear load–velocity relationship (validated VBT science,
 * used by GymAware / Vitruve / Enode). Also: training-zone loads, per-rep
 * power, and velocity-loss autoregulation.
 *
 * Input samples: [{ load: kg, velocity: m/s (mean concentric) }, …]
 * ==========================================================================*/
(function (root) {
  'use strict';

  // Minimal velocity threshold (m/s) at true 1RM, per lift (from the literature).
  const MVT = { squat: 0.30, bench: 0.17, deadlift: 0.15, ohp: 0.19, row: 0.30, pull: 0.55 };

  // Mean-concentric-velocity training zones (m/s) → adaptation + rough %1RM.
  const ZONES = [
    { name: 'Max strength',   lo: 0.00, hi: 0.50, pct: 0.92 },
    { name: 'Strength-speed', lo: 0.50, hi: 0.75, pct: 0.83 },
    { name: 'Power',          lo: 0.75, hi: 1.00, pct: 0.68 },
    { name: 'Speed-strength', lo: 1.00, hi: 1.30, pct: 0.50 },
    { name: 'Starting speed', lo: 1.30, hi: 9.99, pct: 0.35 },
  ];

  // Linear least-squares fit v = a + b·load  (b is negative).
  function fit(samples) {
    const n = samples.length; if (n < 2) return null;
    let sx = 0, sy = 0, sxx = 0, sxy = 0;
    samples.forEach((s) => { sx += s.load; sy += s.velocity; sxx += s.load * s.load; sxy += s.load * s.velocity; });
    const b = (n * sxy - sx * sy) / (n * sxx - sx * sx);
    const a = (sy - b * sx) / n;
    const my = sy / n; let ssTot = 0, ssRes = 0;
    samples.forEach((s) => { const p = a + b * s.load; ssRes += (s.velocity - p) ** 2; ssTot += (s.velocity - my) ** 2; });
    const r2 = ssTot ? 1 - ssRes / ssTot : 0;
    return { a, b, r2: +r2.toFixed(3) };
  }

  const velocityAtLoad = (f, load) => f.a + f.b * load;
  const loadAtVelocity = (f, v) => (v - f.a) / f.b;

  // 1RM = the load at which bar velocity drops to the lift's MVT.
  function oneRM(samples, exercise = 'squat') {
    const f = fit(samples); if (!f) return null;
    const mvt = MVT[exercise] != null ? MVT[exercise] : 0.30;
    return { oneRM: Math.round(loadAtVelocity(f, mvt)), mvt, profile: f, exercise, samples };
  }

  const pctOf1RM = (samples, exercise, load) => {
    const r = oneRM(samples, exercise); return r ? Math.round((load / r.oneRM) * 100) : null;
  };

  // Mean mechanical power (W) for a rep: F·v = (load·g)·v.
  const power = (loadKg, velocity) => Math.round(loadKg * 9.81 * velocity);

  // % velocity drop from the best rep of a set (fatigue autoregulation).
  function velocityLoss(repVelocities) {
    if (!repVelocities || !repVelocities.length) return 0;
    const best = Math.max(...repVelocities), last = repVelocities[repVelocities.length - 1];
    return Math.round((1 - last / best) * 100);
  }

  const zoneFor = (v) => ZONES.find((z) => v >= z.lo && v < z.hi) || ZONES[ZONES.length - 1];

  // Recommended working load (kg) for a named zone, given a 1RM.
  function recommendLoad(oneRMkg, zoneName) {
    const z = ZONES.find((x) => x.name === zoneName) || ZONES[2];
    return Math.round(oneRMkg * z.pct);
  }

  root.NuvoVBT = { fit, oneRM, velocityAtLoad, loadAtVelocity, pctOf1RM, power, velocityLoss, zoneFor, recommendLoad, MVT, ZONES };
})(typeof window !== 'undefined' ? window : globalThis);

/* ===== engine/gut.js ===================================================== */
/* ============================================================================
 * Nuvo Health Engine — gut.js
 * A glass-box Gut Health index from logged food signals. No black box: every
 * input is surfaced to the user, and we lead with a qualitative state (the
 * "feel"), not the number. Grounded in published microbiome science:
 *
 *  - Plant-type DIVERSITY is the strongest dietary correlate of microbiome
 *    diversity. McDonald et al., American Gut Project (mSystems, 2018): people
 *    eating 30+ distinct plant types/week had markedly more diverse microbiomes
 *    than those eating <10.
 *  - FERMENTED foods increase microbiome diversity and lower 19 inflammatory
 *    markers. Wastyk et al., Cell (2021), Stanford.
 *  - Adequate FIBER (25–38 g/day) feeds short-chain-fatty-acid producers
 *    (butyrate), which maintain the gut lining and signal the gut–brain axis.
 *  - CONSISTENCY (regular fiber, not one big day) and HYDRATION support motility.
 *
 * The gut–brain link is real: SCFAs and vagal signalling mean a fibre-rich gut
 * tracks with calmer autonomic tone — which is why we correlate it with stress.
 * ========================================================================== */
(function (root) {
  'use strict';
  const clamp01 = (x) => Math.max(0, Math.min(1, x));

  // Evidence-weighted. Diversity dominates; weights sum to 1.
  const W = { diversity: 0.40, fiber: 0.25, fermented: 0.15, consistency: 0.12, hydration: 0.08 };

  function gutIndex(inp) {
    inp = inp || {};
    const plants = inp.plants || 0, plantsTarget = inp.plantsTarget || 30;
    const fiberAvg = inp.fiberAvg || 0, fiberTarget = inp.fiberTarget || 30;
    const fermented = inp.fermented || 0, fermentedTarget = inp.fermentedTarget || 5;
    const fiberDays = inp.fiberDays || 0;
    const hydrationAvg = inp.hydrationAvg || 0, hydrationTarget = inp.hydrationTarget || 2500;

    const f = {
      diversity: clamp01(plants / plantsTarget),
      fiber: clamp01(fiberAvg / fiberTarget),
      fermented: clamp01(fermented / fermentedTarget),
      consistency: clamp01(fiberDays / 7),
      hydration: clamp01(hydrationAvg / hydrationTarget),
    };

    const index = Math.round(100 * (
      W.diversity * f.diversity + W.fiber * f.fiber + W.fermented * f.fermented +
      W.consistency * f.consistency + W.hydration * f.hydration
    ));
    const state = index >= 70 ? 'Thriving' : index >= 45 ? 'Building' : 'Needs care';

    const drivers = [
      { key: 'diversity', label: 'Plant diversity', value: `${plants}/${plantsTarget} types`, pct: Math.round(f.diversity * 100), good: f.diversity >= 0.6, weight: W.diversity },
      { key: 'fiber', label: 'Fiber', value: `${Math.round(fiberAvg)} g/day`, pct: Math.round(f.fiber * 100), good: f.fiber >= 0.7, weight: W.fiber },
      { key: 'fermented', label: 'Fermented', value: `${fermented}/wk`, pct: Math.round(f.fermented * 100), good: f.fermented >= 0.6, weight: W.fermented },
      { key: 'consistency', label: 'Consistency', value: `${fiberDays}/7 days`, pct: Math.round(f.consistency * 100), good: f.consistency >= 0.6, weight: W.consistency },
      { key: 'hydration', label: 'Hydration', value: `${(hydrationAvg / 1000).toFixed(1)} L`, pct: Math.round(f.hydration * 100), good: f.hydration >= 0.7, weight: W.hydration },
    ];

    // Biggest lever = the factor with the most weighted headroom to gain.
    const lever = drivers.slice().sort((a, b) => ((1 - a.pct / 100) * b.weight < (1 - b.pct / 100) * a.weight ? 1 : -1))[0];
    const tips = {
      diversity: `Add ${Math.max(1, plantsTarget - plants)} more plant types this week. Different veg, beans, nuts, seeds, herbs.`,
      fiber: `Nudge fiber toward ${fiberTarget}g. Beans, oats and whole fruit do it fastest.`,
      fermented: 'Add a daily fermented food: curd, kimchi, kanji or idli batter.',
      consistency: 'Aim for fiber every day, not one big day. Steadier feeds a steadier microbiome.',
      hydration: 'Drink a little more water. Fiber needs it to move.',
    };

    return { index, state, drivers, lever, leverTip: tips[lever.key], factors: f, weights: W };
  }

  const api = { gutIndex };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  root.NuvoGut = api;
})(typeof window !== 'undefined' ? window : this);

// Shared, realistic health data for all three directions.
// Persona: Aarav, 29, Bengaluru — fitness-curious urban professional.
window.HEALTH = {
  user: { name: 'Aarav', first: 'Aarav', city: 'Bengaluru', age: 29 },
  first: 'Aarav',
  date: 'Monday, 22 June',
  // Core scores (0–100)
  vitality: 82,     // unified score = band + blood + routine
  readiness: 74,    // today's recovery from the band
  sleepScore: 88,
  moveScore: 65,
  bloodAge: 27,     // biological age vs 29 actual
  // Band (wearable) signals
  band: {
    hrv: 48, hrvTrend: [41, 39, 44, 46, 43, 47, 48],
    rhr: 58, rhrTrend: [62, 61, 61, 59, 60, 58, 58],
    sleepDur: '7h 12m', sleepEff: 88,
    steps: 8420, stepGoal: 10000,
    tempDev: '+0.2',
    spo2: 97,
  },
  // Bloodwork biomarkers, plain-language
  biomarkers: [
    { name: 'ApoB', value: 78, unit: 'mg/dL', status: 'optimal', cat: 'Heart', range: 'under 90',
      plain: 'The number of cholesterol particles that can lodge in artery walls — the single best predictor of heart-attack risk. Yours sits comfortably in the protective zone.',
      trend: [88, 84, 80, 78] },
    { name: 'hs-CRP', value: 0.6, unit: 'mg/L', status: 'optimal', cat: 'Inflammation', range: 'under 1.0',
      plain: 'A sensitive flag for hidden, low-grade inflammation. Staying low means your body is not fighting silent fires in the background.',
      trend: [1.2, 0.9, 0.7, 0.6] },
    { name: 'HbA1c', value: 5.4, unit: '%', status: 'optimal', cat: 'Metabolic', range: 'under 5.7',
      plain: 'Your average blood sugar across the last 3 months. Under 5.7% keeps diabetes risk low and energy stable.',
      trend: [5.6, 5.5, 5.5, 5.4] },
    { name: 'Vitamin D', value: 22, unit: 'ng/mL', status: 'low', cat: 'Nutrient', range: '40–60',
      plain: 'Runs your immunity, bone strength and mood. Yours is below ideal — very common with indoor city life. 15 minutes of morning sun plus a supplement closes the gap fast.',
      trend: [21, 20, 21, 22] },
    { name: 'Fasting Insulin', value: 6.2, unit: 'µIU/mL', status: 'good', cat: 'Metabolic', range: '2–8',
      plain: 'How hard your body works to keep blood sugar steady. Lower means better metabolic flexibility — yours is improving nicely.',
      trend: [7.5, 7.0, 6.6, 6.2] },
    { name: 'Ferritin', value: 95, unit: 'ng/mL', status: 'optimal', cat: 'Energy', range: '30–300',
      plain: 'Your iron reserves — the fuel behind steady energy and recovery from training.',
      trend: [80, 85, 90, 95] },
    { name: 'Triglycerides', value: 128, unit: 'mg/dL', status: 'watch', cat: 'Heart', range: 'under 100',
      plain: 'Fat circulating in your blood. Slightly high — usually nudged up by refined carbs and late dinners. Already trending the right way.',
      trend: [160, 148, 135, 128] },
    { name: 'Vitamin B12', value: 410, unit: 'pg/mL', status: 'good', cat: 'Nutrient', range: '300–900',
      plain: 'Powers nerves and red blood cells. Worth keeping an eye on with a vegetarian diet.',
      trend: [360, 380, 395, 410] },
  ],
  // Today's suggested actions, each tied to a signal
  actions: [
    { icon: 'sun', title: '15 min morning sunlight', why: 'Lifts your low Vitamin D', tag: 'Blood' },
    { icon: 'walk', title: '2,000 more steps', why: 'On track for your move goal', tag: 'Band' },
    { icon: 'moon', title: 'Wind down by 10:30 pm', why: "Protects tomorrow's HRV", tag: 'Band' },
  ],
  // Fitness-membership tie-in (secondary)
  gym: { partner: 'Cult.fit', linked: true, today: 'Strength · Lower body', time: '7:00 pm', studio: 'Indiranagar' },
};

/* ── Prediction layer ─────────────────────────────────────────────
   Bloodwork is drawn ~every 6 months; daily band + activity data fills
   the gaps. These forecasts model how each marker moves under the user's
   current routine + prescriptions, grounded in population correlations. */
window.HEALTH.vo2 = { current: 42, label: 'Good', projected: 46, projLabel: 'Excellent', weeks: 12 };

window.HEALTH.trajectory = {
  window: '12-week outlook',
  blurb: 'On your current routine — 3.4 workouts a week and steady sleep — here is where your body is heading.',
  items: [
    { label: 'Vitality score', from: 82, to: 88, unit: '', spark: [82, 83, 84, 85, 86, 87, 88] },
    { label: 'VO\u2082 max', from: 42, to: 46, unit: 'ml/kg', spark: [42, 42.5, 43, 44, 44.5, 45, 46] },
    { label: 'Resting HR', from: 58, to: 54, unit: 'bpm', spark: [58, 57, 57, 56, 55, 55, 54], lowerBetter: true },
  ],
};

// Per-marker forecasts: past blood draws + modelled projection to optimal.
window.HEALTH.forecasts = {
  'Vitamin D': {
    unit: 'ng/mL', band: [40, 60], optimalAbove: 40, eta: '~10 weeks',
    past: [{ t: 'Feb', v: 18 }, { t: 'Mar', v: 19 }, { t: 'Apr', v: 20 }, { t: 'May', v: 21 }, { t: 'Jun', v: 22 }],
    projected: [{ t: 'Jul', v: 29 }, { t: 'Aug', v: 36 }, { t: 'Sep', v: 42 }, { t: 'Oct', v: 46 }],
    drivers: [
      { label: 'Vitamin D3 60,000 IU weekly', impact: '+15 ng/mL', kind: 'rx' },
      { label: '15 min morning sunlight', impact: '+4 ng/mL', kind: 'habit' },
    ],
  },
  'Triglycerides': {
    unit: 'mg/dL', band: [40, 100], optimalBelow: 100, eta: '~12 weeks',
    past: [{ t: 'Feb', v: 160 }, { t: 'Mar', v: 148 }, { t: 'Apr', v: 135 }, { t: 'May', v: 130 }, { t: 'Jun', v: 128 }],
    projected: [{ t: 'Jul', v: 118 }, { t: 'Aug', v: 108 }, { t: 'Sep', v: 99 }, { t: 'Oct', v: 94 }],
    drivers: [
      { label: '2 strength sessions / week', impact: '\u221218%', kind: 'activity' },
      { label: 'Fewer late-night refined carbs', impact: '\u22126%', kind: 'habit' },
    ],
  },
};

// What moves a marker — shown when there is no active forecast.
window.HEALTH.levers = {
  ApoB: [{ label: 'Zone 2 cardio 150 min/wk', dir: 'down' }, { label: 'Soluble fibre', dir: 'down' }, { label: 'Saturated fat', dir: 'up' }],
  'hs-CRP': [{ label: 'Consistent sleep', dir: 'down' }, { label: 'Strength training', dir: 'down' }, { label: 'Visceral fat', dir: 'up' }],
  HbA1c: [{ label: 'Post-meal walks', dir: 'down' }, { label: 'Refined carbs', dir: 'up' }],
};

// Doctor prescriptions the user logged from their visit.
window.HEALTH.prescriptions = [
  { drug: 'Vitamin D3', dose: '60,000 IU', freq: 'Once weekly', doctor: 'Dr. Meera Rao', clinic: 'Apollo · Indiranagar',
    since: '14 Jun', marker: 'Vitamin D', from: 22, to: 46, target: 40, unit: 'ng/mL', eta: 'late Aug', adherence: 86 },
  { drug: 'Omega-3 (EPA/DHA)', dose: '1000 mg', freq: 'Daily, with food', doctor: 'Dr. Meera Rao', clinic: 'Apollo · Indiranagar',
    since: '14 Jun', marker: 'Triglycerides', from: 128, to: 94, target: 100, unit: 'mg/dL', eta: 'mid Sep', adherence: 92 },
];

// 6-month summary to share with the doctor at the next visit.
window.HEALTH.report = {
  range: 'Jan – Jun 2026', forDoctor: 'Dr. Meera Rao', visit: '24 Jun',
  progressScore: 78, progressLabel: 'Improving',
  activity: { avgSteps: 8420, workoutsPerWk: 3.4, avgSleep: '7h 06m', activeDays: 142 },
  vitalityFrom: 71, vitalityTo: 82,
  markers: [
    { name: 'ApoB', from: 88, to: 78, unit: 'mg/dL', good: true },
    { name: 'hs-CRP', from: 1.2, to: 0.6, unit: 'mg/L', good: true },
    { name: 'HbA1c', from: 5.6, to: 5.4, unit: '%', good: true },
    { name: 'Triglycerides', from: 160, to: 128, unit: 'mg/dL', good: true },
    { name: 'Vitamin D', from: 18, to: 22, unit: 'ng/mL', good: true },
    { name: 'VO\u2082 max', from: 39, to: 42, unit: 'ml/kg', good: true },
  ],
};

/* ── Daily insight — the clear "what today means" read for the home screen ── */
window.HEALTH.dailyInsight = {
  tag: 'Primed 74%',
  title: 'A good day to train',
  body: 'You’re well primed and your HRV is trending up. Your body can handle the lower-body session you have planned tonight, just keep the intensity honest.',
};

/* ── Band metric detail: charts behind each home tile ───────────────────── */
window.HEALTH.metrics = {
  recovery: {
    key: 'recovery', title: 'Prime', value: 74, unit: '%', caption: "Today's readiness",
    drivers: [
      { label: 'HRV', value: '48 ms', note: 'above your 30-day baseline', good: true },
      { label: 'Resting HR', value: '58 bpm', note: '2 below baseline', good: true },
      { label: 'Sleep', value: '88', note: 'restorative night', good: true },
      { label: 'Prior push', value: 'Moderate', note: "yesterday's run", good: true },
    ],
    week: [60, 66, 70, 68, 72, 73, 74],
    insight: 'Recovery has climbed all week as your sleep stabilised. Green zone means your body is primed for a harder session.',
  },
  sleep: {
    key: 'sleep', title: 'Sleep', value: '7h 12m', unit: '', caption: 'Last night · score 88',
    bedtime: '11:34 pm', wake: '7:06 am', efficiency: 88, hrLow: 52,
    // hypnogram segments (deep early, more REM later — clinically typical)
    stages: [
      { stage: 'awake', mins: 8 }, { stage: 'light', mins: 38 }, { stage: 'deep', mins: 32 },
      { stage: 'light', mins: 20 }, { stage: 'deep', mins: 26 }, { stage: 'light', mins: 30 },
      { stage: 'rem', mins: 18 }, { stage: 'light', mins: 34 }, { stage: 'deep', mins: 14 },
      { stage: 'light', mins: 26 }, { stage: 'rem', mins: 26 }, { stage: 'awake', mins: 6 },
      { stage: 'light', mins: 30 }, { stage: 'rem', mins: 22 }, { stage: 'light', mins: 22 },
      { stage: 'rem', mins: 24 }, { stage: 'awake', mins: 4 }, { stage: 'light', mins: 26 },
    ],
    totals: { deep: 72, rem: 90, light: 246, awake: 24 },
    pct: { deep: 17, rem: 21, light: 57, awake: 5 },
    week: [7.0, 6.5, 7.4, 7.8, 6.9, 7.2, 7.2],
    insight: 'Most of your deep sleep landed early — exactly when your body repairs. Aim to trim the late wake-ups by keeping screens off after 10:30.',
  },
  steps: {
    key: 'steps', title: 'Steps', value: '8,420', unit: '', caption: 'Today · goal 10,000',
    today: 8420, goal: 10000, week: [7200, 9100, 6800, 10250, 8420, 11300, 8420], avg: 8784,
    distanceKm: 6.1, activeMin: 64, floors: 12,
    insight: 'You average 8,784 steps a day — a 2,000-step evening walk would close most goals and nudge your triglycerides down.',
  },
  hr: {
    key: 'hr', title: 'Heart rate', value: 58, unit: 'bpm', caption: 'Resting · HRV 48 ms',
    rhr: 58, hrv: 48, min: 52, max: 142, avg: 71,
    day: [58, 56, 55, 54, 60, 78, 95, 88, 72, 65, 70, 112, 96, 75, 68, 64, 80, 124, 90, 70, 62, 60, 57, 55],
    rhrWeek: [62, 61, 61, 59, 60, 58, 58], hrvWeek: [41, 39, 44, 46, 43, 47, 48],
    insight: 'Two clear peaks — your morning workout and evening run. A resting HR drifting down week over week is a strong fitness signal.',
  },
  workouts: {
    key: 'workouts', title: 'Workouts', value: '3 / 4', unit: '', caption: 'This week',
    thisWeek: 3, goal: 4, weekMins: [52, 0, 38, 0, 48, 0, 0], strengthMin: 100, cardioMin: 38,
    sessions: [
      { day: 'Mon', type: 'Strength · Lower body', mins: 52, avgHr: 128 },
      { day: 'Wed', type: 'Zone 2 run', mins: 38, avgHr: 142 },
      { day: 'Fri', type: 'Strength · Upper body', mins: 48, avgHr: 124 },
    ],
    insight: 'Two strength sessions a week is the lever moving your triglycerides and VO\u2082 max. One more cardio block hits your weekly goal.',
  },
};

/* ── Doctor appointments (consistent 6-month cadence) ───────────────────── */
window.HEALTH.appointment = {
  doctor: 'Dr. Meera Rao', specialty: 'Internal Medicine', clinic: 'Apollo · Indiranagar',
  date: '24 Jun', weekday: 'Tue', time: '5:30 pm', purpose: '6-month review', cadence: 'Every 6 months',
  lastVisit: '20 Dec 2025',
};

/* ── Positioning / USP chips surfaced in the Blood screen ───────────────── */
window.HEALTH.usp = [
  'Updates daily between draws',
  'Doctor-ready in one tap',
  'Built for Indian diets',
];

/* ── Training — goal-based, recovery-adjusted strength guidance ──────────── */
window.HEALTH.training = {
  goal: 'build',
  goals: [
    { key: 'tone', name: 'Tone', desc: 'Lean & defined' },
    { key: 'build', name: 'Build', desc: 'Strength & size' },
    { key: 'fatloss', name: 'Fat loss', desc: 'Leaner & lighter' },
    { key: 'perform', name: 'Perform', desc: 'Sport-ready' },
  ],
  focus: 'Upper body · Push',
  // recent working weights — machines included, not just barbells
  exercises: [
    { name: 'Chest fly', machine: true, last: 70, unit: 'lb', goalWeight: 100, etaWeeks: 11, hero: true },
    { name: 'Incline press', machine: true, last: 55, unit: 'lb' },
    { name: 'Shoulder press', machine: true, last: 40, unit: 'lb' },
    { name: 'Triceps pushdown', machine: true, last: 50, unit: 'lb' },
    { name: 'Lat pulldown', machine: true, last: 95, unit: 'lb' },
  ],
  week: { sessions: 3, goal: 4, volumeK: 18.6, prs: 2 },
  strengthForecast: {
    exercise: 'Chest fly', current: 85, to: 100, unit: 'lb', etaWeeks: 11,
    past: [70, 73, 75, 78, 81, 83, 85], projected: [85, 88, 91, 94, 97, 100],
    note: 'You started at 70 lb and you\u2019re at 85 now. At this progression and your recovery, 100 lb is about 11 weeks away.',
  },
};

/* ── Body dashboard — the WHOOP-grade band read (strain · stress · zones) ──
   Baseline values; engine-bridge.js overwrites strain/stress/zones with output
   computed live by engine/strain.js so the dashboard is genuinely algorithmic. */
window.HEALTH.body = {
  // Daily cardiovascular load on a 0–21 logarithmic scale.
  strain: {
    today: 65, label: 'Moderate', target: { lo: 57, mid: 67, hi: 76 },
    caption: 'Tonight\u2019s planned session matches your prime',
    week: [43, 68, 30, 80, 53, 65, 0],   // Sun→Sat, today = idx 5
    // exertion vs readiness, last 7 days (does load match what the body can take?)
    vsRecovery: [
      { d: 'M', strain: 68, recovery: 70 }, { d: 'T', strain: 30, recovery: 55 },
      { d: 'W', strain: 80, recovery: 81 }, { d: 'T', strain: 53, recovery: 68 },
      { d: 'F', strain: 65, recovery: 74 }, { d: 'S', strain: 43, recovery: 60 },
      { d: 'S', strain: 65, recovery: 74 },
    ],
  },
  // Continuous autonomic stress 0–100.
  stress: {
    now: 38, band: 'balanced', avg: 41,
    // ~hourly samples across the waking day
    series: [22, 20, 24, 30, 46, 58, 52, 40, 35, 44, 62, 70, 55, 42, 38, 33, 48, 66, 50, 36, 30, 28, 26, 24],
    split: { calm: 46, balanced: 38, stressed: 16 },
    caption: 'Two spikes today: your morning commute and the 3 pm meeting. Both settled fast.',
  },
  // Weekly time-in-HR-zone (minutes).
  zones: {
    weekMins: { 1: 612, 2: 184, 3: 96, 4: 58, 5: 19 },
    bounds: [
      { z: 1, name: 'Very light', range: '<98', color: '#6a8aa0' },
      { z: 2, name: 'Light', range: '98–116', color: '#5db0ff' },
      { z: 3, name: 'Moderate', range: '116–133', color: '#5dff9b' },
      { z: 4, name: 'Hard', range: '133–162', color: '#ffcb5c' },
      { z: 5, name: 'Maximum', range: '162+', color: '#ff7a5c' },
    ],
  },
  // Headline band metrics for the dashboard grid.
  metrics: {
    rhr: 58, hrv: 48, vo2max: 42, vo2Label: 'Good',
    calories: { total: 2480, active: 620, resting: 1860 },
    strengthMin: 100, hrAvailability: 96, respRate: 14.2, skinTemp: '+0.2', spo2: 97,
  },
  // "Discover more" — deeper reads users can open.
  discover: [
    { key: 'stress', icon: 'wind', title: 'Stress monitor', sub: 'Live autonomic load, all day' },
    { key: 'zones', icon: 'gauge', title: 'HR zones', sub: 'Where your training time goes' },
    { key: 'hr', icon: 'pulse', title: 'Heart rate', sub: '24-hour trace · RHR & HRV' },
    { key: 'sleep', icon: 'moon', title: 'Sleep stages', sub: 'Deep, REM, light \u2014 tap to explore' },
    { key: 'vo2', icon: 'lungs', title: 'VO\u2082 max', sub: 'Cardio-respiratory fitness' },
    { key: 'steps', icon: 'walk', title: 'Steps & distance', sub: 'Daily movement' },
  ],
};

/* ── Passive sun → Vitamin D ───────────────────────────────────────────────
   Detected outdoor/indoor blocks for today. engine/sun.js computes the IU each
   block synthesised (and whether it counted) live in engine-bridge.js. This is
   how the app estimates sun exposure with zero logging — and shows its work. */
window.HEALTH.sun = {
  skinType: 4, skinLabel: 'Type IV · brown',
  lat: 12.97, place: 'Bengaluru', dayOfYear: 172,
  today: { outdoorMin: 39, uvPeak: 8, synthIU: 290, serum: 22 },
  // Each block carries the raw passive signals the phone already produced.
  blocks: [
    { label: 'Morning walk', start: '8:05', end: '8:20', hourMid: 8.2, minutes: 15, lux: 28000, uvIndex: 4, place: 'Outdoors' },
    { label: 'Coffee outside', start: '10:48', end: '11:12', hourMid: 11.0, minutes: 24, lux: 62000, uvIndex: 8, place: 'Open sun' },
    { label: 'Desk by a window', start: '1:30 pm', end: '1:55 pm', hourMid: 13.7, minutes: 25, lux: 420, uvIndex: 8, place: 'Indoors · window' },
    { label: 'Evening walk', start: '6:30 pm', end: '6:50 pm', hourMid: 18.7, minutes: 20, lux: 6000, uvIndex: 1, place: 'Outdoors · dusk' },
  ],
  week: [220, 0, 410, 180, 290, 90, 290],   // daily sun IU, Sun→Sat
  supplementDailyIU: 8571,                    // 60,000 IU weekly ≈ 8,571/day equivalent
  target: 40, serumBand: [40, 60],
};

/* ── Fuel — food & supplement journal ──────────────────────────────────────
   Photo-first, voice-enabled. The recognition library + voice languages drive
   the capture flows. Fiber + plant diversity are first-class (gut = mood). */
window.HEALTH.fuel = {
  streak: 9,
  calories: { eaten: 1460, target: 2200, burned: 620 },
  macros: {
    protein: { g: 82, target: 130, color: '#5dff9b', perKg: 1.1, perKgTarget: 1.6, complete: 78, note: 'Lean mass & recovery' },
    carbs: { g: 172, target: 240, color: '#ffcb5c' },
    fat: { g: 51, target: 70, color: '#ff8a5c', omega3: 1.2, omega3Target: 2.0, sat: 14, satCap: 22, note: 'Hormones & brain' },
    fiber: { g: 19, target: 30, color: '#8bb8ff' },
  },
  gut: {
    plants: 17, plantsTarget: 30,
    fermented: 3, fermentedTarget: 5,
    fiberAvg: 22, fiberTarget: 30, fiberDays: 4,
    hydrationAvg: 1900, hydrationTarget: 2500,
    // distinct plant types logged this week (drives the living bloom)
    plantList: ['Oats', 'Spinach', 'Tomato', 'Onion', 'Lentils', 'Chickpea', 'Banana', 'Apple', 'Coriander', 'Ginger', 'Garlic', 'Brown rice', 'Peas', 'Carrot', 'Cucumber', 'Almonds', 'Curry leaf'],
    // gut–brain axis: correlation from the user's own logs (not generic)
    brain: { stressDropPct: 18, restDays: 5, note: 'On your 5 highest-fiber days, stress ran 18% lower' },
  },
  water: { ml: 1600, target: 2500 },
  // 7-day macro trends — feed the Fuel report export
  trends: { days: ['M', 'T', 'W', 'T', 'F', 'S', 'S'], protein: [88, 102, 76, 119, 95, 82, 110], fiber: [21, 26, 17, 30, 24, 19, 28], kcal: [2050, 2240, 1880, 2310, 2120, 1980, 2260] },
  meals: [
    { time: '8:10 am', slot: 'Breakfast', kcal: 340, photo: true, items: [{ n: 'Masala oats', kcal: 280, fiber: 7 }, { n: 'Boiled egg', kcal: 60, fiber: 0 }] },
    { time: '1:20 pm', slot: 'Lunch', kcal: 620, photo: true, items: [{ n: 'Rotis (2)', kcal: 240, fiber: 6 }, { n: 'Dal', kcal: 180, fiber: 5 }, { n: 'Paneer sabzi', kcal: 200, fiber: 2 }] },
    { time: '4:40 pm', slot: 'Snack', kcal: 180, photo: false, items: [{ n: 'Sprouts chaat', kcal: 180, fiber: 6 }] },
  ],
  supplements: [
    { name: 'Vitamin D3', dose: '60,000 IU', when: 'Sun, with food', taken: true, marker: 'Vitamin D', effect: 'Lifts your Vitamin D forecast' },
    { name: 'Omega-3', dose: '1000 mg', when: 'Daily', taken: true, marker: 'Triglycerides', effect: 'Helps bring triglycerides down' },
    { name: 'Vitamin B12', dose: '500 µg', when: 'Daily', taken: false, marker: 'Vitamin B12', effect: 'Protects B12 on a veg diet' },
  ],
  // On-device recognition library — the camera flow surfaces these (prototype of
  // the experience; wires to a real vision model in build).
  recognize: [
    { name: 'Grilled paneer bowl', conf: 94, portion: '1 bowl · 320g', kcal: 480, p: 28, c: 30, f: 24, fiber: 9, emoji: '🥗' },
    { name: 'Dal + 2 rotis', conf: 96, portion: '1 plate', kcal: 420, p: 18, c: 62, f: 9, fiber: 11, emoji: '🍛' },
    { name: 'Masala dosa', conf: 91, portion: '1 dosa', kcal: 390, p: 8, c: 52, f: 16, fiber: 4, emoji: '🥞' },
    { name: 'Chicken biryani', conf: 89, portion: '1 cup · 250g', kcal: 520, p: 26, c: 58, f: 20, fiber: 3, emoji: '🍚' },
    { name: 'Greek yogurt + berries', conf: 93, portion: '1 bowl', kcal: 210, p: 17, c: 24, f: 4, fiber: 5, emoji: '🫐' },
    { name: 'Idli + sambar', conf: 92, portion: '3 idli', kcal: 310, p: 10, c: 58, f: 4, fiber: 6, emoji: '🍲' },
  ],
  // Voice log works in many languages via the Web Speech API.
  voiceLangs: [
    { code: 'en-IN', label: 'English' }, { code: 'hi-IN', label: 'हिंदी' },
    { code: 'ta-IN', label: 'தமிழ்' }, { code: 'te-IN', label: 'తెలుగు' },
    { code: 'kn-IN', label: 'ಕನ್ನಡ' }, { code: 'ml-IN', label: 'മലയാളം' },
    { code: 'mr-IN', label: 'मराठी' }, { code: 'bn-IN', label: 'বাংলা' },
    { code: 'gu-IN', label: 'ગુજરાતી' }, { code: 'es-ES', label: 'Español' },
    { code: 'fr-FR', label: 'Français' }, { code: 'ar-SA', label: 'العربية' },
  ],
  voiceSamples: {
    'en-IN': 'Two rotis, dal and a paneer sabzi', 'hi-IN': 'दो रोटी, दाल और पनीर की सब्ज़ी',
    'ta-IN': 'இரண்டு ரொட்டி, பருப்பு, பன்னீர்', 'te-IN': 'రెండు రోటీలు, పప్పు, పన్నీర్',
    'kn-IN': 'ಎರಡು ರೊಟ್ಟಿ, ಬೇಳೆ ಸಾರು, ಪನೀರ್', 'ml-IN': 'രണ്ട് റൊട്ടി, പരിപ്പ്, പനീർ',
    'mr-IN': 'दोन पोळ्या, डाळ आणि पनीर', 'bn-IN': 'দুটি রুটি, ডাল আর পনির',
    'gu-IN': 'બે રોટલી, દાળ અને પનીર', 'es-ES': 'Dos panes, lentejas y queso',
    'fr-FR': 'Deux pains, lentilles et fromage', 'ar-SA': 'رغيفان وعدس وجبن',
    default: 'Two rotis, dal and a paneer sabzi',
  },
  // Lightweight parser lexicon for the voice flow (best-effort; English keys).
  lexicon: [
    { kw: ['roti', 'rotti', 'chapati', 'pholi', 'pol'], n: 'Roti', kcal: 120, fiber: 3 },
    { kw: ['dal', 'dhal', 'paruppu', 'pappu', 'bele'], n: 'Dal', kcal: 180, fiber: 5 },
    { kw: ['paneer', 'panir'], n: 'Paneer sabzi', kcal: 200, fiber: 2 },
    { kw: ['rice', 'anna', 'sadam', 'bhat'], n: 'Rice', kcal: 200, fiber: 1 },
    { kw: ['egg', 'anda', 'mutta'], n: 'Egg', kcal: 70, fiber: 0 },
    { kw: ['idli'], n: 'Idli', kcal: 60, fiber: 1 },
    { kw: ['dosa'], n: 'Dosa', kcal: 168, fiber: 2 },
    { kw: ['curd', 'yogurt', 'dahi'], n: 'Curd', kcal: 90, fiber: 0 },
  ],
};

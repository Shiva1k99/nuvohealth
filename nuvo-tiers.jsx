/* Nuvo — subscription tiers: model, live store, gating UX (Plans · Upgrade · LockChip).
   Loaded right after nuvo-ui.jsx so window.NV exists. Tier is live-switchable
   (pub/sub, no reload) so the whole app gates/ungates instantly. */
(function () {
  const NV = window.NV;
  const { C, disp, body, icons, Icon } = NV;
  const a = (hex, al) => { // hex (#rrggbb) → rgba
    const h = String(hex).replace('#', ''); if (h.length !== 6) return hex;
    const n = parseInt(h, 16); return `rgba(${n >> 16 & 255},${n >> 8 & 255},${n & 255},${al})`;
  };

  // ---- Tier model ----------------------------------------------------------
  const TIERS = {
    base:   { id: 'base',   name: 'Base',    price: 'Free',          per: '',        color: C.mute, blurb: 'Start your health story' },
    pro:    { id: 'pro',    name: 'Pro',     price: '₹6,000',        per: '/year',   color: C.neon, blurb: 'The full predictive engine' },
    promax: { id: 'promax', name: 'Pro Max', price: '₹11,000',       per: '/year',   color: C.amber, blurb: 'Every signal, zero limits' },
  };
  const ORDER = ['base', 'pro', 'promax'];

  // What each gated feature needs + how it's sold.
  const FEATURE_META = {
    bloodwork:   { name: 'Bloodwork & biomarkers', tier: 'pro',    perks: ['Upload labs, explained in plain language', 'Ideal-range marker dashboard', 'Doctor-ready summaries'] },
    forecasts:   { name: 'Biomarker forecasts',    tier: 'pro',    perks: ['See where each marker is heading', 'Daily activity → marker predictions', 'Confidence-banded trajectories'] },
    body:        { name: 'Body dashboard',         tier: 'pro',    perks: ['Strain, recovery & stress', 'HR zones & VO₂ max', '24/7 autonomic read'] },
    sleepStages: { name: 'Sleep stages',           tier: 'pro',    perks: ['Deep · REM · light hypnogram', 'Nightly sleep insights', 'Apnea (ODI) screening'] },
    photoLog:    { name: 'AI food logging',        tier: 'pro',    perks: ['Snap a meal to log it', 'Voice log in 12 languages', 'Fiber & gut scoring'] },
    training:    { name: 'Goal-based training',     tier: 'pro',    perks: ['Recovery-gated loads', 'Strength forecasts', 'Live guided sessions'] },
    reports:     { name: 'Doctor reports',         tier: 'pro',    perks: ['6-month shareable summary', 'Appointment tracking', 'Prescription adherence'] },
    vbt:         { name: 'Velocity-Based Training', tier: 'promax', perks: ['Predict your 1RM from bar speed', 'Velocity-loss autoregulation', 'Power & load–velocity profile'] },
    autoSport:   { name: 'Auto sport detection',    tier: 'promax', perks: ['Cricket, badminton, running + 50 more', 'Zero-tap workout starts', 'Sport-specific metrics'] },
    deskTrack:   { name: 'Desk sit/stand tracking', tier: 'promax', perks: ['All-day movement tracking', 'Stand & posture nudges', 'Sedentary-time alerts'] },
    concierge:   { name: 'Lab concierge',           tier: 'promax', perks: ['At-home phlebotomy booking', 'Priority lab integration', 'Early access to new features'] },
  };
  // Headline bullets per plan (for the Plans screen).
  const PLAN_FEATURES = {
    base:   ['Daily vitality score', 'Steps & active minutes', 'Sleep duration', 'Manual food log', 'One daily insight'],
    pro:    ['Everything in Base', 'Full sleep stages & recovery', 'Body — strain, stress, HR zones', 'Bloodwork + biomarker forecasts', 'AI photo & voice food log', 'Goal-based training + doctor reports', 'All four app themes'],
    promax: ['Everything in Pro', 'Velocity-Based Training', 'Auto sport detection (50+)', 'Desk sit/stand tracking', 'Multi-marker advanced forecasts', 'Lab concierge + early access'],
  };

  // ---- Live store (pub/sub) ------------------------------------------------
  let CURRENT = (function () { try { return localStorage.getItem('nuvo.tier') || 'pro'; } catch (e) { return 'pro'; } })();
  if (!TIERS[CURRENT]) CURRENT = 'pro';
  const subs = new Set();
  const setTier = (id) => { if (!TIERS[id]) return; CURRENT = id; try { localStorage.setItem('nuvo.tier', id); } catch (e) {} subs.forEach((fn) => fn(id)); };
  const rank = (id) => ORDER.indexOf(id);
  const hasFeature = (key, tier) => { const need = (FEATURE_META[key] || {}).tier || 'base'; return rank(tier || CURRENT) >= rank(need); };
  const useTier = () => {
    const [t, setT] = React.useState(CURRENT);
    React.useEffect(() => { const fn = (x) => setT(x); subs.add(fn); fn(CURRENT); return () => subs.delete(fn); }, []);
    return t;
  };

  // ---- LockChip — the tasteful "locked" affordance -------------------------
  function LockChip({ feature }) {
    const t = TIERS[(FEATURE_META[feature] || {}).tier] || TIERS.promax;
    return (
      <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5, fontSize: 11.5, fontWeight: 700, color: t.color, background: a(t.color, 0.14), padding: '4px 10px', borderRadius: 20, whiteSpace: 'nowrap' }}>
        <Icon d={icons.lock} size={12} color={t.color} /> {t.name}
      </span>
    );
  }

  // A row-level helper: wraps a gated entry point. If unlocked → render children.
  // If locked → render the locked row (lock chip) that opens the upgrade flow.
  function Gate({ feature, openUpgrade, children, locked }) {
    const tier = useTier();
    const ok = hasFeature(feature, tier);
    if (ok) return children;
    return locked ? locked(() => openUpgrade(feature)) : null;
  }

  // ---- Upgrade screen — focused "unlock this one feature" ------------------
  function Upgrade({ back, feature, openPlans }) {
    const meta = FEATURE_META[feature] || FEATURE_META.vbt;
    const t = TIERS[meta.tier];
    const tier = useTier();
    const notify = React.useContext(NV.NotifyCtx);
    const [done, setDone] = React.useState(false);
    const unlock = () => { setTier(meta.id || meta.tier); setDone(true); notify && notify(`You're on Nuvo ${t.name}`); setTimeout(back, 900); };
    return (
      <div style={{ padding: '0 18px 28px', minHeight: '100%', display: 'flex', flexDirection: 'column' }}>
        <button onClick={back} style={{ display: 'flex', alignItems: 'center', gap: 6, background: 'none', border: 'none', color: C.text, cursor: 'pointer', fontFamily: body, fontSize: 14, padding: '8px 0', marginTop: 6 }}>
          <Icon d="M6 6l12 12M18 6L6 18" size={20} /> Close
        </button>
        {/* hero */}
        <div style={{ position: 'relative', overflow: 'hidden', borderRadius: 26, background: `linear-gradient(150deg, ${a(t.color, 0.2)}, ${a(t.color, 0.04)})`, border: `1px solid ${C.line}`, padding: 24, marginTop: 4 }}>
          <div style={{ position: 'absolute', top: -50, right: -30, width: 170, height: 170, background: `radial-gradient(circle, ${a(t.color, 0.3)}, transparent 65%)` }} />
          <div style={{ position: 'relative' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <Icon d={icons.crown} size={16} color={t.color} />
              <span style={{ fontSize: 12, color: t.color, fontWeight: 700, letterSpacing: 0.5 }}>NUVO {t.name.toUpperCase()}</span>
            </div>
            <div style={{ fontFamily: disp, fontWeight: 800, fontSize: 26, letterSpacing: -0.6, marginTop: 12, lineHeight: 1.12 }}>Unlock {meta.name}</div>
            <div style={{ fontSize: 13.5, color: C.mute, marginTop: 6 }}>{t.blurb}.</div>
          </div>
        </div>
        {/* what you get */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10, marginTop: 18 }}>
          {meta.perks.map((p, i) => (
            <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 12, background: C.card, border: `1px solid ${C.line}`, borderRadius: 16, padding: '14px 16px' }}>
              <span style={{ width: 26, height: 26, borderRadius: 13, background: a(t.color, 0.16), display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                <Icon d="M4 12l5 5 11-12" size={14} color={t.color} sw={2.6} />
              </span>
              <span style={{ fontSize: 14.5 }}>{p}</span>
            </div>
          ))}
        </div>
        <div style={{ flex: 1, minHeight: 12 }} />
        {/* price + CTA */}
        <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'center', gap: 6, marginTop: 18 }}>
          <span style={{ fontFamily: disp, fontWeight: 800, fontSize: 24 }}>{t.price}</span>
          <span style={{ fontSize: 13, color: C.mute }}>{t.per} · cancel anytime</span>
        </div>
        <button onClick={unlock} disabled={done} style={{ width: '100%', marginTop: 12, background: done ? a(t.color, 0.2) : t.color, color: done ? t.color : C.ink, border: 'none', borderRadius: 16, padding: '16px 0', fontFamily: disp, fontWeight: 800, fontSize: 16, cursor: done ? 'default' : 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8 }}>
          {done ? <><Icon d="M4 12l5 5 11-12" size={18} color={t.color} sw={2.6} /> Unlocked</> : `Upgrade to ${t.name}`}
        </button>
        <button onClick={openPlans} style={{ width: '100%', marginTop: 10, background: 'none', color: C.mute, border: `1px solid ${C.line}`, borderRadius: 16, padding: '13px 0', fontFamily: body, fontSize: 14, cursor: 'pointer' }}>Compare all plans</button>
      </div>
    );
  }

  // ---- Plans screen — compare Base · Pro · Pro Max -------------------------
  function PlanCard({ id, highlight }) {
    const t = TIERS[id], cur = useTier();
    const notify = React.useContext(NV.NotifyCtx);
    const isCur = id === cur, isUp = rank(id) > rank(cur);
    const accent = t.color;
    return (
      <div style={{ position: 'relative', overflow: 'hidden', borderRadius: 24, background: isCur ? `linear-gradient(150deg, ${a(accent, 0.16)}, ${a(accent, 0.03)})` : C.card, border: `1.5px solid ${isCur ? accent : C.line}`, padding: 20 }}>
        {id === 'promax' && <div style={{ position: 'absolute', top: -40, right: -24, width: 130, height: 130, background: `radial-gradient(circle, ${a(accent, 0.22)}, transparent 65%)` }} />}
        <div style={{ position: 'relative' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            {id !== 'base' && <Icon d={icons.crown} size={15} color={accent} />}
            <span style={{ fontFamily: disp, fontWeight: 800, fontSize: 19, color: isCur ? accent : C.text }}>{t.name}</span>
            {isCur && <span style={{ marginLeft: 'auto', fontSize: 11, fontWeight: 700, color: accent, background: a(accent, 0.16), padding: '3px 10px', borderRadius: 20 }}>Current</span>}
          </div>
          <div style={{ display: 'flex', alignItems: 'baseline', gap: 5, marginTop: 8 }}>
            <span style={{ fontFamily: disp, fontWeight: 800, fontSize: 26 }}>{t.price}</span>
            <span style={{ fontSize: 13, color: C.mute }}>{t.per}</span>
          </div>
          <div style={{ fontSize: 12.5, color: C.mute, marginTop: 2 }}>{t.blurb}</div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 9, marginTop: 14 }}>
            {PLAN_FEATURES[id].map((f, i) => (
              <div key={i} style={{ display: 'flex', alignItems: 'flex-start', gap: 9 }}>
                <span style={{ width: 18, height: 18, borderRadius: 9, background: a(accent, 0.16), display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0, marginTop: 1 }}>
                  <Icon d="M4 12l5 5 11-12" size={11} color={accent} sw={2.6} />
                </span>
                <span style={{ fontSize: 13.5, color: C.text, lineHeight: 1.35 }}>{f}</span>
              </div>
            ))}
          </div>
          <button onClick={() => { if (!isCur) { setTier(id); notify && notify(`You're on Nuvo ${t.name}`); } }}
            disabled={isCur}
            style={{ width: '100%', marginTop: 16, background: isCur ? 'transparent' : accent, color: isCur ? C.mute : C.ink, border: isCur ? `1px solid ${C.line}` : 'none', borderRadius: 14, padding: '13px 0', fontFamily: disp, fontWeight: 700, fontSize: 14.5, cursor: isCur ? 'default' : 'pointer' }}>
            {isCur ? 'Your current plan' : isUp ? `Upgrade to ${t.name}` : `Switch to ${t.name}`}
          </button>
        </div>
      </div>
    );
  }
  function Plans({ back }) {
    return (
      <div style={{ padding: '0 18px 28px' }}>
        <button onClick={back} style={{ display: 'flex', alignItems: 'center', gap: 6, background: 'none', border: 'none', color: C.text, cursor: 'pointer', fontFamily: body, fontSize: 14, padding: '8px 0', marginTop: 6 }}>
          <Icon d={icons.back} size={20} /> Back
        </button>
        <div style={{ fontFamily: disp, fontWeight: 700, fontSize: 30, letterSpacing: -0.7, marginTop: 4 }}>Choose your plan</div>
        <div style={{ fontSize: 13, color: C.mute, marginTop: 3 }}>Free to start. Upgrade when you add your band or labs — switch any time.</div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12, marginTop: 18 }}>
          {ORDER.map((id) => <PlanCard key={id} id={id} />)}
        </div>
        <div style={{ fontSize: 12, color: C.mute, textAlign: 'center', marginTop: 18, lineHeight: 1.5 }}>
          Prices shown for India. US pricing: Pro $99 · Pro Max $179 / year.<br />Band sold separately. Subscriptions renew yearly.
        </div>
      </div>
    );
  }

  // ---- Inline tier switcher (segmented) — for Account ----------------------
  function TierSwitcher() {
    const cur = useTier();
    return (
      <div style={{ display: 'flex', gap: 6, background: NV.theme.mode === 'light' ? 'rgba(20,32,26,0.05)' : 'rgba(255,255,255,0.05)', borderRadius: 12, padding: 4 }}>
        {ORDER.map((id) => {
          const t = TIERS[id], on = id === cur;
          return (
            <button key={id} onClick={() => setTier(id)} aria-pressed={on} style={{ flex: 1, background: on ? t.color : 'transparent', color: on ? C.ink : C.text, border: 'none', borderRadius: 9, padding: '9px 0', fontFamily: disp, fontWeight: 700, fontSize: 12.5, cursor: 'pointer' }}>{t.name}</button>
          );
        })}
      </div>
    );
  }

  Object.assign(NV, { tiers: TIERS, tierOrder: ORDER, featureMeta: FEATURE_META, planFeatures: PLAN_FEATURES, useTier, setTier, hasFeature, currentTier: () => CURRENT, LockChip, Gate, TierSwitcher });
  Object.assign(window, { NuvoPlans: Plans, NuvoUpgrade: Upgrade });
})();

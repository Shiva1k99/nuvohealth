/* Nuvo — Train tab: goal-based, recovery-gated strength guidance + VBT entry. */
(function () {
  const H = window.HEALTH;
  const { C, disp, body, icons, Icon, tapProps } = window.NV;
  const T = H.training;

  // How each goal reshapes the prescription (reps, rest, weekly load step).
  const GOAL_CFG = {
    tone:    { reps: '3 × 15', rest: '45s rest',  inc: 0,   tag: 'Endurance',   note: 'Lighter loads, higher reps — sculpt lean, defined muscle without adding bulk.' },
    build:   { reps: '4 × 8',  rest: '90s rest',  inc: 2.5, tag: 'Hypertrophy', note: 'Progressive overload — small weekly jumps build real strength and size.' },
    fatloss: { reps: '3 × 15', rest: '30s rest',  inc: 0,   tag: 'Circuit',     note: 'Short rest, steady reps — keep the heart rate up to lean out.' },
    perform: { reps: '5 × 4',  rest: '2–3m rest', inc: 5,   tag: 'Power',       note: 'Heavier and explosive — train for athletic power and output.' },
  };

  function recoveryState(r) {
    if (r >= 70) return { label: 'Green light', tone: C.neon, msg: 'You’re well primed, so your body can take on a little more today.' };
    if (r >= 50) return { label: 'Steady', tone: C.amber, msg: 'Prime is moderate, so hold your loads and nail your form.' };
    return { label: 'Ease off', tone: C.coral, msg: 'Prime is low, so go lighter and focus on technique.' };
  }

  // Strength trajectory: real progress (solid) + projection to goal (dashed).
  function StrengthChart({ f }) {
    const past = f.past, proj = f.projected;
    const all = past.concat(proj.slice(1));
    const n = all.length;
    const W = 320, Hc = 128, padT = 14, padB = 14, padL = 6, padR = 34;
    const lo = Math.min(...all) * 0.95, hi = f.to * 1.05;
    const X = (i) => padL + (i / (n - 1)) * (W - padL - padR);
    const Y = (v) => padT + (1 - (v - lo) / (hi - lo)) * (Hc - padT - padB);
    const pastPts = past.map((v, i) => [X(i), Y(v)]);
    const projPts = proj.map((v, i) => [X(past.length - 1 + i), Y(v)]);
    const pl = pastPts.map((p, i) => (i ? 'L' : 'M') + p[0].toFixed(1) + ' ' + p[1].toFixed(1)).join(' ');
    const jl = 'M' + projPts.map((p) => p[0].toFixed(1) + ' ' + p[1].toFixed(1)).join(' L ');
    const goalY = Y(f.to);
    return (
      <svg viewBox={`0 0 ${W} ${Hc}`} width="100%" style={{ display: 'block' }}>
        <line x1={padL} y1={goalY} x2={W - padR} y2={goalY} stroke={C.neon} strokeDasharray="3 4" opacity="0.5" />
        <text x={W - padR + 4} y={goalY + 4} fontFamily="'JetBrains Mono',monospace" fontSize="10" fill={C.neon}>{f.to}</text>
        <path d={pl} fill="none" stroke={C.neon} strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
        <path d={jl} fill="none" stroke={C.neon} strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" strokeDasharray="2 5" opacity="0.85" />
        <circle cx={pastPts[past.length - 1][0]} cy={pastPts[past.length - 1][1]} r="4.5" fill={C.bg} stroke={C.neon} strokeWidth="2.5" />
        <circle cx={projPts[projPts.length - 1][0]} cy={projPts[projPts.length - 1][1]} r="5.5" fill={C.neon} />
        <text x={padL} y={Hc - 2} fontFamily={body} fontSize="9.5" fill={C.mute}>now {f.current}</text>
        <text x={W - padR} y={Hc - 2} textAnchor="end" fontFamily={body} fontSize="9.5" fill={C.mute}>~{f.etaWeeks} wks</text>
      </svg>
    );
  }

  function Train({ openVBT, openMetric, openActivity, openUpgrade }) {
    const tier = window.NV.useTier();
    const vbtLocked = !window.NV.hasFeature('vbt', tier);
    const [goals, setGoals] = React.useState(() => {
      try { const raw = JSON.parse(localStorage.getItem('nuvo.goals') || 'null'); return Array.isArray(raw) && raw.length ? raw : [T.goal || 'build']; } catch (e) { return [T.goal || 'build']; }
    });
    React.useEffect(() => { try { localStorage.setItem('nuvo.goals', JSON.stringify(goals)); } catch (e) {} }, [goals]);
    const primary = goals[0] || 'build';
    const cfg = GOAL_CFG[primary];
    const toggleGoal = (k) => setGoals((gs) => gs.includes(k) ? (gs.length > 1 ? gs.filter((x) => x !== k) : gs) : [...gs, k]);
    const rec = H.readiness;
    const rs = recoveryState(rec);
    const canPush = cfg.inc > 0 && rec >= 65;

    return (
      <div style={{ padding: '0 18px 24px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 16 }}>
          <div style={{ fontFamily: disp, fontWeight: 700, fontSize: 30, letterSpacing: -0.8 }}>Training</div>
          <span style={{ fontSize: 12, color: C.neon, fontWeight: 600, background: 'rgba(93,255,155,0.12)', padding: '5px 11px', borderRadius: 20 }}>{cfg.tag}</span>
        </div>
        <div style={{ fontSize: 13, color: C.mute, marginTop: 2 }}>{T.focus} · today</div>

        {/* goal selector — multi-select */}
        <div style={{ display: 'flex', alignItems: 'baseline', gap: 8, marginTop: 20, marginBottom: 10 }}>
          <div style={{ fontFamily: disp, fontWeight: 700, fontSize: 14 }}>Your goals</div>
          <div style={{ fontSize: 12, color: C.mute }}>pick all that apply · loads tune to {cfg.tag.toLowerCase()}</div>
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 9 }}>
          {T.goals.map((g) => {
            const on = goals.includes(g.key);
            return (
              <button key={g.key} onClick={() => toggleGoal(g.key)} aria-pressed={on} style={{ textAlign: 'left', background: on ? 'rgba(93,255,155,0.14)' : C.card, border: `1.5px solid ${on ? C.neon : C.line}`, borderRadius: 16, padding: '12px 14px', cursor: 'pointer', fontFamily: body }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
                  <div style={{ fontFamily: disp, fontWeight: 700, fontSize: 15, color: on ? C.neon : C.text }}>{g.name}</div>
                  {on && <span style={{ marginLeft: 'auto', width: 18, height: 18, borderRadius: 6, background: C.neon, display: 'flex', alignItems: 'center', justifyContent: 'center' }}><Icon d={'M5 12l4 4 10-10'} size={11} color={C.ink} /></span>}
                </div>
                <div style={{ fontSize: 12, color: C.mute, marginTop: 1 }}>{g.desc}</div>
              </button>
            );
          })}
        </div>
        <div style={{ fontSize: 13, color: C.mute, marginTop: 10, lineHeight: 1.5 }}>{cfg.note}</div>

        {/* recovery-gated session hero */}
        <div style={{ position: 'relative', overflow: 'hidden', borderRadius: 24, background: `linear-gradient(150deg, ${rs.tone}26, rgba(93,255,155,0.03))`, border: `1px solid ${C.line}`, padding: 20, marginTop: 18 }}>
          <div style={{ position: 'absolute', top: -50, right: -30, width: 160, height: 160, background: `radial-gradient(circle, ${rs.tone}44, transparent 65%)` }} />
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <div style={{ width: 48, height: 48, borderRadius: 24, border: `3px solid ${rs.tone}`, display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: disp, fontWeight: 800, fontSize: 16, color: rs.tone, flexShrink: 0 }}>{rec}</div>
            <div style={{ flex: 1 }}>
              <div style={{ fontFamily: disp, fontWeight: 700, fontSize: 16 }}>{rs.label} to train</div>
              <div style={{ fontSize: 12.5, color: C.mute }}>Prime {rec}% · {T.focus}</div>
            </div>
          </div>
          <div style={{ fontSize: 13.5, color: C.text, marginTop: 12, lineHeight: 1.5 }}>{rs.msg}{canPush ? ` You can add ${cfg.inc} ${T.exercises[0].unit} on your main lifts today.` : ' Match last session and keep every rep clean.'}</div>
        </div>

        {/* start a live session */}
        <button onClick={() => openActivity && openActivity({ goals })} style={{ width: '100%', marginTop: 14, background: C.neon, color: C.ink, border: 'none', borderRadius: 18, padding: '16px', fontFamily: disp, fontWeight: 800, fontSize: 16, cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8 }}>
          <Icon d={icons.pulse} size={18} color={C.ink} /> Start activity
        </button>

        {/* recommended loads */}
        <div style={{ fontFamily: disp, fontWeight: 700, fontSize: 18, marginTop: 26, marginBottom: 4 }}>Today's loads</div>
        <div style={{ fontSize: 13, color: C.mute, marginBottom: 12 }}>{cfg.reps} · {cfg.rest} · tuned to your goal + prime</div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          {T.exercises.map((ex) => {
            const today = ex.last + (canPush ? cfg.inc : 0);
            const up = today > ex.last;
            return (
              <div key={ex.name} style={{ background: C.card, border: `1px solid ${C.line}`, borderRadius: 18, padding: '14px 16px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontFamily: disp, fontWeight: 600, fontSize: 15 }}>{ex.name}{ex.machine && <span style={{ fontSize: 11, color: C.mute, fontWeight: 400 }}> · machine</span>}</div>
                    <div style={{ fontSize: 12.5, color: C.mute, marginTop: 1 }}>{cfg.reps}</div>
                  </div>
                  <div style={{ textAlign: 'right' }}>
                    <div style={{ display: 'flex', alignItems: 'baseline', gap: 5, justifyContent: 'flex-end' }}>
                      <span style={{ fontFamily: disp, fontWeight: 800, fontSize: 22, color: up ? C.neon : C.text }}>{today}</span>
                      <span style={{ fontSize: 12, color: C.mute }}>{ex.unit}</span>
                    </div>
                    <div style={{ fontSize: 11.5, color: C.mute }}>{up ? `↑ from ${ex.last}` : `last ${ex.last}`}</div>
                  </div>
                </div>
                {ex.hero && (
                  <div style={{ marginTop: 10, paddingTop: 10, borderTop: `1px solid ${C.line}`, display: 'flex', alignItems: 'center', gap: 7, fontSize: 12.5 }}>
                    <Icon d={icons.zap} size={13} color={C.neon} />
                    <span style={{ color: C.mute }}>Goal <b style={{ color: C.text, fontWeight: 600 }}>{ex.goalWeight} {ex.unit}</b> · on track in ~{ex.etaWeeks} weeks</span>
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {/* strength forecast — the prediction USP, in the gym */}
        <div style={{ marginTop: 24, background: C.card, border: `1px solid ${C.line}`, borderRadius: 24, padding: 20 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <Icon d={icons.zap} size={16} color={C.neon} />
            <span style={{ fontFamily: disp, fontWeight: 700, fontSize: 16 }}>{T.strengthForecast.exercise} — where you're heading</span>
          </div>
          <div style={{ display: 'flex', alignItems: 'baseline', gap: 10, marginTop: 12 }}>
            <span style={{ fontFamily: disp, fontWeight: 800, fontSize: 34, color: C.text }}>{T.strengthForecast.current}</span>
            <Icon d={icons.chev} size={16} color={C.neon} />
            <span style={{ fontFamily: disp, fontWeight: 800, fontSize: 34, color: C.neon }}>{T.strengthForecast.to}</span>
            <span style={{ fontSize: 13, color: C.mute }}>{T.strengthForecast.unit} · ~{T.strengthForecast.etaWeeks} wks</span>
          </div>
          <div style={{ marginTop: 10 }}>
            <StrengthChart f={T.strengthForecast} />
          </div>
          <div style={{ fontSize: 12.5, color: C.mute, marginTop: 8, lineHeight: 1.5 }}>{T.strengthForecast.note}</div>
        </div>

        {/* VBT beta entry */}
        <div {...tapProps(() => openVBT && openVBT(), 'Velocity-Based Training, beta')} style={{ position: 'relative', overflow: 'hidden', borderRadius: 20, background: 'linear-gradient(150deg, rgba(139,184,255,0.14), rgba(93,255,155,0.04))', border: `1px solid ${C.line}`, padding: 18, marginTop: 12, cursor: 'pointer' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 13 }}>
            <div style={{ width: 40, height: 40, borderRadius: 12, background: 'rgba(139,184,255,0.18)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
              <Icon d={icons.pulse} size={20} color="#8bb8ff" />
            </div>
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <span style={{ fontFamily: disp, fontWeight: 700, fontSize: 15 }}>Velocity-Based Training</span>
                <span style={{ fontSize: 10, fontWeight: 700, color: '#8bb8ff', background: 'rgba(139,184,255,0.16)', padding: '2px 8px', borderRadius: 20, letterSpacing: 0.5 }}>BETA</span>
              </div>
              <div style={{ fontSize: 12.5, color: C.mute, marginTop: 2 }}>Predict your 1RM from bar speed</div>
            </div>
            {vbtLocked ? <window.NV.LockChip feature="vbt" /> : <Icon d={icons.chev} size={16} color={C.mute} />}
          </div>
        </div>

        {/* weekly summary */}
        <div {...tapProps(() => openMetric && openMetric('workouts'), 'This week summary')} style={{ marginTop: 12, background: C.card, border: `1px solid ${C.line}`, borderRadius: 20, padding: '16px 18px', cursor: 'pointer' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <span style={{ fontFamily: disp, fontWeight: 700, fontSize: 15 }}>This week</span>
            <span style={{ marginLeft: 'auto' }}><Icon d={icons.chev} size={16} color={C.mute} /></span>
          </div>
          <div style={{ display: 'flex', gap: 10, marginTop: 12 }}>
            {[[`${T.week.sessions}/${T.week.goal}`, 'sessions'], [`${T.week.volumeK}k`, T.exercises[0].unit + ' volume'], [`${T.week.prs}`, 'PRs']].map(([v, l]) => (
              <div key={l} style={{ flex: 1, background: 'rgba(255,255,255,0.04)', borderRadius: 14, padding: '12px 14px' }}>
                <div style={{ fontFamily: disp, fontWeight: 800, fontSize: 20 }}>{v}</div>
                <div style={{ fontSize: 11.5, color: C.mute, marginTop: 1 }}>{l}</div>
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  window.NuvoTrain = Train;
})();

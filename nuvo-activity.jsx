/* Nuvo — live activity flow: setup → live feed → log → shareable. */
(function () {
  const H = window.HEALTH;
  const { C, disp, body, icons, Icon } = window.NV;

  const FOCUS = [
    { key: 'push', name: 'Push day', sub: 'Chest · Shoulders · Triceps', machines: ['Chest fly', 'Incline press', 'Shoulder press', 'Triceps pushdown', 'Cable crossover'] },
    { key: 'pull', name: 'Pull day', sub: 'Back · Biceps', machines: ['Lat pulldown', 'Seated row', 'Face pull', 'Biceps curl', 'Rear delt fly'] },
    { key: 'legs', name: 'Leg day', sub: 'Quads · Hams · Glutes', machines: ['Leg press', 'Hack squat', 'Leg extension', 'Leg curl', 'Calf raise'] },
    { key: 'full', name: 'Full body', sub: 'Compound lifts', machines: ['Bench press', 'Squat', 'Deadlift', 'Overhead press', 'Pull-up'] },
    { key: 'cardio', name: 'Cardio', sub: 'Zone 2 · Conditioning', machines: ['Treadmill', 'Rower', 'Assault bike', 'Elliptical'] },
  ];
  const GOAL_NAME = { tone: 'Tone', build: 'Build', fatloss: 'Fat loss', perform: 'Perform' };
  const ZONES = [[0, 'Rest', '#8aa899'], [100, 'Easy', '#57e0a8'], [120, 'Aerobic', '#5dff9b'], [145, 'Threshold', '#ffcb5c'], [165, 'Max', '#ff7a5c']];
  const zoneOf = (hr) => { let z = ZONES[0]; for (const x of ZONES) if (hr >= x[0]) z = x; return z; };
  const mmss = (s) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
  const CHECK = 'M5 12l4 4 10-10';
  const backBtn = { display: 'flex', alignItems: 'center', gap: 6, background: 'none', border: 'none', color: C.text, cursor: 'pointer', fontFamily: body, fontSize: 14, padding: '6px 0' };

  function Activity({ back, cfg }) {
    const goals = (cfg && cfg.goals) || ['build'];
    const [phase, setPhase] = React.useState('setup');
    const [focus, setFocus] = React.useState('push');
    const [target, setTarget] = React.useState(goals[0]);
    const F = FOCUS.find((f) => f.key === focus);

    const [t, setT] = React.useState(0);
    const [hr, setHr] = React.useState(96);
    const [cal, setCal] = React.useState(0);
    const [strain, setStrain] = React.useState(0);
    const [zoneSecs, setZoneSecs] = React.useState({});
    const [hist, setHist] = React.useState([]);
    const hrRef = React.useRef(96);
    React.useEffect(() => {
      if (phase !== 'live') return;
      const id = setInterval(() => {
        const base = focus === 'cardio' ? 150 : 132;
        const tgt = base + 22 * Math.sin(Date.now() / 9000) + (Math.random() * 14 - 7);
        const next = Math.max(92, Math.min(184, Math.round(hrRef.current + (tgt - hrRef.current) * 0.25)));
        hrRef.current = next;
        setHr(next);
        setHist((h) => [...h.slice(-79), next]);
        setCal((c) => c + next / 850);
        setStrain((s) => Math.min(100, s + next / 1150));
        setZoneSecs((zs) => { const k = zoneOf(next)[1]; return { ...zs, [k]: (zs[k] || 0) + 1 }; });
        setT((x) => x + 1);
      }, 1000);
      return () => clearInterval(id);
    }, [phase, focus]);

    const [used, setUsed] = React.useState({});
    const [loads, setLoads] = React.useState({});

    /* ── setup ── */
    if (phase === 'setup') {
      return (
        <div style={{ padding: '4px 18px 28px' }}>
          <button onClick={back} style={backBtn}><Icon d={icons.back} size={20} /> Cancel</button>
          <div style={{ fontFamily: disp, fontWeight: 800, fontSize: 28, letterSpacing: -0.8, marginTop: 8 }}>Start a session</div>
          <div style={{ fontSize: 13.5, color: C.mute, marginTop: 4 }}>What are you training today?</div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10, marginTop: 18 }}>
            {FOCUS.map((f) => {
              const on = f.key === focus;
              return (
                <button key={f.key} onClick={() => setFocus(f.key)} style={{ textAlign: 'left', background: on ? 'rgba(93,255,155,0.14)' : C.card, border: `1.5px solid ${on ? C.neon : C.line}`, borderRadius: 18, padding: '15px 17px', cursor: 'pointer', fontFamily: body, display: 'flex', alignItems: 'center', gap: 12 }}>
                  <div style={{ flex: 1 }}>
                    <div style={{ fontFamily: disp, fontWeight: 700, fontSize: 16, color: on ? C.neon : C.text }}>{f.name}</div>
                    <div style={{ fontSize: 12.5, color: C.mute, marginTop: 1 }}>{f.sub}</div>
                  </div>
                  {on && <Icon d={CHECK} size={18} color={C.neon} />}
                </button>
              );
            })}
          </div>
          <div style={{ fontFamily: disp, fontWeight: 700, fontSize: 14, marginTop: 22, marginBottom: 10 }}>Targeting goal</div>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            {goals.map((g) => {
              const on = g === target;
              return <button key={g} onClick={() => setTarget(g)} style={{ background: on ? C.neon : C.card, color: on ? C.ink : C.text, border: `1px solid ${on ? C.neon : C.line}`, borderRadius: 20, padding: '9px 16px', fontSize: 13, fontWeight: 600, cursor: 'pointer', fontFamily: body }}>{GOAL_NAME[g]}</button>;
            })}
          </div>
          <button onClick={() => setPhase('live')} style={{ width: '100%', marginTop: 26, background: C.neon, color: C.ink, border: 'none', borderRadius: 18, padding: '17px', fontFamily: disp, fontWeight: 800, fontSize: 17, cursor: 'pointer' }}>Start →</button>
        </div>
      );
    }

    /* ── live ── */
    if (phase === 'live') {
      const z = zoneOf(hr);
      const W = 330, Hh = 44, mn = 90, mx = 186;
      const pts = hist.length > 1 ? hist.map((v, i) => `${(i / (hist.length - 1) * W).toFixed(1)} ${(Hh - (v - mn) / (mx - mn) * Hh).toFixed(1)}`).join(' L ') : '';
      const peak = hist.length ? Math.max(...hist) : hr;
      const avg = hist.length ? Math.round(hist.reduce((a, b) => a + b, 0) / hist.length) : hr;
      return (
        <div style={{ padding: '4px 16px 22px', minHeight: '100%', display: 'flex', flexDirection: 'column' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <span style={{ width: 8, height: 8, borderRadius: 4, background: C.coral, animation: 'nvbreath 1.4s ease-in-out infinite' }} />
            <span style={{ fontFamily: disp, fontWeight: 700, fontSize: 15 }}>{F.name}</span>
            <span style={{ fontSize: 12.5, color: C.mute }}>· {GOAL_NAME[target]}</span>
            <span style={{ marginLeft: 'auto', fontFamily: disp, fontWeight: 800, fontSize: 19 }}>{mmss(t)}</span>
          </div>

          {/* HR hero with live pulse + trend */}
          <div style={{ position: 'relative', overflow: 'hidden', borderRadius: 28, background: `linear-gradient(160deg, ${z[2]}24, rgba(6,19,13,0.25))`, border: `1px solid ${C.line}`, padding: '24px 20px 14px', marginTop: 14 }}>
            <div style={{ position: 'absolute', inset: 0, background: `radial-gradient(circle at 50% 32%, ${z[2]}22, transparent 62%)` }} />
            <div style={{ position: 'relative', textAlign: 'center' }}>
              <div style={{ position: 'relative', display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }}>
                <span aria-hidden="true" style={{ position: 'absolute', width: 124, height: 124, borderRadius: 62, border: `2px solid ${z[2]}`, opacity: 0.3, animation: 'nvbreath ' + (60 / Math.max(70, hr)).toFixed(2) + 's ease-in-out infinite' }} />
                <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'center', gap: 7 }}>
                  <span style={{ fontFamily: disp, fontWeight: 800, fontSize: 80, lineHeight: 0.9, letterSpacing: -3, color: z[2] }}>{hr}</span>
                  <span style={{ fontSize: 15, color: C.mute }}>bpm</span>
                </div>
              </div>
              <div style={{ fontSize: 13, fontWeight: 700, color: z[2], marginTop: 8, letterSpacing: 0.5 }}>{z[1].toUpperCase()} ZONE</div>
            </div>
            <svg viewBox={`0 0 ${W} ${Hh}`} width="100%" style={{ display: 'block', position: 'relative', marginTop: 10 }} preserveAspectRatio="none">
              {pts && <path d={`M ${pts}`} fill="none" stroke={z[2]} strokeOpacity="0.7" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />}
            </svg>
          </div>

          {/* zone ladder */}
          <div style={{ display: 'flex', gap: 4, marginTop: 14 }}>
            {ZONES.map((zz, i) => {
              const on = zz[1] === z[1];
              return (
                <div key={i} style={{ flex: 1, textAlign: 'center' }}>
                  <div style={{ height: 6, borderRadius: 3, background: on ? zz[2] : C.line, boxShadow: on ? `0 0 8px ${zz[2]}` : 'none', transition: 'background .3s' }} />
                  <div style={{ fontSize: 9.5, color: on ? zz[2] : C.mute, marginTop: 4, fontWeight: on ? 700 : 400 }}>{zz[1]}</div>
                </div>
              );
            })}
          </div>

          {/* stat row */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 9, marginTop: 12 }}>
            {[[Math.round(cal), 'cal'], [avg, 'avg bpm'], [peak, 'peak bpm']].map(([v, l]) => (
              <div key={l} style={{ background: C.card, border: `1px solid ${C.line}`, borderRadius: 16, padding: '13px 6px', textAlign: 'center' }}>
                <div style={{ fontFamily: disp, fontWeight: 800, fontSize: 21 }}>{v}</div>
                <div style={{ fontSize: 10.5, color: C.mute, marginTop: 2 }}>{l}</div>
              </div>
            ))}
          </div>

          {/* push accumulation */}
          <div style={{ background: C.card, border: `1px solid ${C.line}`, borderRadius: 16, padding: '12px 14px', marginTop: 9 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11.5, color: C.mute, marginBottom: 7 }}><span>Push</span><span style={{ fontFamily: disp, fontWeight: 700, color: '#5db0ff' }}>{Math.round(strain)} / 100</span></div>
            <div style={{ height: 7, background: C.track, borderRadius: 4, overflow: 'hidden' }}><div style={{ width: strain + '%', height: '100%', background: '#5db0ff', borderRadius: 4, transition: 'width .5s' }} /></div>
          </div>

          {/* keeps tracking off-screen */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 9, marginTop: 11, padding: '10px 13px', borderRadius: 14, background: 'rgba(255,255,255,0.04)', border: `1px solid ${C.line}` }}>
            <span style={{ width: 26, height: 13, borderRadius: 7, background: '#000', border: `1px solid ${C.line}`, flexShrink: 0, display: 'flex', alignItems: 'center', paddingLeft: 3 }}><span style={{ width: 6, height: 6, borderRadius: 3, background: C.coral }} /></span>
            <span style={{ fontSize: 11.5, color: C.mute, lineHeight: 1.4 }}>Live on your Lock Screen &amp; Dynamic Island</span>
          </div>

          <div style={{ flex: 1, minHeight: 12 }} />
          <button onClick={() => { const u = {}; F.machines.forEach((mn2) => (u[mn2] = focus !== 'cardio')); setUsed(u); setPhase('log'); }} style={{ width: '100%', marginTop: 12, background: C.coral, color: '#1a0f08', border: 'none', borderRadius: 18, padding: '16px', fontFamily: disp, fontWeight: 800, fontSize: 16, cursor: 'pointer' }}>Finish session</button>
        </div>
      );
    }

    /* ── log ── */
    if (phase === 'log') {
      const cardio = focus === 'cardio';
      return (
        <div style={{ padding: '6px 18px 28px' }}>
          <div style={{ fontFamily: disp, fontWeight: 800, fontSize: 26, letterSpacing: -0.6, marginTop: 8 }}>Log your session</div>
          <div style={{ fontSize: 13, color: C.mute, marginTop: 3 }}>{F.name} · {mmss(t)} · {Math.round(cal)} cal</div>
          {!cardio && (
            <>
              <div style={{ fontFamily: disp, fontWeight: 700, fontSize: 14, marginTop: 22, marginBottom: 4 }}>Which machines did you use?</div>
              <div style={{ fontSize: 12, color: C.mute, marginBottom: 12 }}>Tap to include, then drag to set the load you worked at.</div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                {F.machines.map((mn) => {
                  const on = used[mn];
                  const load = loads[mn] != null ? loads[mn] : 40;
                  return (
                    <div key={mn} style={{ background: C.card, border: `1px solid ${on ? 'rgba(93,255,155,0.4)' : C.line}`, borderRadius: 16, padding: '13px 15px' }}>
                      <div onClick={() => setUsed((u) => ({ ...u, [mn]: !u[mn] }))} style={{ display: 'flex', alignItems: 'center', gap: 11, cursor: 'pointer' }}>
                        <div style={{ width: 22, height: 22, borderRadius: 7, border: `2px solid ${on ? C.neon : C.line}`, background: on ? C.neon : 'transparent', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                          {on && <Icon d={CHECK} size={13} color={C.ink} />}
                        </div>
                        <span style={{ flex: 1, fontFamily: disp, fontWeight: 600, fontSize: 15, color: on ? C.text : C.mute }}>{mn}</span>
                      </div>
                      {on && (
                        <div style={{ marginTop: 12, paddingTop: 12, borderTop: `1px solid ${C.line}` }}>
                          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12.5, color: C.mute, marginBottom: 8 }}>
                            <span>Load worked</span><span style={{ fontFamily: disp, fontWeight: 700, color: C.neon, fontSize: 15 }}>{load} lb</span>
                          </div>
                          <input type="range" min="0" max="200" step="2.5" value={load} onChange={(e) => setLoads((l) => ({ ...l, [mn]: +e.target.value }))} style={{ width: '100%' }} />
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </>
          )}
          {cardio && (
            <div style={{ background: C.card, border: `1px solid ${C.line}`, borderRadius: 16, padding: 16, marginTop: 18, fontSize: 13.5, color: C.mute, lineHeight: 1.5 }}>Nice work — {mmss(t)} of {F.sub.toLowerCase()} logged, average zone {zoneOf(hr)[1]}.</div>
          )}
          <button onClick={() => setPhase('share')} style={{ width: '100%', marginTop: 24, background: C.neon, color: C.ink, border: 'none', borderRadius: 18, padding: '16px', fontFamily: disp, fontWeight: 800, fontSize: 16, cursor: 'pointer' }}>Save session</button>
        </div>
      );
    }

    /* ── share ── */
    const usedList = Object.keys(used).filter((k) => used[k]);
    const volume = usedList.reduce((s, k) => s + (loads[k] != null ? loads[k] : 40) * 24, 0);
    const peak = hist.length ? Math.max(...hist) : 168;
    const avg = hist.length ? Math.round(hist.reduce((a, b) => a + b, 0) / hist.length) : 138;
    return (
      <div style={{ padding: '6px 18px 28px' }}>
        <div style={{ fontFamily: disp, fontWeight: 800, fontSize: 24, marginTop: 8, letterSpacing: -0.5 }}>Session saved</div>
        <div style={{ fontSize: 13, color: C.mute, marginTop: 3 }}>Share your effort.</div>
        <div style={{ position: 'relative', overflow: 'hidden', borderRadius: 26, background: 'linear-gradient(155deg,#0c2016,#06130d)', border: `1px solid ${C.line}`, marginTop: 16 }}>
          <div style={{ position: 'absolute', top: -60, right: -40, width: 200, height: 200, background: 'radial-gradient(circle, rgba(93,255,155,0.25), transparent 65%)' }} />
          <div style={{ position: 'relative', padding: '22px 22px 20px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <div style={{ fontFamily: disp, fontWeight: 800, fontSize: 18 }}>nuvo</div>
              <span style={{ marginLeft: 'auto', fontSize: 11.5, color: C.mute, fontFamily: 'JetBrains Mono, monospace' }}>{F.name.toUpperCase()}</span>
            </div>
            <div style={{ fontFamily: disp, fontWeight: 800, fontSize: 40, letterSpacing: -1.5, marginTop: 14 }}>{mmss(t)}</div>
            <div style={{ fontSize: 13, color: C.mute }}>{GOAL_NAME[target]} session · {new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}</div>
            <svg viewBox="0 0 330 60" width="100%" style={{ display: 'block', marginTop: 16 }} preserveAspectRatio="none">
              {hist.length > 1 && <path d={'M ' + hist.map((v, i) => `${(i / (hist.length - 1) * 330).toFixed(1)} ${(60 - (v - 90) / 96 * 60).toFixed(1)}`).join(' L ')} fill="none" stroke={C.neon} strokeWidth="2.4" strokeLinecap="round" />}
            </svg>
            <div style={{ display: 'flex', gap: 10, marginTop: 16 }}>
              {[[avg, 'avg bpm'], [peak, 'peak'], [Math.round(cal), 'cal'], [Math.round(strain), 'push']].map(([v, l]) => (
                <div key={l} style={{ flex: 1 }}>
                  <div style={{ fontFamily: disp, fontWeight: 800, fontSize: 19 }}>{v}</div>
                  <div style={{ fontSize: 10.5, color: C.mute, marginTop: 1 }}>{l}</div>
                </div>
              ))}
            </div>
            {!!usedList.length && <div style={{ fontSize: 12, color: C.neon, marginTop: 14, lineHeight: 1.5 }}>{usedList.length} machines · {Math.round(volume).toLocaleString()} lb total volume</div>}
          </div>
        </div>
        <div style={{ display: 'flex', gap: 10, marginTop: 16 }}>
          {[['whatsapp', 'WhatsApp', '#25D366'], ['share', 'Story', '#8bb8ff'], ['file', 'Save image', '#5dff9b']].map(([ic, label, col]) => (
            <button key={label} style={{ flex: 1, background: C.card, border: `1px solid ${C.line}`, borderRadius: 16, padding: '14px 6px', cursor: 'pointer', fontFamily: body, color: C.text, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6 }}>
              <Icon d={icons[ic]} size={20} color={col} />
              <span style={{ fontSize: 11.5 }}>{label}</span>
            </button>
          ))}
        </div>
        <button onClick={back} style={{ width: '100%', marginTop: 14, background: 'none', color: C.mute, border: `1px solid ${C.line}`, borderRadius: 16, padding: '14px', fontFamily: body, fontSize: 14, cursor: 'pointer' }}>Done</button>
      </div>
    );
  }
  window.NuvoActivity = Activity;
})();

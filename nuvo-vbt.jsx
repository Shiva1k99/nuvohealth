/* Nuvo — VBT (Velocity-Based Training) beta preview screen.
   Renders LIVE off engine/vbt.js so the maths is real before full build-out. */
(function () {
  const { C, disp, body, icons, Icon } = window.NV;
  const VBT = window.NuvoVBT;

  // A few submaximal sets per lift (load kg, mean concentric velocity m/s).
  const EX = [
    { key: 'squat', name: 'Back Squat', unit: 'kg', samples: [{ load: 60, velocity: 1.04 }, { load: 80, velocity: 0.81 }, { load: 100, velocity: 0.58 }, { load: 110, velocity: 0.46 }], lastSet: [0.46, 0.44, 0.41, 0.37, 0.33] },
    { key: 'bench', name: 'Bench Press', unit: 'kg', samples: [{ load: 50, velocity: 0.92 }, { load: 70, velocity: 0.62 }, { load: 85, velocity: 0.40 }, { load: 92, velocity: 0.29 }], lastSet: [0.41, 0.39, 0.34, 0.29, 0.24] },
    { key: 'deadlift', name: 'Deadlift', unit: 'kg', samples: [{ load: 100, velocity: 0.78 }, { load: 130, velocity: 0.55 }, { load: 160, velocity: 0.33 }, { load: 175, velocity: 0.22 }], lastSet: [0.34, 0.31, 0.27, 0.22, 0.18] },
  ];

  function Chart({ ex }) {
    const r = VBT.oneRM(ex.samples, ex.key); const f = r.profile;
    const W = 344, Hc = 196, padL = 42, padB = 30, padT = 14, padR = 14;
    const loMin = Math.min(...ex.samples.map((s) => s.load)) * 0.82;
    const loMax = r.oneRM * 1.06;
    const vMax = Math.max(...ex.samples.map((s) => s.velocity)) * 1.12;
    const X = (l) => padL + (l - loMin) / (loMax - loMin) * (W - padL - padR);
    const Y = (v) => padT + (1 - v / vMax) * (Hc - padT - padB);
    const fitX1 = loMin, fitX2 = r.oneRM;
    return (
      <svg viewBox={`0 0 ${W} ${Hc}`} style={{ width: '100%' }}>
        {/* axes */}
        <line x1={padL} y1={Hc - padB} x2={W - padR} y2={Hc - padB} stroke="rgba(255,255,255,0.14)" />
        <line x1={padL} y1={padT} x2={padL} y2={Hc - padB} stroke="rgba(255,255,255,0.14)" />
        {/* MVT line */}
        <line x1={padL} y1={Y(r.mvt)} x2={W - padR} y2={Y(r.mvt)} stroke={C.amber} strokeDasharray="3 4" opacity="0.6" />
        <text x={W - padR} y={Y(r.mvt) - 5} textAnchor="end" fontFamily="'JetBrains Mono',monospace" fontSize="9" fill={C.amber}>1RM velocity</text>
        {/* fitted line extrapolated to 1RM */}
        <line x1={X(fitX1)} y1={Y(VBT.velocityAtLoad(f, fitX1))} x2={X(fitX2)} y2={Y(r.mvt)} stroke={C.neon} strokeWidth="2.5" strokeLinecap="round" />
        {/* sample points */}
        {ex.samples.map((s, i) => (
          <circle key={i} cx={X(s.load)} cy={Y(s.velocity)} r="4.5" fill={C.ink} stroke={C.neon} strokeWidth="2.5" />
        ))}
        {/* predicted 1RM marker */}
        <circle cx={X(r.oneRM)} cy={Y(r.mvt)} r="6" fill={C.amber} />
        <text x={X(r.oneRM)} y={Hc - padB + 18} textAnchor="middle" fontFamily="'JetBrains Mono',monospace" fontSize="10" fill={C.amber}>{r.oneRM}</text>
        <text x={padL - 6} y={padT + 6} textAnchor="end" fontFamily="'JetBrains Mono',monospace" fontSize="9" fill={C.mute}>m/s</text>
        <text x={W - padR} y={Hc - padB + 18} textAnchor="end" fontFamily="'JetBrains Mono',monospace" fontSize="9" fill={C.mute}>load →</text>
      </svg>
    );
  }

  function Screen({ back }) {
    const [i, setI] = React.useState(0);
    const [share, setShare] = React.useState(false);
    const ex = EX[i];
    const r = VBT.oneRM(ex.samples, ex.key);
    const vloss = VBT.velocityLoss(ex.lastSet);
    const zones = ['Max strength', 'Power', 'Speed-strength'];

    return (
      <div style={{ padding: '0 18px 28px' }}>
        <button onClick={back} style={{ display: 'flex', alignItems: 'center', gap: 6, background: 'none', border: 'none', color: C.text, cursor: 'pointer', fontFamily: body, fontSize: 14, padding: '6px 0', marginTop: 6 }}>
          <Icon d={icons.back} size={20} /> Profile
        </button>

        {/* hero */}
        <div style={{ position: 'relative', overflow: 'hidden', borderRadius: 24, background: 'linear-gradient(150deg, rgba(93,255,155,0.16), rgba(139,184,255,0.05))', border: `1px solid ${C.line}`, padding: 22, marginTop: 8 }}>
          <div style={{ position: 'absolute', top: -50, right: -30, width: 170, height: 170, background: 'radial-gradient(circle, rgba(93,255,155,0.28), transparent 65%)' }} />
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <Icon d={icons.dumbbell} size={16} color={C.neon} />
            <span style={{ fontSize: 12, color: C.neon, fontWeight: 700, letterSpacing: 0.4 }}>VELOCITY-BASED TRAINING</span>
            <span style={{ marginLeft: 'auto', fontSize: 10.5, fontWeight: 700, color: '#8bb8ff', background: 'rgba(139,184,255,0.16)', padding: '3px 9px', borderRadius: 20, letterSpacing: 0.5 }}>BETA</span>
          </div>
          <div style={{ fontFamily: disp, fontWeight: 800, fontSize: 23, marginTop: 12, letterSpacing: -0.4 }}>Know your max — without maxing out</div>
          <div style={{ fontSize: 13, color: C.mute, marginTop: 5, lineHeight: 1.5 }}>Nuvo reads your bar speed across a few warm-up sets and predicts your 1RM from the load–velocity curve.</div>
        </div>

        {/* exercise picker */}
        <div style={{ display: 'flex', gap: 8, marginTop: 16 }}>
          {EX.map((e, k) => {
            const on = k === i;
            return (
              <button key={e.key} onClick={() => setI(k)} style={{ flex: 1, background: on ? 'rgba(93,255,155,0.14)' : C.card, border: `1.5px solid ${on ? C.neon : C.line}`, color: on ? C.neon : C.text, borderRadius: 14, padding: '10px 0', cursor: 'pointer', fontFamily: disp, fontWeight: 600, fontSize: 13 }}>{e.name}</button>
            );
          })}
        </div>

        {/* predicted 1RM */}
        <div style={{ display: 'flex', gap: 12, marginTop: 14 }}>
          <div style={{ flex: 1, background: C.card, border: `1px solid ${C.line}`, borderRadius: 20, padding: '16px 18px' }}>
            <div style={{ fontSize: 11.5, color: C.mute, fontFamily: body }}>Predicted 1RM</div>
            <div style={{ display: 'flex', alignItems: 'baseline', gap: 6, marginTop: 4 }}>
              <span style={{ fontFamily: disp, fontWeight: 800, fontSize: 44, color: C.neon, letterSpacing: -1.5 }}>{r.oneRM}</span>
              <span style={{ fontSize: 14, color: C.mute }}>{ex.unit}</span>
            </div>
            <div style={{ fontSize: 11.5, color: C.mute, marginTop: 2 }}>profile fit R² {r.profile.r2}</div>
          </div>
          <div style={{ width: 132, background: C.card, border: `1px solid ${C.line}`, borderRadius: 20, padding: '16px 16px' }}>
            <div style={{ fontSize: 11.5, color: C.mute }}>Last set</div>
            <div style={{ display: 'flex', alignItems: 'baseline', gap: 5, marginTop: 4 }}>
              <span style={{ fontFamily: disp, fontWeight: 800, fontSize: 34, color: vloss > 25 ? C.coral : C.text, letterSpacing: -1 }}>{vloss}%</span>
            </div>
            <div style={{ fontSize: 11.5, color: C.mute, marginTop: 2 }}>velocity loss</div>
          </div>
        </div>

        <button onClick={() => setShare(true)} style={{ width: '100%', marginTop: 12, background: 'rgba(93,255,155,0.12)', color: C.neon, border: '1px solid rgba(93,255,155,0.4)', borderRadius: 16, padding: '14px', fontFamily: disp, fontWeight: 700, fontSize: 15, cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8 }}>
          <Icon d={icons.share} size={17} color={C.neon} /> Share this lift
        </button>

        {/* load-velocity chart */}
        <div style={{ background: C.card, border: `1px solid ${C.line}`, borderRadius: 20, padding: '16px 16px 12px', marginTop: 12 }}>
          <div style={{ fontFamily: disp, fontWeight: 700, fontSize: 14.5, marginBottom: 6 }}>Load–velocity profile</div>
          <Chart ex={ex} />
        </div>

        {/* zone loads */}
        <div style={{ fontFamily: disp, fontWeight: 700, fontSize: 14, marginTop: 22, marginBottom: 10 }}>Today's loads by goal</div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          {zones.map((z) => (
            <div key={z} style={{ background: C.card, border: `1px solid ${C.line}`, borderRadius: 16, padding: '13px 16px', display: 'flex', alignItems: 'center' }}>
              <span style={{ fontFamily: body, fontSize: 14, color: C.text, flex: 1 }}>{z}</span>
              <span style={{ fontFamily: disp, fontWeight: 800, fontSize: 18, color: C.neon }}>{VBT.recommendLoad(r.oneRM, z)} <span style={{ fontSize: 12, color: C.mute, fontWeight: 600 }}>{ex.unit}</span></span>
            </div>
          ))}
        </div>

        <div style={{ marginTop: 18, fontSize: 12, color: C.mute, lineHeight: 1.55, textAlign: 'center', padding: '0 6px' }}>
          Beta · measured by phone camera or band motion. Numbers above are computed live by Nuvo's VBT engine.
        </div>

        {share && (
          <div onClick={() => setShare(false)} style={{ position: 'fixed', inset: 0, zIndex: 60, background: 'rgba(2,8,5,0.86)', backdropFilter: 'blur(6px)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 24 }}>
            <div onClick={(e) => e.stopPropagation()} style={{ width: '100%', maxWidth: 320 }}>
              <div style={{ position: 'relative', overflow: 'hidden', borderRadius: 26, background: 'linear-gradient(160deg,#0c2016,#06130d)', border: '1px solid rgba(93,255,155,0.3)', padding: '26px 24px' }}>
                <div style={{ position: 'absolute', top: -60, right: -50, width: 200, height: 200, background: 'radial-gradient(circle, rgba(93,255,155,0.3), transparent 65%)' }} />
                <div style={{ position: 'relative' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <div style={{ fontFamily: disp, fontWeight: 800, fontSize: 18 }}>nuvo</div>
                    <span style={{ marginLeft: 'auto', fontSize: 10.5, color: '#8bb8ff', fontWeight: 700, background: 'rgba(139,184,255,0.16)', padding: '3px 9px', borderRadius: 20 }}>VBT</span>
                  </div>
                  <div style={{ fontSize: 13, color: C.mute, marginTop: 18 }}>{ex.name} · predicted 1RM</div>
                  <div style={{ display: 'flex', alignItems: 'baseline', gap: 8, marginTop: 2 }}>
                    <span style={{ fontFamily: disp, fontWeight: 800, fontSize: 64, color: C.neon, letterSpacing: -2, lineHeight: 1 }}>{r.oneRM}</span>
                    <span style={{ fontSize: 18, color: C.mute }}>{ex.unit}</span>
                  </div>
                  <div style={{ display: 'flex', gap: 18, marginTop: 18 }}>
                    <div><div style={{ fontFamily: disp, fontWeight: 800, fontSize: 20 }}>{ex.samples[ex.samples.length - 1].velocity}</div><div style={{ fontSize: 10.5, color: C.mute }}>m/s top set</div></div>
                    <div><div style={{ fontFamily: disp, fontWeight: 800, fontSize: 20 }}>{vloss}%</div><div style={{ fontSize: 10.5, color: C.mute }}>velocity loss</div></div>
                    <div><div style={{ fontFamily: disp, fontWeight: 800, fontSize: 20 }}>R²{r.profile.r2}</div><div style={{ fontSize: 10.5, color: C.mute }}>fit</div></div>
                  </div>
                  <div style={{ fontSize: 11, color: C.mute, marginTop: 18, fontFamily: 'JetBrains Mono, monospace' }}>{new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })} · measured by Nuvo</div>
                </div>
              </div>
              <div style={{ display: 'flex', gap: 10, marginTop: 14 }}>
                {[['whatsapp', 'WhatsApp', '#25D366'], ['share', 'Story', '#8bb8ff'], ['file', 'Save image', '#5dff9b']].map(([ic, label, col]) => (
                  <button key={label} style={{ flex: 1, background: 'rgba(255,255,255,0.05)', border: `1px solid ${C.line}`, borderRadius: 14, padding: '12px 4px', cursor: 'pointer', color: C.text, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 5, fontFamily: body }}>
                    <Icon d={icons[ic]} size={18} color={col} /><span style={{ fontSize: 11 }}>{label}</span>
                  </button>
                ))}
              </div>
              <button onClick={() => setShare(false)} style={{ width: '100%', marginTop: 10, background: 'none', border: 'none', color: C.mute, padding: 10, cursor: 'pointer', fontFamily: body, fontSize: 13 }}>Close</button>
            </div>
          </div>
        )}
      </div>
    );
  }

  window.NuvoVBTScreen = Screen;
})();

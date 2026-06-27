/* Nuvo screens — Plan (prescriptions + projected impact), Doctor Report, Me. */
(function () {
  const H = window.HEALTH;
  const { C, stat, disp, body, icons, Icon, ProgressBar } = window.NV;

  function Plan({ openDetail }) {
    const [logged, setLogged] = React.useState({});
    return (
      <div style={{ padding: '0 18px 24px' }}>
        <div style={{ fontFamily: disp, fontWeight: 700, fontSize: 30, letterSpacing: -0.8, marginTop: 16 }}>Your plan</div>
        <div style={{ fontSize: 13, color: C.mute }}>Prescribed by {H.prescriptions[0].doctor} · {H.prescriptions[0].clinic}</div>

        {/* add from doctor's note */}
        <div style={{ marginTop: 16, border: `1.5px dashed ${C.line}`, borderRadius: 22, padding: 16, display: 'flex', alignItems: 'center', gap: 12, cursor: 'pointer' }}>
          <div style={{ width: 40, height: 40, borderRadius: 12, background: 'rgba(93,255,155,0.12)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <Icon d={icons.plus} size={20} color={C.neon} />
          </div>
          <div style={{ flex: 1 }}>
            <div style={{ fontFamily: disp, fontWeight: 600, fontSize: 15 }}>Add a prescription</div>
            <div style={{ fontSize: 12.5, color: C.mute, marginTop: 1 }}>Snap your doctor's note — we'll track its effect</div>
          </div>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 14, marginTop: 16 }}>
          {H.prescriptions.map((p, i) => {
            const isLogged = logged[i];
            const span = Math.abs(p.target - p.from) || 1;
            const progress = Math.min(1, Math.abs((p.marker === 'Triglycerides' ? p.from : p.from) - p.from) / span);
            return (
              <div key={i} style={{ background: C.card, border: `1px solid ${C.line}`, borderRadius: 24, padding: 20 }}>
                <div style={{ display: 'flex', alignItems: 'flex-start', gap: 12 }}>
                  <div style={{ width: 42, height: 42, borderRadius: 13, background: 'rgba(93,255,155,0.12)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                    <Icon d={icons.pill} size={21} color={C.neon} />
                  </div>
                  <div style={{ flex: 1 }}>
                    <div style={{ fontFamily: disp, fontWeight: 700, fontSize: 18 }}>{p.drug}</div>
                    <div style={{ fontSize: 13, color: C.mute, marginTop: 1 }}>{p.dose} · {p.freq}</div>
                  </div>
                  <div style={{ textAlign: 'right' }}>
                    <div style={{ fontFamily: disp, fontWeight: 700, fontSize: 18, color: C.neon }}>{p.adherence}%</div>
                    <div style={{ fontSize: 11, color: C.mute }}>taken</div>
                  </div>
                </div>

                {/* projected impact */}
                <div onClick={() => openDetail(p.marker)} style={{ marginTop: 16, background: 'rgba(93,255,155,0.06)', borderRadius: 16, padding: 14, cursor: 'pointer' }}>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                    <span style={{ fontSize: 12.5, color: C.mute, fontWeight: 600 }}>PROJECTED · {p.marker.toUpperCase()}</span>
                    <span style={{ fontSize: 11.5, color: C.neon }}>by {p.eta}</span>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'baseline', gap: 8, marginTop: 6, marginBottom: 10 }}>
                    <span style={{ fontFamily: disp, fontWeight: 700, fontSize: 22 }}>{p.from}</span>
                    <Icon d={icons.chev} size={13} color={C.neon} />
                    <span style={{ fontFamily: disp, fontWeight: 700, fontSize: 22, color: C.neon }}>{p.to}</span>
                    <span style={{ fontSize: 12, color: C.mute }}>{p.unit}</span>
                  </div>
                  <ProgressBar from={p.from} to={p.to} current={p.from + (p.to - p.from) * 0.18} />
                  <div style={{ fontSize: 11.5, color: C.mute, marginTop: 7 }}>On track · 2 weeks in</div>
                </div>

                <button onClick={() => setLogged({ ...logged, [i]: !isLogged })}
                  style={{ marginTop: 14, width: '100%', border: `1px solid ${isLogged ? C.neon : C.line}`, background: isLogged ? 'rgba(93,255,155,0.14)' : 'transparent', color: isLogged ? C.neon : C.text, borderRadius: 14, padding: '12px 0', fontFamily: disp, fontWeight: 600, fontSize: 14.5, cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8 }}>
                  {isLogged ? <><Icon d="M2.5 7.5l3 3 6-7" size={15} color={C.neon} sw={2.5} /> Logged today</> : "Log today's dose"}
                </button>
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  function ShareSheet({ onClose }) {
    const [sent, setSent] = React.useState(null);
    const opts = [['whatsapp', 'WhatsApp', '#25D366'], ['file', 'Save PDF', C.neon], ['doc', 'Email', '#8bb8ff']];
    return (
      <div style={{ background: 'linear-gradient(150deg, rgba(93,255,155,0.16), rgba(93,255,155,0.03))', border: `1px solid rgba(93,255,155,0.22)`, borderRadius: 24, padding: 20, marginTop: 14, position: 'relative', overflow: 'hidden' }}>
        <div style={{ position: 'absolute', top: -40, right: -20, width: 150, height: 150, background: 'radial-gradient(circle, rgba(93,255,155,0.3), transparent 65%)' }} />
        {!sent ? (
          <>
            <div style={{ display: 'flex', alignItems: 'center' }}>
              <span style={{ fontFamily: disp, fontWeight: 700, fontSize: 16 }}>Send to your doctor</span>
              <button onClick={onClose} style={{ marginLeft: 'auto', background: 'none', border: 'none', color: C.mute, fontSize: 18, cursor: 'pointer', lineHeight: 1 }}>×</button>
            </div>
            <div style={{ fontSize: 12.5, color: C.mute, marginTop: 3 }}>A clean one-page PDF for {H.report.forDoctor}.</div>
            <div style={{ display: 'flex', gap: 10, marginTop: 16 }}>
              {opts.map(([ic, label, col]) => (
                <button key={label} onClick={() => setSent(label)} style={{ flex: 1, background: 'rgba(255,255,255,0.05)', border: `1px solid ${C.line}`, borderRadius: 16, padding: '14px 0', cursor: 'pointer', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 8, fontFamily: body }}>
                  <Icon d={icons[ic]} size={22} color={col} />
                  <span style={{ fontSize: 12, color: C.text }}>{label}</span>
                </button>
              ))}
            </div>
          </>
        ) : (
          <div style={{ textAlign: 'center', padding: '8px 0' }}>
            <div style={{ width: 54, height: 54, borderRadius: 27, background: C.neon, display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto', boxShadow: `0 0 26px rgba(93,255,155,0.55)` }}>
              <Icon d="M4 12l5 5 11-12" size={26} color={C.ink} sw={2.6} />
            </div>
            <div style={{ fontFamily: disp, fontWeight: 700, fontSize: 17, marginTop: 12 }}>Sent via {sent}</div>
            <div style={{ fontSize: 12.5, color: C.mute, marginTop: 3 }}>{H.report.forDoctor} now has your 6-month summary.</div>
          </div>
        )}
      </div>
    );
  }

  function Report({ back }) {
    const r = H.report;
    const [share, setShare] = React.useState(false);
    const zones = ['Needs attention', 'Stable', 'Improving', 'Excellent'];
    const pointer = r.progressScore; // 0–100
    return (
      <div style={{ padding: '0 18px 28px' }}>
        {back && (
          <button onClick={back} style={{ display: 'flex', alignItems: 'center', gap: 6, background: 'none', border: 'none', color: C.text, cursor: 'pointer', fontFamily: body, fontSize: 14, padding: '6px 0', marginTop: 6 }}>
            <Icon d={icons.back} size={20} /> Profile
          </button>
        )}
        <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', marginTop: back ? 4 : 16 }}>
          <div>
            <div style={{ fontFamily: disp, fontWeight: 700, fontSize: 28, letterSpacing: -0.8 }}>6-month summary</div>
            <div style={{ fontSize: 13, color: C.mute, marginTop: 2 }}>{r.range}</div>
          </div>
          <button onClick={() => setShare(true)} style={{ display: 'flex', alignItems: 'center', gap: 6, background: 'rgba(93,255,155,0.14)', color: C.neon, border: 'none', borderRadius: 20, padding: '9px 14px', fontFamily: disp, fontWeight: 600, fontSize: 13, cursor: 'pointer' }}>
            <Icon d={icons.share} size={15} color={C.neon} /> Share
          </button>
        </div>
        {share && <ShareSheet onClose={() => setShare(false)} />}

        <div style={{ fontSize: 12.5, color: C.mute, marginTop: 6, display: 'flex', alignItems: 'center', gap: 6 }}>
          <Icon d={icons.report} size={14} color={C.mute} /> Prepared for {r.forDoctor} · visit {r.visit}
        </div>

        {/* progress score */}
        <div style={{ marginTop: 16, background: 'linear-gradient(150deg, rgba(93,255,155,0.18), rgba(93,255,155,0.03))', border: `1px solid ${C.line}`, borderRadius: 24, padding: 22, position: 'relative', overflow: 'hidden' }}>
          <div style={{ position: 'absolute', top: -50, right: -30, width: 180, height: 180, background: 'radial-gradient(circle, rgba(93,255,155,0.3), transparent 65%)' }} />
          <div style={{ fontSize: 12.5, opacity: 0.7, fontWeight: 600, letterSpacing: 0.5 }}>HEALTH PROGRESS SCORE</div>
          <div style={{ display: 'flex', alignItems: 'flex-end', gap: 12, marginTop: 4 }}>
            <span style={{ fontFamily: disp, fontWeight: 800, fontSize: 64, lineHeight: 0.85 }}>{r.progressScore}</span>
            <span style={{ fontSize: 15, color: C.neon, fontWeight: 700, paddingBottom: 8 }}>{r.progressLabel}</span>
          </div>
          {/* legend bar */}
          <div style={{ marginTop: 16, height: 8, borderRadius: 6, background: 'linear-gradient(90deg, #ff7a5c, #ffcb5c, #9bf0a8, #5dff9b)', position: 'relative' }}>
            <div style={{ position: 'absolute', left: `calc(${pointer}% - 7px)`, top: -4, width: 14, height: 14, borderRadius: 8, background: '#fff', border: '3px solid #06130d', boxShadow: '0 1px 4px rgba(0,0,0,0.4)' }} />
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 8 }}>
            {zones.map((z) => <span key={z} style={{ fontSize: 9.5, color: C.mute }}>{z}</span>)}
          </div>
        </div>

        {/* activity */}
        <div style={{ fontFamily: disp, fontWeight: 700, fontSize: 17, marginTop: 22, marginBottom: 10 }}>Activity, 6-month average</div>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
          {[
            ['Avg daily steps', r.activity.avgSteps.toLocaleString()],
            ['Workouts / week', r.activity.workoutsPerWk],
            ['Avg sleep', r.activity.avgSleep],
            ['Active days', r.activity.activeDays + ' / 180'],
          ].map(([label, val]) => (
            <div key={label} style={{ background: C.card, border: `1px solid ${C.line}`, borderRadius: 18, padding: 16 }}>
              <div style={{ fontSize: 12, color: C.mute }}>{label}</div>
              <div style={{ fontFamily: disp, fontWeight: 700, fontSize: 24, marginTop: 4 }}>{val}</div>
            </div>
          ))}
        </div>

        {/* vitality before/after */}
        <div style={{ marginTop: 12, background: C.card, border: `1px solid ${C.line}`, borderRadius: 18, padding: 18 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontSize: 13.5, color: C.text }}>Vitality score</span>
            <div style={{ display: 'flex', alignItems: 'baseline', gap: 7 }}>
              <span style={{ fontFamily: disp, fontWeight: 700, fontSize: 18, color: C.mute }}>{r.vitalityFrom}</span>
              <Icon d={icons.chev} size={12} color={C.neon} />
              <span style={{ fontFamily: disp, fontWeight: 700, fontSize: 18, color: C.neon }}>{r.vitalityTo}</span>
            </div>
          </div>
        </div>

        {/* biomarker table */}
        <div style={{ fontFamily: disp, fontWeight: 700, fontSize: 17, marginTop: 22, marginBottom: 10 }}>Biomarkers, then → now</div>
        <div style={{ background: C.card, border: `1px solid ${C.line}`, borderRadius: 20, overflow: 'hidden' }}>
          {r.markers.map((m, i) => (
            <div key={m.name} style={{ display: 'flex', alignItems: 'center', padding: '14px 18px', borderTop: i ? `1px solid ${C.line}` : 'none' }}>
              <span style={{ flex: 1, fontSize: 14 }}>{m.name}</span>
              <span style={{ fontFamily: disp, fontSize: 15, color: C.mute, minWidth: 42, textAlign: 'right' }}>{m.from}</span>
              <span style={{ margin: '0 8px', color: m.good ? C.neon : C.coral, display: 'inline-flex' }}><Icon d={icons.chev} size={13} /></span>
              <span style={{ fontFamily: disp, fontWeight: 700, fontSize: 15, color: m.good ? C.neon : C.coral, minWidth: 42, textAlign: 'right' }}>{m.to}</span>
              <span style={{ fontSize: 11, color: C.mute, marginLeft: 8, minWidth: 44 }}>{m.unit}</span>
            </div>
          ))}
        </div>

        <div style={{ fontSize: 11.5, color: C.mute, marginTop: 16, textAlign: 'center', lineHeight: 1.5 }}>
          Generated by Nuvo from {r.activity.activeDays} days of wearable + lab data.<br />Not a substitute for medical advice.
        </div>
      </div>
    );
  }

  Object.assign(window, { NuvoPlan: Plan, NuvoReport: Report });
})();

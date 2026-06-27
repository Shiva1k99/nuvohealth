/* Nuvo screens — Home, Bloodwork list, Biomarker detail (with forecast). */
(function () {
  const H = window.HEALTH;
  const { C, stat, statLabel, disp, body, icons, Icon, ForecastChart, Spark, tapProps } = window.NV;

  const HeroGlow = () => (
    <div style={{ position: 'absolute', top: -60, right: -40, width: 200, height: 200, background: 'radial-gradient(circle, rgba(93,255,155,0.4), transparent 65%)', pointerEvents: 'none' }} />
  );

  function MetricTile({ icon, label, value, unit, spark, color, onClick }) {
    return (
      <div {...tapProps(onClick, label + ' ' + value + (unit ? ' ' + unit : ''))} style={{ flex: 1, minWidth: 0, background: C.card, border: `1px solid ${C.line}`, borderRadius: 22, padding: 16, cursor: 'pointer' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
            <Icon d={icon} size={15} color={C.mute} />
            <span style={{ fontSize: 12.5, color: C.mute }}>{label}</span>
          </div>
          <Icon d={icons.chev} size={13} color={C.mute} />
        </div>
        <div style={{ display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between', marginTop: 10 }}>
          <div style={{ display: 'flex', alignItems: 'baseline', gap: 3 }}>
            <span style={{ fontFamily: disp, fontWeight: 700, fontSize: 24 }}>{value}</span>
            <span style={{ fontSize: 11.5, color: C.mute }}>{unit}</span>
          </div>
          <Spark values={spark} color={color || C.neon} w={50} h={22} />
        </div>
      </div>
    );
  }

  // Swipeable reminder: tap to complete, swipe sideways to dismiss.
  function ReminderCard({ a, done, onToggle, onDismiss }) {
    const [dx, setDx] = React.useState(0);
    const [leaving, setLeaving] = React.useState(0);
    const s = React.useRef({ x: 0, y: 0, drag: false, decided: false, swipe: false });
    const down = (e) => { s.current = { x: e.clientX, y: e.clientY, drag: true, decided: false, swipe: false }; };
    const move = (e) => {
      const st = s.current; if (!st.drag) return;
      const ddx = e.clientX - st.x, ddy = e.clientY - st.y;
      if (!st.decided && (Math.abs(ddx) > 8 || Math.abs(ddy) > 8)) {
        st.decided = true; st.swipe = Math.abs(ddx) > Math.abs(ddy);
        if (st.swipe) { try { e.currentTarget.setPointerCapture(e.pointerId); } catch (_) {} }
      }
      if (st.swipe) { e.preventDefault(); setDx(ddx); }
    };
    const up = () => {
      const st = s.current; st.drag = false;
      if (st.swipe && Math.abs(dx) > 108) { const dir = dx < 0 ? -1 : 1; setLeaving(dir); setDx(dir * 520); setTimeout(onDismiss, 230); }
      else { setDx(0); if (!st.decided) onToggle(); }
    };
    return (
      <div style={{ position: 'relative', borderRadius: 22, maxHeight: leaving ? 0 : 120, opacity: leaving ? 0 : 1, marginBottom: leaving ? -10 : 0, transition: leaving ? 'max-height .23s ease, opacity .23s ease, margin .23s ease' : 'none' }}>
        <div aria-hidden="true" style={{ position: 'absolute', inset: 0, borderRadius: 22, background: 'rgba(255,138,92,0.14)', border: `1px solid ${C.line}`, display: 'flex', alignItems: 'center', justifyContent: dx < 0 ? 'flex-end' : 'flex-start', padding: '0 22px', color: C.coral, fontWeight: 600, fontSize: 13, gap: 7 }}>
          <Icon d="M6 6l12 12M18 6L6 18" size={16} color={C.coral} /> Dismiss
        </div>
        <div onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up}
          role="button" aria-pressed={!!done} aria-label={a.title}
          style={{ position: 'relative', display: 'flex', alignItems: 'center', gap: 14, background: C.cardSolid || C.card, border: `1px solid ${C.line}`, borderRadius: 22, padding: '16px 18px', cursor: 'pointer', touchAction: 'pan-y', transform: `translateX(${dx}px)`, transition: s.current.drag ? 'none' : 'transform .22s ease', userSelect: 'none' }}>
          <div style={{ width: 42, height: 42, borderRadius: 21, background: 'rgba(93,255,155,0.14)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
            <Icon d={icons[a.icon]} size={21} color={C.neon} />
          </div>
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ fontFamily: disp, fontWeight: 600, fontSize: 15.5, textDecoration: done ? 'line-through' : 'none', opacity: done ? 0.5 : 1 }}>{a.title}</div>
            <div style={{ fontSize: 12.5, color: C.mute, marginTop: 2 }}>{a.why}</div>
          </div>
          <span style={{ width: 26, height: 26, borderRadius: 13, border: `2px solid ${done ? C.neon : C.line}`, background: done ? C.neon : 'transparent', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
            {done && <Icon d="M2.5 7.5l3 3 6-7" size={14} color={C.ink} sw={2.5} />}
          </span>
        </div>
      </div>
    );
  }

  function Home({ go, openMetric, openReport, openDetail, openAssistant }) {
    const todayKey = new Date().toISOString().slice(0, 10);
    const [done, setDone] = React.useState(() => {
      try { const raw = JSON.parse(localStorage.getItem('nuvo.actions') || '{}'); return raw.date === todayKey ? (raw.done || {}) : {}; } catch (e) { return {}; }
    });
    const toggleDone = (i) => { setTouched(true); setDone((prev) => {
      const next = { ...prev, [i]: !prev[i] };
      try { localStorage.setItem('nuvo.actions', JSON.stringify({ date: todayKey, done: next })); } catch (e) {}
      return next;
    }); };
    const [dismissed, setDismissed] = React.useState(() => {
      try { const raw = JSON.parse(localStorage.getItem('nuvo.actionsDismiss') || '{}'); return raw.date === todayKey ? (raw.ids || {}) : {}; } catch (e) { return {}; }
    });
    const dismiss = (i) => setDismissed((prev) => {
      const next = { ...prev, [i]: true };
      try { localStorage.setItem('nuvo.actionsDismiss', JSON.stringify({ date: todayKey, ids: next })); } catch (e) {}
      return next;
    });
    const tj = H.trajectory, di = H.dailyInsight, m = H.metrics;
    const [touched, setTouched] = React.useState(false);
    const vit = window.NV.useCountUp(H.vitality, 1000);
    const visibleIdx = H.actions.map((_, i) => i).filter((i) => !dismissed[i]);
    const allComplete = visibleIdx.length > 0 && visibleIdx.every((i) => done[i]);
    const hour = new Date().getHours();
    const greet = hour < 12 ? 'Morning' : hour < 17 ? 'Afternoon' : hour < 21 ? 'Evening' : 'Night';
    return (
      <div style={{ padding: '0 18px 24px' }}>
        <window.NV.Celebrate trigger={touched && allComplete} />
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 10 }}>
          <div style={{ fontFamily: disp, fontWeight: 800, fontSize: 24, letterSpacing: -0.5 }}>nuvo</div>
          <div {...tapProps(() => go('me'), 'Open profile')} style={{ width: 36, height: 36, borderRadius: 18, background: C.card, border: `1px solid ${C.line}`, display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: disp, fontWeight: 700, fontSize: 14, color: C.neon, cursor: 'pointer' }}>{H.first[0]}</div>
        </div>

        <div style={{ marginTop: 18 }}>
          <div style={{ fontFamily: disp, fontWeight: 700, fontSize: 24, lineHeight: 1.1, letterSpacing: -0.6 }}>
            {greet}, {H.first}.
          </div>
        </div>

        {/* vitality hero */}
        <div style={{ position: 'relative', marginTop: 14, borderRadius: 28, overflow: 'hidden', background: 'linear-gradient(150deg, rgba(93,255,155,0.22), rgba(93,255,155,0.04))', border: `1px solid ${C.line}`, padding: 22 }}>
          <HeroGlow />
          <div style={{ fontSize: 13, opacity: 0.7, fontWeight: 600, letterSpacing: 0.5 }}>VITALITY SCORE</div>
          <div style={{ display: 'flex', alignItems: 'flex-end', gap: 14, marginTop: 6 }}>
            <span style={{ fontFamily: disp, fontWeight: 800, fontSize: 80, lineHeight: 0.85, letterSpacing: -3 }}>{vit}</span>
            <span style={{ fontSize: 14, color: C.neon, fontWeight: 600, paddingBottom: 12 }}>↑ 4 this week</span>
          </div>
        </div>

        {/* today's read — the clear daily insight */}
        <div style={{ marginTop: 12, background: C.card, border: `1px solid ${C.line}`, borderRadius: 24, padding: 20 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <Icon d={icons.sparkles} size={17} color={C.neon} />
            <span style={{ fontFamily: disp, fontWeight: 700, fontSize: 17 }}>{di.title}</span>
            <span style={{ marginLeft: 'auto', fontSize: 11.5, color: C.neon, fontWeight: 600, background: 'rgba(93,255,155,0.14)', padding: '4px 10px', borderRadius: 20 }}>{di.tag}</span>
          </div>
          <div style={{ fontSize: 14, color: C.text, marginTop: 10, lineHeight: 1.55 }}>{di.body}</div>
        </div>

        {/* tappable metric tiles */}
        <div style={{ display: 'flex', gap: 10, marginTop: 12 }}>
          <MetricTile icon={icons.heart} label="Prime" value={m.recovery.value} unit="%" spark={m.recovery.week} onClick={() => openMetric('recovery')} />
          <MetricTile icon={icons.moon} label="Sleep" value="7.2h" unit="" spark={m.sleep.week} onClick={() => openMetric('sleep')} />
        </div>
        <div style={{ display: 'flex', gap: 10, marginTop: 10 }}>
          <MetricTile icon={icons.walk} label="Steps" value="8.4k" unit="" spark={m.steps.week} onClick={() => openMetric('steps')} />
          <MetricTile icon={icons.pulse} label="Heart rate" value={m.hr.rhr} unit="bpm" spark={m.hr.rhrWeek} onClick={() => openMetric('hr')} />
        </div>

        {/* workouts wide */}
        <div {...tapProps(() => openMetric('workouts'), 'Workouts this week')} style={{ marginTop: 10, background: C.card, border: `1px solid ${C.line}`, borderRadius: 22, padding: '16px 18px', display: 'flex', alignItems: 'center', gap: 14, cursor: 'pointer' }}>
          <div style={{ width: 40, height: 40, borderRadius: 12, background: 'rgba(93,255,155,0.12)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
            <Icon d={icons.dumbbell} size={20} color={C.neon} />
          </div>
          <div style={{ flex: 1 }}>
            <div style={{ fontFamily: disp, fontWeight: 600, fontSize: 15.5 }}>Workouts this week</div>
            <div style={{ fontSize: 12.5, color: C.mute, marginTop: 1 }}>{H.metrics.workouts.thisWeek} of {H.metrics.workouts.goal} · 2 strength, 1 cardio</div>
          </div>
          <Icon d={icons.chev} size={16} color={C.mute} />
        </div>

        {/* today's plan — tap to complete, swipe to dismiss */}
        <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', marginTop: 26, marginBottom: 12 }}>
          <span style={{ fontFamily: disp, fontWeight: 700, fontSize: 20 }}>Do this today</span>
          <span style={{ fontSize: 11.5, color: C.mute }}>swipe to dismiss</span>
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          {H.actions.map((a, i) => dismissed[i] ? null : (
            <ReminderCard key={i} a={a} done={!!done[i]} onToggle={() => toggleDone(i)} onDismiss={() => dismiss(i)} />
          ))}
          {H.actions.every((a, i) => dismissed[i]) && (
            <div style={{ textAlign: 'center', color: C.mute, fontSize: 13, padding: '14px 0' }}>All clear for today. Nice work.</div>
          )}
        </div>

        {/* markers — at-a-glance dashboard + the ones worth a look */}
        <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', marginTop: 26, marginBottom: 4 }}>
          <span style={{ fontFamily: disp, fontWeight: 700, fontSize: 20 }}>Your markers</span>
          <span {...tapProps(() => go('blood'), 'Open markers dashboard')} style={{ fontSize: 13, color: C.neon, fontWeight: 600, cursor: 'pointer' }}>See all</span>
        </div>
        <div style={{ fontSize: 13, color: C.mute, marginBottom: 12 }}>From your last blood panel · tap for the full dashboard</div>
        <div {...tapProps(() => go('blood'), 'Open markers dashboard')} style={{ cursor: 'pointer' }}>
          <StatusOverview items={H.biomarkers} />
        </div>
        <div style={{ fontFamily: disp, fontWeight: 700, fontSize: 14, marginTop: 16, marginBottom: 10, color: C.mute }}>Worth a look</div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          {H.biomarkers.filter((b) => b.status === 'low' || b.status === 'high' || b.status === 'watch').map((b) => {
            const f = H.forecasts[b.name];
            return (
              <div key={b.name} {...tapProps(() => openDetail && openDetail(b.name), b.name + ' detail')} style={{ background: C.card, border: `1px solid ${C.line}`, borderRadius: 22, padding: '16px 18px', display: 'flex', alignItems: 'center', gap: 13, cursor: 'pointer' }}>
                <span style={{ width: 10, height: 10, borderRadius: 5, background: stat[b.status], flexShrink: 0 }} />
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ display: 'flex', alignItems: 'baseline', gap: 7 }}>
                    <span style={{ fontFamily: disp, fontWeight: 600, fontSize: 15.5 }}>{b.name}</span>
                    <span style={{ fontSize: 12.5, color: C.mute }}>{b.value} {b.unit} · ideal {b.range}</span>
                  </div>
                  <div style={{ fontSize: 12, color: C.mute, marginTop: 3, display: 'flex', alignItems: 'center', gap: 5 }}>
                    <span style={{ color: stat[b.status], fontWeight: 600 }}>{statLabel[b.status]}</span>
                    {f && <><span>·</span><Icon d={icons.zap} size={11} color={C.neon} /><span style={{ color: C.neon }}>on track · {f.eta} to optimal</span></>}
                  </div>
                </div>
                <Icon d={icons.chev} size={16} color={C.mute} />
              </div>
            );
          })}
        </div>

        {/* longer-term outlook (moved to bottom) */}
        <div {...tapProps(() => openReport(), 'Where you are heading — full report')} style={{ marginTop: 24, background: C.card, border: `1px solid ${C.line}`, borderRadius: 24, padding: 20, cursor: 'pointer' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <Icon d={icons.zap} size={16} color={C.neon} />
            <span style={{ fontFamily: disp, fontWeight: 700, fontSize: 16 }}>Where you're heading</span>
            <span style={{ marginLeft: 'auto', fontSize: 11.5, color: C.mute }}>{tj.window}</span>
          </div>
          <div style={{ marginTop: 14, display: 'flex', flexDirection: 'column', gap: 12 }}>
            {tj.items.map((it, i) => (
              <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                <div style={{ flex: 1 }}>
                  <div style={{ fontSize: 13, color: C.mute }}>{it.label}</div>
                  <div style={{ display: 'flex', alignItems: 'baseline', gap: 7, marginTop: 1 }}>
                    <span style={{ fontFamily: disp, fontWeight: 700, fontSize: 18 }}>{it.from}</span>
                    <Icon d={icons.chev} size={12} color={C.neon} />
                    <span style={{ fontFamily: disp, fontWeight: 700, fontSize: 18, color: C.neon }}>{it.to}</span>
                    <span style={{ fontSize: 11, color: C.mute }}>{it.unit}</span>
                  </div>
                </div>
                <Spark values={it.spark} color={C.neon} w={58} h={26} />
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  // Parse an ideal-range string ('under 90', '40–60', '2–8') into bar positions.
  function rangePos(b) {
    const v = b.value, r = String(b.range);
    let lo, hi, bLo, bHi;
    const m = r.match(/([\d.]+)\s*[\u2013-]\s*([\d.]+)/);
    if (/under|below/i.test(r)) { const x = parseFloat(r.replace(/[^\d.]/g, '')); bLo = 0; bHi = x; lo = 0; hi = x * 1.7; }
    else if (/over|above/i.test(r)) { const x = parseFloat(r.replace(/[^\d.]/g, '')); bLo = x; bHi = x * 1.8; lo = 0; hi = x * 1.9; }
    else if (m) { bLo = parseFloat(m[1]); bHi = parseFloat(m[2]); const pad = (bHi - bLo) * 0.6; lo = Math.max(0, bLo - pad); hi = bHi + pad; }
    else { bLo = 0; bHi = v * 1.4; lo = 0; hi = v * 1.6; }
    const cl = (n, a = 0, z = 1) => Math.max(a, Math.min(z, n));
    return { pos: cl((v - lo) / (hi - lo || 1), 0.03, 0.97), bandStart: cl((bLo - lo) / (hi - lo || 1)), bandEnd: cl((bHi - lo) / (hi - lo || 1)) };
  }

  // Dashboard summary: how many markers sit in a healthy range + distribution bar.
  function StatusOverview({ items }) {
    const order = ['optimal', 'good', 'watch', 'low', 'high'];
    const counts = {}; order.forEach((k) => (counts[k] = 0));
    items.forEach((b) => { counts[b.status] = (counts[b.status] || 0) + 1; });
    const segs = order.filter((k) => counts[k] > 0);
    const inRange = counts.optimal + counts.good, total = items.length;
    return (
      <div style={{ background: C.card, border: `1px solid ${C.line}`, borderRadius: 22, padding: 18, marginBottom: 14 }}>
        <div style={{ display: 'flex', alignItems: 'baseline', gap: 9 }}>
          <span style={{ fontFamily: disp, fontWeight: 800, fontSize: 34, lineHeight: 1 }}>{inRange}<span style={{ fontSize: 18, color: C.mute, fontWeight: 700 }}>/{total}</span></span>
          <span style={{ fontSize: 13, color: C.mute, lineHeight: 1.3 }}>markers in a<br />healthy range</span>
        </div>
        <div style={{ display: 'flex', height: 10, borderRadius: 6, overflow: 'hidden', marginTop: 14, gap: 2 }}>
          {segs.map((k) => <div key={k} style={{ flex: counts[k], background: stat[k] }} />)}
        </div>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px 14px', marginTop: 12 }}>
          {segs.map((k) => (
            <span key={k} style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 11.5, color: C.mute }}>
              <span style={{ width: 8, height: 8, borderRadius: 4, background: stat[k] }} />{counts[k]} {statLabel[k]}
            </span>
          ))}
        </div>
      </div>
    );
  }

  // Compact dashboard cell: value + where it sits inside its ideal band.
  function MarkerRow({ b, onOpen }) {
    const p = rangePos(b), col = stat[b.status], hasForecast = !!H.forecasts[b.name];
    return (
      <div {...tapProps(onOpen, b.name)} style={{ background: C.card, border: `1px solid ${C.line}`, borderRadius: 16, padding: '13px 14px', cursor: 'pointer' }}>
        <div style={{ display: 'flex', alignItems: 'baseline', gap: 7 }}>
          <span style={{ width: 7, height: 7, borderRadius: 4, background: col, flexShrink: 0 }} />
          <span style={{ fontFamily: disp, fontWeight: 600, fontSize: 13.5, flex: 1, minWidth: 0, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{b.name}</span>
          {hasForecast && <Icon d={icons.zap} size={11} color={C.neon} />}
        </div>
        <div style={{ display: 'flex', alignItems: 'baseline', gap: 4, marginTop: 8 }}>
          <span style={{ fontFamily: disp, fontWeight: 700, fontSize: 22 }}>{b.value}</span>
          <span style={{ fontSize: 10.5, color: C.mute }}>{b.unit}</span>
        </div>
        <div style={{ position: 'relative', height: 10, borderRadius: 5, background: C.track, marginTop: 9 }}>
          <div style={{ position: 'absolute', left: `${p.bandStart * 100}%`, width: `${(p.bandEnd - p.bandStart) * 100}%`, top: 0, bottom: 0, background: stat.optimal, opacity: 0.3, borderRadius: 5 }} />
          <span style={{ position: 'absolute', left: `${p.pos * 100}%`, top: '50%', width: 12, height: 12, borderRadius: 6, background: col, border: `2px solid ${C.bg}`, transform: 'translate(-50%,-50%)' }} />
        </div>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginTop: 9 }}>
          <span style={{ fontSize: 11, fontWeight: 600, color: col }}>{statLabel[b.status]}</span>
          <span style={{ fontSize: 10, color: C.mute }}>ideal {b.range}</span>
        </div>
      </div>
    );
  }

  function Blood({ openDetail }) {
    const bm = H.biomarkers;
    const cats = [...new Set(bm.map((b) => b.cat))];
    const hasAttn = (c) => bm.some((m) => m.cat === c && (m.status === 'low' || m.status === 'high' || m.status === 'watch'));
    cats.sort((a, b) => (hasAttn(a) ? 0 : 1) - (hasAttn(b) ? 0 : 1));
    return (
      <div style={{ padding: '0 18px 24px' }}>
        <div style={{ fontFamily: disp, fontWeight: 700, fontSize: 30, letterSpacing: -0.8, marginTop: 16 }}>Your markers</div>
        <div style={{ fontSize: 13, color: C.mute, marginBottom: 16 }}>Drawn 14 Jun · next draw due ~14 Dec</div>

        <StatusOverview items={bm} />

        <div style={{ position: 'relative', borderRadius: 18, overflow: 'hidden', background: 'linear-gradient(150deg, rgba(93,255,155,0.2), rgba(93,255,155,0.03))', border: `1px solid ${C.line}`, padding: '14px 18px', marginBottom: 16, display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div>
            <div style={{ fontSize: 11, opacity: 0.7, fontWeight: 600, letterSpacing: 0.5 }}>BLOOD AGE</div>
            <div style={{ display: 'flex', alignItems: 'baseline', gap: 8, marginTop: 3 }}>
              <span style={{ fontFamily: disp, fontWeight: 800, fontSize: 36, lineHeight: 1, letterSpacing: -1 }}>{H.bloodAge}</span>
              <span style={{ fontSize: 12.5, color: C.neon, fontWeight: 600 }}>2 yrs younger</span>
            </div>
          </div>
          <Icon d={icons.heart} size={26} color={C.neon} />
        </div>

        <div style={{ fontSize: 12.5, color: C.mute, marginBottom: 14, display: 'flex', alignItems: 'center', gap: 6 }}>
          <Icon d={icons.zap} size={13} color={C.neon} /> Markers with a ⚡ forecast improve daily from your activity
        </div>

        {cats.map((cat) => (
          <div key={cat} style={{ marginBottom: 18 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 10 }}>
              <span style={{ fontFamily: disp, fontWeight: 700, fontSize: 13.5, color: C.mute, letterSpacing: 0.3, textTransform: 'uppercase' }}>{cat}</span>
              <span style={{ flex: 1, height: 1, background: C.line }} />
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
              {bm.filter((b) => b.cat === cat).map((b) => <MarkerRow key={b.name} b={b} onOpen={() => openDetail(b.name)} />)}
            </div>
          </div>
        ))}
      </div>
    );
  }

  const driverIcon = { rx: icons.pill, habit: icons.sun, activity: icons.dumbbell };

  function BiomarkerDetail({ name, back, go, openVitD }) {
    const b = H.biomarkers.find((x) => x.name === name);
    if (!b) return (
      <div style={{ padding: '0 18px 28px' }}>
        <button onClick={back} style={{ display: 'flex', alignItems: 'center', gap: 6, background: 'none', border: 'none', color: C.text, cursor: 'pointer', fontFamily: body, fontSize: 14, padding: '6px 0', marginTop: 6 }}>
          <Icon d={icons.back} size={20} /> Bloodwork
        </button>
        <div style={{ marginTop: 48, textAlign: 'center', color: C.mute, fontSize: 14 }}>That marker isn't available right now.</div>
      </div>
    );
    const f = H.forecasts[name];
    const levers = H.levers[name];
    const rx = H.prescriptions.find((p) => p.marker === name);
    // Confidence tier per the prediction model (see Biomarker Prediction deck).
    const CONF = { 'Vitamin D': 'pred', 'Triglycerides': 'pred', 'HbA1c': 'pred', 'Fasting Insulin': 'pred', 'ApoB': 'dir', 'hs-CRP': 'dir', 'Ferritin': 'dir', 'Vitamin B12': 'dir' };
    const TIER = { pred: ['Predicted', '#8bb8ff', 'Value + confidence band'], dir: ['Directional', '#ffcb5c', 'We flag the trend, not a number'], meas: ['Measured', '#5dff9b', 'Read by the band'] };
    return (
      <div style={{ padding: '0 18px 28px' }}>
        <button onClick={back} style={{ display: 'flex', alignItems: 'center', gap: 6, background: 'none', border: 'none', color: C.text, cursor: 'pointer', fontFamily: body, fontSize: 14, padding: '6px 0', marginTop: 6 }}>
          <Icon d={icons.back} size={20} /> Bloodwork
        </button>

        <div style={{ display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between', marginTop: 10 }}>
          <div>
            <div style={{ fontFamily: disp, fontWeight: 700, fontSize: 30, letterSpacing: -0.6 }}>{b.name}</div>
            <div style={{ fontSize: 13, color: C.mute, marginTop: 2 }}>{b.cat} · ideal {b.range}</div>
          </div>
          <div style={{ textAlign: 'right' }}>
            <span style={{ fontFamily: disp, fontWeight: 800, fontSize: 40, color: stat[b.status] }}>{b.value}</span>
            <div style={{ fontSize: 12, color: C.mute }}>{b.unit}</div>
          </div>
        </div>
        <span style={{ display: 'inline-block', marginTop: 12, fontSize: 12.5, fontWeight: 600, color: stat[b.status], background: `${stat[b.status]}1f`, padding: '5px 14px', borderRadius: 20 }}>{statLabel[b.status]}</span>

        {(() => {
          const tier = CONF[name] || (f ? 'pred' : 'dir');
          const [tl, tc, tsub] = TIER[tier];
          return (
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginTop: 14, padding: '10px 14px', background: C.card, border: `1px solid ${C.line}`, borderRadius: 16 }}>
              <span style={{ fontSize: 12, fontWeight: 600, color: tc, background: `${tc}22`, padding: '4px 11px', borderRadius: 20, whiteSpace: 'nowrap' }}>{tl}</span>
              <span style={{ fontSize: 12.5, color: C.mute, flex: 1 }}>{tsub}</span>
              {name === 'Vitamin D' && openVitD && (
                <span onClick={openVitD} style={{ fontSize: 12.5, fontWeight: 600, color: C.amber, cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 4, whiteSpace: 'nowrap' }}>
                  <Icon d={icons.sun} size={14} color={C.amber} /> Sun ›
                </span>
              )}
            </div>
          );
        })()}

        <div style={{ fontSize: 14.5, lineHeight: 1.6, color: C.text, marginTop: 16 }}>{b.plain}</div>

        {f && (
          <div style={{ marginTop: 20, background: C.card, border: `1px solid ${C.line}`, borderRadius: 24, padding: 20 }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <span style={{ fontFamily: disp, fontWeight: 700, fontSize: 17 }}>Your forecast</span>
              <span style={{ fontSize: 12, color: C.neon, fontWeight: 600, background: 'rgba(93,255,155,0.14)', padding: '4px 10px', borderRadius: 20 }}>{f.eta} to optimal</span>
            </div>
            <div style={{ marginTop: 14 }}>
              <ForecastChart past={f.past} projected={f.projected} band={f.band} />
            </div>
            <div style={{ fontSize: 12.5, color: C.mute, marginTop: 6, lineHeight: 1.5 }}>
              Dashed line is projected from your routine + plan. Solid line is real blood draws.
            </div>
            <div style={{ marginTop: 16, paddingTop: 16, borderTop: `1px solid ${C.line}` }}>
              <div style={{ fontSize: 12.5, color: C.mute, fontWeight: 600, letterSpacing: 0.3, marginBottom: 10 }}>WHAT'S MOVING THIS</div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                {f.drivers.map((d, i) => (
                  <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                    <div style={{ width: 34, height: 34, borderRadius: 10, background: 'rgba(93,255,155,0.12)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                      <Icon d={driverIcon[d.kind]} size={17} color={C.neon} />
                    </div>
                    <span style={{ flex: 1, fontSize: 14 }}>{d.label}</span>
                    <span style={{ fontFamily: disp, fontWeight: 700, fontSize: 14, color: C.neon }}>{d.impact}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {!f && levers && (
          <div style={{ marginTop: 20, background: C.card, border: `1px solid ${C.line}`, borderRadius: 24, padding: 20 }}>
            <div style={{ fontFamily: disp, fontWeight: 700, fontSize: 17 }}>What moves this marker</div>
            <div style={{ fontSize: 12.5, color: C.mute, marginTop: 4, marginBottom: 14 }}>You're in range. Here's how to keep it there.</div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {levers.map((l, i) => (
                <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <span style={{ color: l.dir === 'down' ? C.neon : C.coral, transform: l.dir === 'down' ? 'none' : 'rotate(180deg)', display: 'inline-flex' }}>
                    <Icon d="M12 5v14M6 13l6 6 6-6" size={15} sw={2} />
                  </span>
                  <span style={{ flex: 1, fontSize: 14 }}>{l.label}</span>
                  <span style={{ fontSize: 11.5, color: C.mute }}>{l.dir === 'down' ? 'lowers' : 'raises'}</span>
                </div>
              ))}
            </div>
          </div>
        )}

        {rx && (
          <div {...tapProps(() => go('plan'), 'View prescription in plan')} style={{ marginTop: 12, background: C.card, border: `1px solid ${C.line}`, borderRadius: 22, padding: 16, display: 'flex', alignItems: 'center', gap: 12, cursor: 'pointer' }}>
            <div style={{ width: 38, height: 38, borderRadius: 12, background: 'rgba(93,255,155,0.12)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <Icon d={icons.pill} size={19} color={C.neon} />
            </div>
            <div style={{ flex: 1 }}>
              <div style={{ fontSize: 14, fontWeight: 600 }}>{rx.drug} · {rx.dose}</div>
              <div style={{ fontSize: 12, color: C.mute, marginTop: 1 }}>Prescribed by {rx.doctor} · in your plan</div>
            </div>
            <Icon d={icons.chev} size={16} color={C.mute} />
          </div>
        )}
      </div>
    );
  }

  Object.assign(window, { NuvoHome: Home, NuvoBlood: Blood, NuvoBiomarkerDetail: BiomarkerDetail });
})();

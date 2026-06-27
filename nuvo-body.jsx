/* Nuvo — Body dashboard. The band's full read: Strain · Recovery · Stress ·
   HR zones · fitness metrics. Strain/stress computed live by engine/strain.js. */
(function () {
  const H = window.HEALTH;
  const { C, disp, body, icons, Icon, LineChart, theme } = window.NV;
  const STRAIN_COL = '#5db0ff';
  const ZONE_DESC = { 1: 'Recovery & warm-up.', 2: 'Fat-burning endurance.', 3: 'Aerobic base building.', 4: 'Threshold, raises your ceiling.', 5: 'Peak power, short bursts.' };

  const recColor = (v) => (v >= 67 ? C.neon : v >= 34 ? C.amber : C.coral);

  // 270° dial — animated count-up + arc grow, with an optional target band marked.
  function ArcGauge({ value, max = 100, color, band, size = 124, unit, pct }) {
    const shown = window.NV.useCountUp(value, 950);
    const stroke = 12, r = (size - stroke) / 2 - 1, cx = size / 2, cy = size / 2;
    const START = 135, SWEEP = 270, rad = (d) => d * Math.PI / 180;
    const pt = (f) => { const a = rad(START + f * SWEEP); return [cx + r * Math.cos(a), cy + r * Math.sin(a)]; };
    const arc = (f0, f1) => { const [x0, y0] = pt(f0), [x1, y1] = pt(f1); const large = (f1 - f0) * SWEEP > 180 ? 1 : 0; return `M ${x0.toFixed(1)} ${y0.toFixed(1)} A ${r} ${r} 0 ${large} 1 ${x1.toFixed(1)} ${y1.toFixed(1)}`; };
    const frac = Math.max(0, Math.min(1, shown / max)), [mxp, myp] = pt(frac);
    return (
      <div style={{ position: 'relative', width: size, height: size }}>
        <svg width={size} height={size} style={{ display: 'block' }}>
          <path d={arc(0, 1)} fill="none" stroke={C.track} strokeWidth={stroke} strokeLinecap="round" />
          {band && <path d={arc(band.lo / max, band.hi / max)} fill="none" stroke={color} strokeOpacity="0.3" strokeWidth={stroke} strokeLinecap="round" />}
          {frac > 0.004 && <path d={arc(0, frac)} fill="none" stroke={color} strokeWidth={stroke} strokeLinecap="round" />}
          {frac > 0.004 && <circle cx={mxp} cy={myp} r={stroke / 2 + 1.5} fill={color} stroke={C.bg} strokeWidth="2.5" />}
        </svg>
        <div style={{ position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' }}>
          <div style={{ fontFamily: disp, fontWeight: 800, fontSize: 34, color, lineHeight: 1 }}>{shown}{pct && <span style={{ fontSize: 17 }}>%</span>}</div>
          {unit && <div style={{ fontSize: 10.5, color: C.mute, marginTop: 3 }}>{unit}</div>}
        </div>
      </div>
    );
  }

  // Circular progress ring with centered content.
  function Ring({ value, max = 100, size = 120, stroke = 11, color = C.neon, children }) {
    const r = (size - stroke) / 2, c = 2 * Math.PI * r, frac = Math.max(0, Math.min(1, value / max));
    const reduced = window.NV.useReduced();
    const [grown, setGrown] = React.useState(reduced);
    React.useEffect(() => { if (reduced) { setGrown(true); return; } const t = requestAnimationFrame(() => setGrown(true)); return () => cancelAnimationFrame(t); }, [reduced]);
    return (
      <div style={{ position: 'relative', width: size, height: size, flexShrink: 0 }}>
        <svg width={size} height={size} style={{ transform: 'rotate(-90deg)' }}>
          <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={C.track} strokeWidth={stroke} />
          <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={color} strokeWidth={stroke} strokeLinecap="round" strokeDasharray={c} strokeDashoffset={grown ? c * (1 - frac) : c} style={{ transition: 'stroke-dashoffset 1.1s cubic-bezier(.2,.8,.25,1)' }} />
        </svg>
        <div style={{ position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' }}>{children}</div>
      </div>
    );
  }

  // 0–21 strain gauge: a half-arc with the recovery-matched target band marked.
  function StrainGauge({ value, target, size = 120 }) {
    const shown = window.NV.useCountUp(value, 950);
    const cx = size / 2, cy = size / 2, r = (size - 14) / 2, max = 100;
    const a0 = Math.PI, a1 = 2 * Math.PI;                 // top semicircle, left→right
    const pt = (frac) => { const a = a0 + frac * (a1 - a0); return [cx + r * Math.cos(a), cy + r * Math.sin(a)]; };
    const arc = (f0, f1) => { const [x0, y0] = pt(f0), [x1, y1] = pt(f1); return `M ${x0} ${y0} A ${r} ${r} 0 0 1 ${x1} ${y1}`; };
    const frac = Math.max(0, Math.min(1, shown / max));
    const tl = target.lo / max, th = target.hi / max;
    return (
      <div style={{ position: 'relative', width: size, height: size / 2 + 18, flexShrink: 0 }}>
        <svg width={size} height={size / 2 + 18} viewBox={`0 0 ${size} ${size / 2 + 18}`}>
          <path d={arc(0, 1)} fill="none" stroke={C.track} strokeWidth="11" strokeLinecap="round" />
          <path d={arc(tl, th)} fill="none" stroke={`${C.neon}66`} strokeWidth="11" strokeLinecap="round" />
          <path d={arc(0, Math.max(0.001, frac))} fill="none" stroke={STRAIN_COL} strokeWidth="11" strokeLinecap="round" />
          <circle cx={pt(frac)[0]} cy={pt(frac)[1]} r="6.5" fill={STRAIN_COL} stroke={C.bg} strokeWidth="2.5" />
        </svg>
        <div style={{ position: 'absolute', left: 0, right: 0, bottom: 0, textAlign: 'center' }}>
          <div style={{ fontFamily: disp, fontWeight: 800, fontSize: 34, lineHeight: 1, color: STRAIN_COL }}>{shown}</div>
          <div style={{ fontSize: 10.5, color: C.mute, marginTop: 1 }}>of 100</div>
        </div>
      </div>
    );
  }

  const Card = ({ children, pad = 18, id, onClick }) => (
    <div id={id} onClick={onClick} style={{ background: C.card, border: `1px solid ${C.line}`, borderRadius: 24, padding: pad, marginTop: 12, cursor: onClick ? 'pointer' : 'default' }}>{children}</div>
  );
  const SecTitle = ({ children, right }) => (
    <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', marginBottom: 12 }}>
      <span style={{ fontFamily: disp, fontWeight: 700, fontSize: 16 }}>{children}</span>{right}
    </div>
  );

  function StatTile({ icon, label, value, unit, sub, color = C.neon, onClick }) {
    return (
      <div onClick={onClick} style={{ background: C.card, border: `1px solid ${C.line}`, borderRadius: 18, padding: 14, cursor: onClick ? 'pointer' : 'default' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
          <Icon d={icon} size={14} color={color} /><span style={{ fontSize: 12, color: C.mute }}>{label}</span>
        </div>
        <div style={{ display: 'flex', alignItems: 'baseline', gap: 3, marginTop: 8 }}>
          <span style={{ fontFamily: disp, fontWeight: 700, fontSize: 22 }}>{value}</span>
          {unit && <span style={{ fontSize: 11, color: C.mute }}>{unit}</span>}
        </div>
        {sub && <div style={{ fontSize: 11, color: C.mute, marginTop: 2 }}>{sub}</div>}
      </div>
    );
  }

  // Weekly strain bars (0–21) with the recovery line overlaid (0–100%).
  function StrainVsRecovery({ data }) {
    const W = 330, Ht = 130, padB = 18, padT = 8, bw = W / data.length;
    const sY = (s) => padT + (1 - s / 100) * (Ht - padT - padB);
    const rY = (rv) => padT + (1 - rv / 100) * (Ht - padT - padB);
    const line = data.map((d, i) => `${i === 0 ? 'M' : 'L'} ${(i * bw + bw / 2).toFixed(1)} ${rY(d.recovery).toFixed(1)}`).join(' ');
    const [act, setAct] = React.useState(data.length - 1);
    const pick = (e) => { const r = e.currentTarget.getBoundingClientRect(); const px = ((e.touches ? e.touches[0].clientX : e.clientX) - r.left) / r.width * W; setAct(Math.max(0, Math.min(data.length - 1, Math.floor(px / bw)))); };
    const ad = data[act];
    return (
      <div style={{ position: 'relative', userSelect: 'none', touchAction: 'none' }}>
        <div style={{ position: 'absolute', top: 0, left: `${(act * bw + bw / 2) / W * 100}%`, transform: 'translateX(-50%)', background: C.cardSolid || '#0c1c14', border: `1px solid ${C.line}`, borderRadius: 10, padding: '6px 10px', fontSize: 11, whiteSpace: 'nowrap', pointerEvents: 'none', zIndex: 2, boxShadow: '0 6px 18px rgba(0,0,0,0.4)' }}>
          <span style={{ color: STRAIN_COL, fontWeight: 700 }}>Push {ad.strain}</span> · <span style={{ color: C.neon, fontWeight: 700 }}>Prime {ad.recovery}%</span>
        </div>
        <svg viewBox={`0 0 ${W} ${Ht}`} width="100%" style={{ display: 'block', marginTop: 22, cursor: 'pointer' }} onPointerDown={pick} onPointerMove={(e) => { if (e.buttons || e.pressure) pick(e); }} onTouchStart={pick} onTouchMove={pick}>
          {data.map((d, i) => {
            const x = i * bw + bw / 2, h = (Ht - padB) - sY(d.strain);
            return <rect key={i} x={x - 11} y={sY(d.strain)} width="22" height={Math.max(2, h)} rx="5" fill={STRAIN_COL} opacity={i === act ? 1 : 0.32} stroke={i === act ? C.text : 'none'} strokeWidth={i === act ? 1.4 : 0} />;
          })}
          <path d={line} fill="none" stroke={C.neon} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
          {data.map((d, i) => <circle key={i} cx={i * bw + bw / 2} cy={rY(d.recovery)} r={i === act ? 4.5 : 3} fill={C.neon} stroke={i === act ? C.bg : 'none'} strokeWidth={i === act ? 2 : 0} />)}
          {data.map((d, i) => <text key={i} x={i * bw + bw / 2} y={Ht - 4} fontSize="10" fill={i === act ? C.text : C.mute} fontWeight={i === act ? 700 : 400} textAnchor="middle" fontFamily={body}>{d.d}</text>)}
        </svg>
      </div>
    );
  }

  // Stress heat-ribbon: one cell per hour, colour = autonomic load (green→red).
  // Deliberately distinct from the heart-rate line so the two never read alike.
  function StressHeatmap({ series }) {
    const heat = (s) => `hsl(${Math.round(150 - Math.max(0, Math.min(100, s)) / 100 * 138)}, 68%, ${theme.mode === 'light' ? 46 : 56}%)`;
    return (
      <div>
        <div style={{ display: 'flex', gap: 3 }}>
          {series.map((s, i) => (
            <div key={i} style={{ flex: 1, height: 36, borderRadius: 5, background: heat(s), opacity: 0.94, border: i === series.length - 1 ? `2px solid ${C.text}` : 'none', boxSizing: 'border-box' }} />
          ))}
        </div>
        <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 7 }}>
          {['12a', '6a', '12p', '6p', 'now'].map((l) => <span key={l} style={{ fontSize: 10.5, color: C.mute }}>{l}</span>)}
        </div>
      </div>
    );
  }

  // Respectful, non-alarming stress vocabulary keyed to the 0–100 load.
  const STRESS_ZONES = [
    { max: 16,  word: 'Deeply calm', sub: 'Your nervous system is fully at rest.', color: C.neon,   key: 'serene' },
    { max: 36,  word: 'Calm',        sub: 'Relaxed and steady, a good place to be.', color: C.neon,   key: 'calm' },
    { max: 56,  word: 'Balanced',    sub: 'Alert and engaged, well within your range.', color: C.amber,  key: 'balanced' },
    { max: 76,  word: 'Engaged',     sub: 'Running warm. Ride it, then make room to recover.', color: '#ffb35c', key: 'engaged' },
    { max: 101, word: 'Stretched',   sub: 'A high-load stretch. Some calm would serve you well.', color: C.coral,  key: 'stretched' },
  ];
  const stressZone = (s) => STRESS_ZONES.find((z) => s < z.max) || STRESS_ZONES[STRESS_ZONES.length - 1];

  function Body({ go, openMetric }) {
    const b = H.body, m = b.metrics;
    const rec = H.readiness, sleep = H.sleepScore;
    const zones = b.zones, totalZ = Object.values(zones.weekMins).reduce((a, x) => a + x, 0);
    const z45 = zones.weekMins[4] + zones.weekMins[5], z123 = zones.weekMins[1] + zones.weekMins[2] + zones.weekMins[3];
    const stressCol = b.stress.band === 'calm' ? C.neon : b.stress.band === 'balanced' ? C.amber : C.coral;
    const sz = stressZone(b.stress.now);
    const modalApi = React.useContext(window.NV.ModalCtx);
    const openStress = () => modalApi && modalApi.open(<window.NuvoBodySheets.Stress stress={b.stress} zone={sz} hrv={m.hrv} onClose={() => modalApi.close()} />);
    const openPush = () => modalApi && modalApi.open(<window.NuvoBodySheets.Push strain={b.strain} onClose={() => modalApi.close()} />);
    const openPrime = () => modalApi && modalApi.open(<window.NuvoBodySheets.Prime value={rec} drivers={(H.metrics.recovery && H.metrics.recovery.drivers) || []} onClose={() => modalApi.close()} />);
    const [zoneSel, setZoneSel] = React.useState(null);
    const jump = (e, id) => { const sc = e.currentTarget.closest('.nv-scroll'); const el = sc && sc.querySelector('#' + id); if (sc && el) sc.scrollTo({ top: el.offsetTop - 8, behavior: 'smooth' }); };
    const route = { hr: 'hr', sleep: 'sleep', steps: 'steps' };

    return (
      <div style={{ padding: '0 18px 28px' }}>
        <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', marginTop: 14 }}>
          <div style={{ fontFamily: disp, fontWeight: 700, fontSize: 30, letterSpacing: -0.7 }}>Body</div>
          <div style={{ fontSize: 12.5, color: C.mute }}>{H.date}</div>
        </div>

        {/* Push · Prime — today’s body */}
        <div style={{ position: 'relative', marginTop: 14, borderRadius: 28, overflow: 'hidden', background: 'linear-gradient(150deg, rgba(93,176,255,0.14), rgba(93,255,155,0.05))', border: `1px solid ${C.line}`, padding: '24px 16px 20px' }}>
          <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-around', gap: 6 }}>
            <button onClick={openPush} aria-label="Push detail" style={{ flex: 1, background: 'none', border: 'none', cursor: 'pointer', fontFamily: 'inherit', color: 'inherit', padding: 0, display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
              <ArcGauge value={b.strain.today} max={100} color={STRAIN_COL} band={b.strain.target} unit="of 100" />
              <div style={{ fontSize: 13, color: C.text, fontWeight: 600, marginTop: 12, display: 'flex', alignItems: 'center', gap: 5 }}>Push <Icon d={icons.chev} size={13} color={C.mute} /></div>
              <div style={{ fontSize: 11, color: STRAIN_COL, marginTop: 2 }}>target {b.strain.target.lo}–{b.strain.target.hi}</div>
            </button>
            <div style={{ width: 1, alignSelf: 'stretch', background: C.line, margin: '10px 2px' }} />
            <button onClick={openPrime} aria-label="Prime detail" style={{ flex: 1, background: 'none', border: 'none', cursor: 'pointer', fontFamily: 'inherit', color: 'inherit', padding: 0, display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
              <ArcGauge value={rec} max={100} color={recColor(rec)} pct unit="primed" />
              <div style={{ fontSize: 13, color: C.text, fontWeight: 600, marginTop: 12, display: 'flex', alignItems: 'center', gap: 5 }}>Prime <Icon d={icons.chev} size={13} color={C.mute} /></div>
              <div style={{ fontSize: 11, color: recColor(rec), marginTop: 2 }}>{rec >= 67 ? 'ready to push' : rec >= 34 ? 'go moderate' : 'easy day'}</div>
            </button>
          </div>
        </div>

        {/* exertion detail */}
        <Card id="sec-strain">
          <SecTitle right={<span style={{ fontSize: 11.5, color: STRAIN_COL, fontWeight: 600 }}>{b.strain.label}</span>}>Push vs prime</SecTitle>
          <StrainVsRecovery data={b.strain.vsRecovery} />
          <div style={{ display: 'flex', gap: 16, marginTop: 8, fontSize: 11.5, color: C.mute }}>
            <span style={{ display: 'flex', alignItems: 'center', gap: 6 }}><span style={{ width: 10, height: 10, borderRadius: 3, background: STRAIN_COL }} />Push (0–100)</span>
            <span style={{ display: 'flex', alignItems: 'center', gap: 6 }}><span style={{ width: 10, height: 3, borderRadius: 2, background: C.neon }} />Prime (%)</span>
          </div>
        </Card>

        {/* stress monitor — tap to expand into the scale */}
        <Card id="sec-stress" onClick={openStress}>
          <SecTitle right={<span style={{ display: 'flex', alignItems: 'center', gap: 7 }}><span style={{ fontFamily: disp, fontWeight: 700, fontSize: 15, color: sz.color }}>{sz.word}</span><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke={C.mute} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/></svg></span>}>Stress monitor</SecTitle>
          <div style={{ display: 'flex', alignItems: 'baseline', gap: 8 }}>
            <span style={{ fontFamily: disp, fontWeight: 800, fontSize: 40, color: sz.color }}>{b.stress.now}</span>
            <span style={{ fontSize: 13, color: C.mute }}>now · avg {b.stress.avg} today</span>
          </div>
          <div style={{ marginTop: 12 }}><StressHeatmap series={b.stress.series} /></div>
          <div style={{ display: 'flex', gap: 4, marginTop: 14, height: 8, borderRadius: 4, overflow: 'hidden' }}>
            <div style={{ flex: b.stress.split.calm, background: C.neon }} />
            <div style={{ flex: b.stress.split.balanced, background: C.amber }} />
            <div style={{ flex: b.stress.split.stressed, background: C.coral }} />
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 8, fontSize: 11.5, color: C.mute }}>
            <span>{b.stress.split.calm}% calm</span><span>{b.stress.split.balanced}% balanced</span><span>{b.stress.split.stressed}% stretched</span>
          </div>
        </Card>

        {/* HR zones */}
        <Card id="sec-zones">
          <SecTitle right={<span style={{ fontSize: 11.5, color: C.mute }}>this week</span>}>Heart-rate zones</SecTitle>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 9 }}>
            {zones.bounds.map((z) => {
              const mins = zones.weekMins[z.z], pct = Math.round(mins / totalZ * 100);
              const on = zoneSel === z.z;
              return (
                <button key={z.z} onClick={() => setZoneSel(on ? null : z.z)} style={{ background: on ? (theme.mode === 'light' ? 'rgba(20,32,26,0.04)' : 'rgba(255,255,255,0.04)') : 'none', border: 'none', borderRadius: 12, padding: on ? 8 : '4px 8px', margin: on ? '-4px 0' : 0, cursor: 'pointer', fontFamily: 'inherit', color: 'inherit', textAlign: 'left', width: '100%' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 11 }}>
                    <span style={{ width: 58, fontSize: 11.5, color: on ? z.color : C.mute, fontWeight: on ? 700 : 400 }}>Z{z.z} · {z.name}</span>
                    <div style={{ flex: 1, height: 9, background: C.track, borderRadius: 5, overflow: 'hidden' }}>
                      <div style={{ width: Math.max(3, pct) + '%', height: '100%', background: z.color, borderRadius: 5, boxShadow: on ? `0 0 8px ${z.color}` : 'none' }} />
                    </div>
                    <span style={{ fontFamily: disp, fontWeight: 600, fontSize: 12.5, minWidth: 52, textAlign: 'right' }}>{Math.floor(mins / 60)}h {mins % 60}m</span>
                  </div>
                  {on && (
                    <div style={{ display: 'flex', gap: 14, marginTop: 9, paddingLeft: 2, fontSize: 11.5, color: C.mute }}>
                      <span><b style={{ color: z.color }}>{z.range}</b> bpm</span><span>{pct}% of week</span><span style={{ flex: 1 }}>{ZONE_DESC[z.z]}</span>
                    </div>
                  )}
                </button>
              );
            })}
          </div>
          <div style={{ display: 'flex', gap: 10, marginTop: 14 }}>
            <div style={{ flex: 1, background: theme.mode === 'light' ? 'rgba(20,32,26,0.04)' : 'rgba(255,255,255,0.04)', borderRadius: 14, padding: '11px 13px' }}>
              <div style={{ fontSize: 11.5, color: C.mute }}>Zones 1–3 · easy</div>
              <div style={{ fontFamily: disp, fontWeight: 700, fontSize: 17 }}>{Math.floor(z123 / 60)}h {z123 % 60}m</div>
            </div>
            <div style={{ flex: 1, background: theme.mode === 'light' ? 'rgba(20,32,26,0.04)' : 'rgba(255,255,255,0.04)', borderRadius: 14, padding: '11px 13px' }}>
              <div style={{ fontSize: 11.5, color: C.mute }}>Zones 4–5 · hard</div>
              <div style={{ fontFamily: disp, fontWeight: 700, fontSize: 17, color: C.amber }}>{Math.floor(z45 / 60)}h {z45 % 60}m</div>
            </div>
          </div>
        </Card>

        {/* fitness metric grid */}
        <div id="sec-fitness" style={{ fontFamily: disp, fontWeight: 700, fontSize: 16, marginTop: 22, marginBottom: 4 }}>Today&rsquo;s metrics</div>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, marginTop: 8 }}>
          <StatTile icon={icons.pulse} label="Resting HR" value={m.rhr} unit="bpm" sub="2 below baseline" onClick={() => openMetric('hr')} />
          <StatTile icon={icons.heart} label="HRV" value={m.hrv} unit="ms" sub="above baseline" onClick={() => openMetric('hr')} />
          <StatTile icon={icons.lungs} label="VO₂ max" value={m.vo2max} unit="ml/kg" sub={m.vo2Label} color={C.neon} />
          <StatTile icon={icons.flame} label="Calories" value={m.calories.total.toLocaleString()} unit="kcal" sub={`${m.calories.active} active`} color={C.coral} />
          <StatTile icon={icons.dumbbell} label="Strength time" value={`${Math.floor(m.strengthMin / 60)}h ${m.strengthMin % 60}m`} sub="this week" onClick={() => go('train')} />
          <StatTile icon={icons.gauge} label="HR availability" value={m.hrAvailability} unit="%" sub="band coverage" color={C.neon} />
        </div>

        {/* discover more */}
        <div style={{ fontFamily: disp, fontWeight: 700, fontSize: 16, marginTop: 24, marginBottom: 10 }}>Discover more</div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          {b.discover.map((d) => (
            <div key={d.key} onClick={(e) => { if (route[d.key]) openMetric(route[d.key]); else jump(e, 'sec-' + d.key); }}
              style={{ background: C.card, border: `1px solid ${C.line}`, borderRadius: 18, padding: '14px 16px', display: 'flex', alignItems: 'center', gap: 13, cursor: 'pointer' }}>
              <div style={{ width: 38, height: 38, borderRadius: 11, background: 'rgba(93,255,155,0.12)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                <Icon d={icons[d.icon]} size={18} color={C.neon} />
              </div>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontFamily: disp, fontWeight: 600, fontSize: 14.5 }}>{d.title}</div>
                <div style={{ fontSize: 12, color: C.mute, marginTop: 1 }}>{d.sub}</div>
              </div>
              <Icon d={icons.chev} size={16} color={C.mute} />
            </div>
          ))}
        </div>
      </div>
    );
  }

  window.NuvoBody = Body;
})();

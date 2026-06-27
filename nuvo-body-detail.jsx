/* Nuvo — Body detail sheets. Tap any Body metric to open an in-depth bottom
   sheet: Push, Prime, and Stress. Slides up over a dimmed screen.
   Rendered at frame level via window.NV.ModalCtx (see shell). */
(function () {
  const { C, disp, body, icons, Icon, theme, useReduced } = window.NV;
  const H = window.HEALTH;
  const tileBg = theme.mode === 'light' ? 'rgba(20,32,26,0.05)' : 'rgba(255,255,255,0.05)';

  // ---- Generic bottom sheet ------------------------------------------------
  function Sheet({ title, accent, onClose, children }) {
    const reduced = useReduced();
    return (
      <div style={{ position: 'absolute', inset: 0, zIndex: 46, display: 'flex', flexDirection: 'column', justifyContent: 'flex-end' }}>
        <div onClick={onClose} style={{ position: 'absolute', inset: 0, background: 'rgba(2,8,5,0.62)', backdropFilter: 'blur(7px)', WebkitBackdropFilter: 'blur(7px)', animation: reduced ? 'none' : 'nvfade .28s ease both' }} />
        <div style={{ position: 'relative', background: theme.mode === 'light' ? '#fbfdfb' : (C.cardSolid || '#0a1810'), borderTopLeftRadius: 28, borderTopRightRadius: 28, border: `1px solid ${C.line}`, borderBottom: 'none', maxHeight: '93%', display: 'flex', flexDirection: 'column', boxShadow: '0 -20px 50px rgba(0,0,0,0.5)', animation: reduced ? 'none' : 'nvsheet .44s cubic-bezier(.16,.84,.28,1) both' }}>
          <div style={{ display: 'flex', justifyContent: 'center', paddingTop: 10 }}><div style={{ width: 38, height: 4, borderRadius: 2, background: C.line }} /></div>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '8px 20px 6px' }}>
            <span style={{ fontFamily: disp, fontWeight: 700, fontSize: 17, color: accent || C.text }}>{title}</span>
            <button onClick={onClose} aria-label="Close" style={{ background: tileBg, border: 'none', borderRadius: 20, width: 30, height: 30, display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer' }}><Icon d="M6 6l12 12M18 6L6 18" size={17} color={C.mute} /></button>
          </div>
          <div className="nv-scroll" style={{ overflowY: 'auto', padding: '8px 20px 26px' }}>{children}</div>
        </div>
      </div>
    );
  }

  // ---- Shared: a 0–100 position scale with an animated marker --------------
  function Scale({ value, segs, animate, color }) {
    const pos = Math.max(3, Math.min(97, value));
    return (
      <div>
        <div style={{ position: 'relative', height: 30 }}>
          <div style={{ position: 'absolute', left: (animate ? pos : 0) + '%', transform: 'translateX(-50%)', transition: 'left 1s cubic-bezier(.2,.7,.2,1)', textAlign: 'center' }}>
            <div style={{ fontFamily: disp, fontWeight: 800, fontSize: 17, color, lineHeight: 1 }}>{value}</div>
            <div style={{ width: 0, height: 0, borderLeft: '5px solid transparent', borderRight: '5px solid transparent', borderTop: `6px solid ${color}`, margin: '4px auto 0' }} />
          </div>
        </div>
        <div style={{ display: 'flex', gap: 3, height: 10 }}>
          {segs.map((s, i) => <div key={i} style={{ flex: s.w, background: s.c, borderRadius: 4, opacity: 0.9 }} />)}
        </div>
        <div style={{ display: 'flex', gap: 3, marginTop: 6 }}>
          {segs.map((s, i) => <div key={i} style={{ flex: s.w, fontSize: 9.5, color: C.mute, textAlign: 'center' }}>{s.label}</div>)}
        </div>
      </div>
    );
  }

  // ---- Shared: interactive area chart — scrub to read any point ------------
  function ScrubArea({ values, color, height = 96, xLabels, format, peakHint }) {
    const W = 320, padT = 18, padB = 4;
    const max = Math.max(100, ...values), min = 0;
    const [idx, setIdx] = React.useState(values.length - 1);
    const reduced = useReduced();
    const [grown, setGrown] = React.useState(reduced);
    React.useEffect(() => { if (reduced) { setGrown(true); return; } const r = requestAnimationFrame(() => setGrown(true)); return () => cancelAnimationFrame(r); }, [reduced]);
    const x = (i) => (i / (values.length - 1)) * W;
    const y = (v) => padT + (1 - (v - min) / (max - min)) * (height - padT - padB);
    const line = values.map((v, i) => `${i === 0 ? 'M' : 'L'} ${x(i).toFixed(1)} ${y(v).toFixed(1)}`).join(' ');
    const area = `${line} L ${W} ${height - padB} L 0 ${height - padB} Z`;
    const onMove = (e) => {
      const r = e.currentTarget.getBoundingClientRect();
      const px = ((e.touches ? e.touches[0].clientX : e.clientX) - r.left) / r.width * W;
      setIdx(Math.max(0, Math.min(values.length - 1, Math.round(px / W * (values.length - 1)))));
    };
    const peak = values.indexOf(Math.max(...values));
    return (
      <div style={{ position: 'relative', userSelect: 'none', touchAction: 'none' }}>
        <svg viewBox={`0 0 ${W} ${height}`} width="100%" style={{ display: 'block', cursor: 'pointer' }}
          onPointerDown={onMove} onPointerMove={(e) => { if (e.buttons || e.pressure) onMove(e); }} onTouchStart={onMove} onTouchMove={onMove}>
          <defs><linearGradient id="scrubg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={color} stopOpacity="0.35" /><stop offset="1" stopColor={color} stopOpacity="0" /></linearGradient></defs>
          <path d={area} fill="url(#scrubg)" opacity={grown ? 1 : 0} style={{ transition: 'opacity .5s ease' }} />
          <path d={line} fill="none" stroke={color} strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" strokeDasharray={grown ? 'none' : 1000} strokeDashoffset={grown ? 0 : 1000} style={{ transition: 'stroke-dashoffset .9s ease' }} />
          {peakHint && <circle cx={x(peak)} cy={y(values[peak])} r="3.2" fill={color} opacity="0.6" />}
          <line x1={x(idx)} y1={padT - 6} x2={x(idx)} y2={height - padB} stroke={C.text} strokeWidth="1" opacity="0.35" />
          <circle cx={x(idx)} cy={y(values[idx])} r="5.5" fill={color} stroke={theme.mode === 'light' ? '#fff' : C.bg} strokeWidth="2.5" />
        </svg>
        <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 6, fontSize: 10, color: C.mute }}>
          {(xLabels || []).map((l, i) => <span key={i}>{l}</span>)}
        </div>
        <div style={{ marginTop: 10, textAlign: 'center', fontSize: 13, color: C.text }}>{format(idx, values[idx])}</div>
      </div>
    );
  }

  // ---- Stress sheet --------------------------------------------------------
  function StressSheet({ stress, zone, hrv, onClose }) {
    const reduced = useReduced();
    const [anim, setAnim] = React.useState(reduced);
    React.useEffect(() => { if (reduced) { setAnim(true); return; } const r = requestAnimationFrame(() => setAnim(true)); return () => cancelAnimationFrame(r); }, [reduced]);
    const serene = zone.key === 'serene';
    const segs = [{ w: 36, c: C.neon, label: 'Calm' }, { w: 20, c: C.amber, label: 'Balanced' }, { w: 20, c: '#ffb35c', label: 'Engaged' }, { w: 24, c: C.coral, label: 'Stretched' }];
    return (
      <Sheet title="Stress monitor" accent={zone.color} onClose={onClose}>
        <div style={{ textAlign: 'center', marginTop: 6 }}>
          <div style={{ position: 'relative', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', minHeight: 46 }}>
            {serene && !reduced && <span aria-hidden="true" style={{ position: 'absolute', width: 96, height: 96, borderRadius: 48, border: `2px solid ${zone.color}`, opacity: 0.5, animation: 'nvbreath 2.8s ease-in-out infinite' }} />}
            <div style={{ fontFamily: disp, fontWeight: 800, fontSize: 36, letterSpacing: -0.6, color: zone.color, position: 'relative', animation: reduced ? 'none' : 'nvword .6s cubic-bezier(.2,.8,.25,1) both' }}>{zone.word}</div>
          </div>
          <div style={{ fontSize: 13.5, color: C.mute, marginTop: 8, lineHeight: 1.45, padding: '0 10px' }}>{zone.sub}</div>
        </div>
        <div style={{ display: 'flex', gap: 10, marginTop: 18 }}>
          <div style={{ flex: 1, background: tileBg, borderRadius: 16, padding: '13px 14px', textAlign: 'center' }}>
            <div style={{ fontFamily: disp, fontWeight: 800, fontSize: 26, color: zone.color }}>{stress.now}</div>
            <div style={{ fontSize: 11, color: C.mute, marginTop: 3 }}>Stress load · now</div>
          </div>
          <div style={{ flex: 1, background: tileBg, borderRadius: 16, padding: '13px 14px', textAlign: 'center' }}>
            <div style={{ fontFamily: disp, fontWeight: 800, fontSize: 26, color: C.neon }}>{hrv}<span style={{ fontSize: 12, color: C.mute, fontWeight: 600 }}> ms</span></div>
            <div style={{ fontSize: 11, color: C.mute, marginTop: 3 }}>Recovery responder</div>
          </div>
        </div>
        <div style={{ marginTop: 20, fontSize: 11.5, color: C.mute, marginBottom: 12 }}>Where you sit right now</div>
        <Scale value={stress.now} segs={segs} animate={anim} color={zone.color} />
        <div style={{ marginTop: 22, fontSize: 11.5, color: C.mute, marginBottom: 4 }}>Across today · drag to read any hour</div>
        <ScrubArea values={stress.series} color={zone.color} xLabels={['12a', '6a', '12p', '6p', 'now']} peakHint
          format={(i, v) => <span><b style={{ color: C.text }}>{['12','1','2','3','4','5','6','7','8','9','10','11'][i % 12]}{i < 12 ? 'a' : 'p'}</b> · load <b style={{ color: zone.color }}>{v}</b></span>} />
        <div style={{ marginTop: 20, display: 'flex', gap: 4, height: 8, borderRadius: 4, overflow: 'hidden' }}>
          <div style={{ flex: stress.split.calm, background: C.neon }} /><div style={{ flex: stress.split.balanced, background: C.amber }} /><div style={{ flex: stress.split.stressed, background: C.coral }} />
        </div>
        <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 8, fontSize: 11.5, color: C.mute }}>
          <span>{stress.split.calm}% calm</span><span>{stress.split.balanced}% balanced</span><span>{stress.split.stressed}% stretched</span>
        </div>
        <div style={{ marginTop: 18, background: tileBg, borderRadius: 14, padding: '13px 15px', display: 'flex', gap: 9, fontSize: 12.5, color: C.mute, lineHeight: 1.5 }}>
          <Icon d={icons.info} size={14} color={C.mute} /><span>Averaged {stress.avg} today. {stress.caption}</span>
        </div>
      </Sheet>
    );
  }

  // ---- Push sheet ----------------------------------------------------------
  function PushSheet({ strain, onClose }) {
    const reduced = useReduced();
    const [anim, setAnim] = React.useState(reduced);
    React.useEffect(() => { if (reduced) { setAnim(true); return; } const r = requestAnimationFrame(() => setAnim(true)); return () => cancelAnimationFrame(r); }, [reduced]);
    const v = strain.today, t = strain.target;
    const inBand = v >= t.lo && v <= t.hi, status = v < t.lo ? 'Below your target' : v > t.hi ? 'Above your target' : 'In your prime zone';
    const statusCol = inBand ? '#5db0ff' : v > t.hi ? C.coral : C.amber;
    // target band drawn proportionally on a 0–100 scale
    const segs = [{ w: t.lo, c: C.track, label: '' }, { w: t.hi - t.lo, c: '#5db0ff', label: 'Target' }, { w: 100 - t.hi, c: C.track, label: '' }];
    const days = strain.vsRecovery;
    return (
      <Sheet title="Push" accent="#5db0ff" onClose={onClose}>
        <div style={{ textAlign: 'center', marginTop: 8 }}>
          <span style={{ fontFamily: disp, fontWeight: 800, fontSize: 52, color: '#5db0ff', letterSpacing: -1 }}>{anim ? v : 0}</span>
          <span style={{ fontSize: 15, color: C.mute }}> / 100</span>
          <div style={{ fontSize: 13.5, fontWeight: 600, color: statusCol, marginTop: 4 }}>{status} · {strain.label}</div>
        </div>
        <div style={{ marginTop: 20, fontSize: 11.5, color: C.mute, marginBottom: 12 }}>Today’s prime zone is <b style={{ color: '#5db0ff' }}>{t.lo}–{t.hi}</b> — matched to your recovery</div>
        <Scale value={v} segs={segs} animate={anim} color="#5db0ff" />
        <div style={{ marginTop: 24, fontSize: 11.5, color: C.mute, marginBottom: 4 }}>This week · drag to read any day</div>
        <ScrubArea values={days.map((d) => d.strain)} color="#5db0ff" xLabels={days.map((d) => d.d)}
          format={(i) => <span><b style={{ color: C.text }}>{['Mon','Tue','Wed','Thu','Fri','Sat','Sun'][i] || days[i].d}</b> · push <b style={{ color: '#5db0ff' }}>{days[i].strain}</b> · prime <b style={{ color: C.neon }}>{days[i].recovery}%</b></span>} />
        <div style={{ marginTop: 20, background: tileBg, borderRadius: 14, padding: '13px 15px', fontSize: 12.5, color: C.mute, lineHeight: 1.55 }}>
          <b style={{ color: C.text }}>What Push means.</b> A 0–100 read of the cardiovascular load you’ve put on your body today, from heart-rate over time. We set a daily target band from your recovery — train inside it to build fitness without digging a hole. {strain.caption}.
        </div>
      </Sheet>
    );
  }

  // ---- Prime sheet ---------------------------------------------------------
  function PrimeSheet({ value, drivers, onClose }) {
    const reduced = useReduced();
    const [anim, setAnim] = React.useState(reduced);
    React.useEffect(() => { if (reduced) { setAnim(true); return; } const r = requestAnimationFrame(() => setAnim(true)); return () => cancelAnimationFrame(r); }, [reduced]);
    const col = value >= 67 ? C.neon : value >= 34 ? C.amber : C.coral;
    const band = value >= 67 ? 'green' : value >= 34 ? 'amber' : 'red';
    const size = 150, stroke = 13, r = (size - stroke) / 2, c = 2 * Math.PI * r, frac = value / 100;
    return (
      <Sheet title="Prime" accent={col} onClose={onClose}>
        <div style={{ display: 'flex', justifyContent: 'center', marginTop: 10 }}>
          <div style={{ position: 'relative', width: size, height: size }}>
            <svg width={size} height={size} style={{ transform: 'rotate(-90deg)' }}>
              <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={C.track} strokeWidth={stroke} />
              <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={col} strokeWidth={stroke} strokeLinecap="round" strokeDasharray={c} strokeDashoffset={anim ? c * (1 - frac) : c} style={{ transition: 'stroke-dashoffset 1.1s cubic-bezier(.2,.8,.25,1)' }} />
            </svg>
            <div style={{ position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' }}>
              <span style={{ fontFamily: disp, fontWeight: 800, fontSize: 40, color: col }}>{value}</span>
              <span style={{ fontSize: 12, color: C.mute }}>% recovered</span>
            </div>
          </div>
        </div>
        <div style={{ textAlign: 'center', fontSize: 13.5, color: C.mute, marginTop: 8 }}>Your body is in the <b style={{ color: col }}>{band}</b> — {value >= 67 ? 'ready for a hard push' : value >= 34 ? 'okay for moderate effort' : 'asking for an easy day'}.</div>
        <div style={{ marginTop: 18, fontSize: 11.5, color: C.mute, marginBottom: 8 }}>What’s driving it</div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 9 }}>
          {drivers.map((d, i) => (
            <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 12, background: tileBg, borderRadius: 14, padding: '12px 14px' }}>
              <span style={{ width: 9, height: 9, borderRadius: 5, background: d.good ? C.neon : C.amber, flexShrink: 0 }} />
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontSize: 13.5, fontWeight: 600 }}>{d.label}</div>
                <div style={{ fontSize: 11.5, color: C.mute, marginTop: 1 }}>{d.note}</div>
              </div>
              <span style={{ fontFamily: disp, fontWeight: 700, fontSize: 14, color: d.good ? C.neon : C.amber }}>{d.value}</span>
            </div>
          ))}
        </div>
        <div style={{ marginTop: 18, background: tileBg, borderRadius: 14, padding: '13px 15px', fontSize: 12.5, color: C.mute, lineHeight: 1.55 }}>
          <b style={{ color: C.text }}>What Prime means.</b> Each morning we read your overnight HRV, resting heart rate and sleep to score how recovered you are — then set today’s Push target to match. Green = go, amber = ease in, red = rest.
        </div>
      </Sheet>
    );
  }

  window.NuvoBodySheets = { Stress: StressSheet, Push: PushSheet, Prime: PrimeSheet };
})();

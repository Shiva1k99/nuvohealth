/* Nuvo design kit — colors, type, icons, and the forecast chart.
   Exposed as window.NV for the screen + shell files. */
(function () {
  const HU = window.HU;
  // ---- Theme system: 4 switchable UI skins on the fixed brand palette ----
  const THEMES = {
    aurora: {
      id: 'aurora', label: 'Aurora', blurb: 'Refined dark — your signature', mode: 'dark',
      bg: '#06130d', bgImage: 'radial-gradient(130% 80% at 50% -12%, #0c2418 0%, #06130d 55%)', navBg: 'rgba(6,19,13,0.92)',
      C: { ink: '#06130d', card: 'rgba(255,255,255,0.05)', cardSolid: '#0c1c14', line: 'rgba(255,255,255,0.09)', track: 'rgba(255,255,255,0.14)', text: '#eafff2', mute: '#8aa899', neon: '#5dff9b', coral: '#ff8a5c', amber: '#ffcb5c' },
      stat: { optimal: '#5dff9b', good: '#9bf0a8', watch: '#ffcb5c', low: '#ffb15c', high: '#ff7a5c' },
      disp: "'Bricolage Grotesque', sans-serif", body: "'Hanken Grotesk', sans-serif",
    },
    glass: {
      id: 'glass', label: 'Glass', blurb: 'Frosted depth — futuristic', mode: 'dark', glass: true,
      bg: '#05100b', navBg: 'rgba(5,16,11,0.55)',
      bgImage: 'radial-gradient(75% 45% at 16% 10%, rgba(93,255,155,0.20), transparent 60%), radial-gradient(65% 42% at 94% 58%, rgba(255,138,92,0.15), transparent 60%), radial-gradient(95% 60% at 50% 112%, rgba(47,155,255,0.18), transparent 60%)',
      C: { ink: '#06130d', card: 'rgba(255,255,255,0.08)', cardSolid: 'rgba(255,255,255,0.10)', line: 'rgba(255,255,255,0.18)', track: 'rgba(255,255,255,0.16)', text: '#eafff2', mute: 'rgba(234,255,242,0.74)', neon: '#5dff9b', coral: '#ff8a5c', amber: '#ffcb5c' },
      stat: { optimal: '#5dff9b', good: '#9bf0a8', watch: '#ffcb5c', low: '#ffb15c', high: '#ff7a5c' },
      disp: "'Bricolage Grotesque', sans-serif", body: "'Hanken Grotesk', sans-serif",
    },
    soft: {
      id: 'soft', label: 'Soft', blurb: 'Light & friendly — calm', mode: 'light',
      bg: '#e9f1ea', bgImage: 'linear-gradient(180deg, #eef5ef, #e2ece5)', navBg: 'rgba(238,245,239,0.9)',
      C: { ink: '#ffffff', card: '#ffffff', cardSolid: '#ffffff', line: 'rgba(22,39,29,0.10)', track: 'rgba(22,39,29,0.10)', text: '#16271d', mute: '#6a7d70', neon: '#0c8a4a', coral: '#cf5f33', amber: '#a9791a' },
      stat: { optimal: '#0c8a4a', good: '#2f9e62', watch: '#a9791a', low: '#bf7a33', high: '#c0492b' },
      disp: "'Hanken Grotesk', sans-serif", body: "'Hanken Grotesk', sans-serif",
    },
    swiss: {
      id: 'swiss', label: 'Swiss', blurb: 'Editorial grid — credible', mode: 'light',
      bg: '#f3f1ea', bgImage: 'none', navBg: 'rgba(243,241,234,0.92)',
      C: { ink: '#ffffff', card: '#fbfaf5', cardSolid: '#ffffff', line: 'rgba(20,32,26,0.14)', track: 'rgba(20,32,26,0.12)', text: '#14201a', mute: '#6b7a70', neon: '#0a7a44', coral: '#c8502c', amber: '#9c6d14' },
      stat: { optimal: '#0a7a44', good: '#2f9461', watch: '#9c6d14', low: '#b06a2c', high: '#b8442a' },
      disp: "'Space Grotesk', sans-serif", body: "'Space Grotesk', sans-serif",
    },
  };
  const THEME_ID = (function () { try { return localStorage.getItem('nuvo.theme') || 'aurora'; } catch (e) { return 'aurora'; } })();
  const theme = THEMES[THEME_ID] || THEMES.aurora;
  try { document.documentElement.setAttribute('data-theme', theme.id); } catch (e) {}
  const C = Object.assign({ bg: theme.bg }, theme.C);
  const stat = theme.stat;
  const statLabel = { optimal: 'Optimal', good: 'Good', watch: 'Keep an eye', low: 'Below ideal', high: 'Above ideal' };
  const disp = theme.disp;
  const body = theme.body;
  const setTheme = (id) => { try { localStorage.setItem('nuvo.theme', id); } catch (e) {} if (typeof location !== 'undefined') location.reload(); };

  const icons = {
    home: 'M3 12l9-8 9 8M5 10v10h14V10',
    body: 'M12 5a2 2 0 100-4 2 2 0 000 4zM6 9l6-2 6 2M12 7v7M12 14l-3 8M12 14l3 8',
    blood: 'M12 3s6 6.5 6 11a6 6 0 11-12 0c0-4.5 6-11 6-11z',
    plan: 'M9 3h6M8 4a2 2 0 00-2 2v13a2 2 0 002 2h8a2 2 0 002-2V6a2 2 0 00-2-2M9 12l2 2 3.5-3.5',
    report: 'M7 3h8l4 4v14H7zM15 3v4h4M10 13h6M10 17h6',
    me: 'M12 12a4 4 0 100-8 4 4 0 000 8zM4 21a8 8 0 0116 0',
    sun: 'M12 4V2M12 22v-2M4 12H2M22 12h-2M5.6 5.6L4.2 4.2M19.8 19.8l-1.4-1.4M18.4 5.6l1.4-1.4M4.2 19.8l1.4-1.4M12 8a4 4 0 100 8 4 4 0 000-8z',
    camera: 'M3 9a2 2 0 012-2h1.5l1.2-2h6.6l1.2 2H17a2 2 0 012 2v8a2 2 0 01-2 2H5a2 2 0 01-2-2V9zM12 11.5a3 3 0 100 6 3 3 0 000-6z',
    mic: 'M12 3a3 3 0 00-3 3v6a3 3 0 006 0V6a3 3 0 00-3-3zM5 11a7 7 0 0014 0M12 18v3',
    leaf: 'M5 19c0-8 6-13 14-13 0 8-5 14-13 14a6 6 0 01-1-1zM5 19c2-4 5-6 9-7.5',
    fuel: 'M12 7c-1.2-2.2-3.2-3-5-2-2.8 1.5-2.8 6-1 9 1.4 2.2 3 4 6 4s4.6-1.8 6-4c1.8-3 1.8-7.5-1-9-1.8-1-3.8-.2-5 2zM12 7V4a2 2 0 012-2',
    walk: 'M13 4a1.5 1.5 0 100 0M9 21l2-5 1.5-2M13 9l-1.5 4 3 2 1 5M11 13l-3-1-1 4M14 6l2 1 2-1',
    moon: 'M20 14.5A8 8 0 119.5 4 6.5 6.5 0 0020 14.5z',
    pill: 'M10.5 13.5l3-3M5 14.5a4 4 0 010-5.7l3.8-3.8a4 4 0 015.7 5.7l-3.8 3.8a4 4 0 01-5.7 0z',
    dumbbell: 'M6.5 8v8M3.5 9.5v5M17.5 8v8M20.5 9.5v5M6.5 12h11',
    train: 'M6.5 8v8M3.5 9.5v5M17.5 8v8M20.5 9.5v5M6.5 12h11',
    share: 'M4 12v7a1 1 0 001 1h14a1 1 0 001-1v-7M16 6l-4-4-4 4M12 2v13',
    zap: 'M13 2L3 14h7l-1 8 10-12h-7z',
    back: 'M15 5l-7 7 7 7',
    chev: 'M9 6l6 6-6 6',
    plus: 'M12 5v14M5 12h14',
    heart: 'M12 20s-7-4.6-7-10a4 4 0 017-2.6A4 4 0 0119 10c0 5.4-7 10-7 10z',
    pulse: 'M3 12h4l2-6 4 12 2-6h6',
    calendar: 'M7 3v3M17 3v3M4 8h16M5 5h14a1 1 0 011 1v13a1 1 0 01-1 1H5a1 1 0 01-1-1V6a1 1 0 011-1z',
    bell: 'M6 9a6 6 0 1112 0c0 5 2 6 2 6H4s2-1 2-6M10 21a2 2 0 004 0',
    whatsapp: 'M12 3a9 9 0 00-7.7 13.6L3 21l4.5-1.2A9 9 0 1012 3zM8.5 8.5c.2-.5.4-.5.7-.5h.5c.2 0 .4 0 .6.5l.7 1.6c.1.2 0 .4-.1.6l-.4.5c-.2.2-.3.4-.1.7.3.5.8 1.2 1.5 1.7.8.6 1.3.7 1.6.8.2 0 .4 0 .5-.2l.5-.6c.2-.2.4-.2.6-.1l1.5.7c.2.1.4.2.4.4 0 .5-.2 1.2-.5 1.4-.3.3-1.1.7-1.7.7-1.5 0-3.3-1-4.6-2.2C9.5 13.7 8.4 12 8 10.7c-.2-.7 0-1.7.5-2.2z',
    doc: 'M7 3h7l5 5v13H7zM14 3v5h5M9 13h6M9 17h4',
    file: 'M7 3h7l5 5v13H7zM14 3v5h5',
    clock: 'M12 7v5l3 2M12 21a9 9 0 100-18 9 9 0 000 18z',
    settings: 'M12 9a3 3 0 100 6 3 3 0 000-6zM19 12a7 7 0 00-.1-1l2-1.6-2-3.4-2.4 1a7 7 0 00-1.7-1l-.4-2.5h-4l-.4 2.5a7 7 0 00-1.7 1l-2.4-1-2 3.4L5 11a7 7 0 000 2l-2 1.6 2 3.4 2.4-1a7 7 0 001.7 1l.4 2.5h4l.4-2.5a7 7 0 001.7-1l2.4 1 2-3.4L19 13a7 7 0 000-1z',
    sparkles: 'M12 3l1.6 4.4L18 9l-4.4 1.6L12 15l-1.6-4.4L6 9l4.4-1.6zM18 14l.8 2.2L21 17l-2.2.8L18 20l-.8-2.2L15 17l2.2-.8z',
    gauge: 'M12 13l4-4M21 13a9 9 0 10-18 0M3 13h2M19 13h2M12 4v2',
    flame: 'M12 3c1 3-2 4-2 7a2 2 0 004 0c0-1 0-1 .5-2 1 1.5 1.5 2.5 1.5 4a4 4 0 11-8 0c0-3.5 3-5 4-9z',
    wind: 'M3 8h10a2.5 2.5 0 10-2.5-2.5M3 16h14a2.5 2.5 0 11-2.5 2.5M3 12h8',
    lungs: 'M12 3v8M9 7c0 2-3 3-3 7a3 3 0 006 0V9M15 7c0 2 3 3 3 7a3 3 0 01-6 0',
    battery: 'M4 8h13a1 1 0 011 1v6a1 1 0 01-1 1H4a1 1 0 01-1-1V9a1 1 0 011-1zM20 11v2',
    sync: 'M4 12a8 8 0 0114-5l2 2M20 12a8 8 0 01-14 5l-2-2M18 4v5h-5M6 20v-5h5',
    card: 'M3 7h18a1 1 0 011 1v9a1 1 0 01-1 1H3a1 1 0 01-1-1V8a1 1 0 011-1zM2 11h20M6 15h4',
    gift: 'M12 8v13M4 8h16v3H4zM4 11v9a1 1 0 001 1h14a1 1 0 001-1v-9M12 8S10.5 3 8.5 4 9.5 8 12 8zM12 8s1.5-5 3.5-4-.5 4-3.5 4z',
    lock: 'M6 11V8a6 6 0 1112 0v3M5 11h14a1 1 0 011 1v8a1 1 0 01-1 1H5a1 1 0 01-1-1v-8a1 1 0 011-1z',
    user: 'M12 12a4 4 0 100-8 4 4 0 000 8zM4 21a8 8 0 0116 0',
    crown: 'M3 7l4 4 5-7 5 7 4-4-2 12H5z',
    device: 'M9 2h6a1 1 0 011 1v18a1 1 0 01-1 1H9a1 1 0 01-1-1V3a1 1 0 011-1zM11 5h2',
    ruler: 'M4 8h16a1 1 0 011 1v6a1 1 0 01-1 1H4a1 1 0 01-1-1V9a1 1 0 011-1zM8 8v3M12 8v4M16 8v3',
    logout: 'M14 8V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2h6a2 2 0 002-2v-2M9 12h11M17 9l3 3-3 3',
    info: 'M12 16v-5M12 8h.01M12 21a9 9 0 100-18 9 9 0 000 18z',
    trophy: 'M7 4h10v4a5 5 0 01-10 0V4zM7 6H4v1a3 3 0 003 3M17 6h3v1a3 3 0 01-3 3M9 18h6M10 14h4l1 4H9z',
    bolt: 'M13 2L3 14h7l-1 8 10-12h-7z',
  };

  const Icon = ({ d, size = 22, color = 'currentColor', sw = 1.8 }) => (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={sw} strokeLinecap="round" strokeLinejoin="round"><path d={d} /></svg>
  );

  // Forecast chart: past blood draws (solid) + modelled projection (dashed),
  // with the optimal band shaded and a "now" divider.
  function ForecastChart({ past, projected, band, color = C.neon }) {
    const W = 324, H = 168, padL = 6, padR = 6, padT = 16, padB = 26;
    const all = [...past, ...projected];
    const n = all.length;
    const vals = all.map((p) => p.v).concat(band);
    let lo = Math.min(...vals), hi = Math.max(...vals);
    const m = (hi - lo) * 0.14 || 1; lo -= m; hi += m;
    const x = (i) => padL + (i / (n - 1)) * (W - padL - padR);
    const y = (v) => padT + (1 - (v - lo) / (hi - lo)) * (H - padT - padB);

    const pastPts = past.map((p, i) => [x(i), y(p.v)]);
    const projPts = projected.map((p, i) => [x(past.length + i), y(p.v)]);
    const lp = pastPts[pastPts.length - 1];
    const pastLine = pastPts.map((p, i) => (i ? 'L' : 'M') + p[0].toFixed(1) + ' ' + p[1].toFixed(1)).join(' ');
    const projLine = 'M' + lp[0].toFixed(1) + ' ' + lp[1].toFixed(1) + ' ' + projPts.map((p) => 'L' + p[0].toFixed(1) + ' ' + p[1].toFixed(1)).join(' ');
    const areaPath = pastLine + ` L ${lp[0].toFixed(1)} ${H - padB} L ${pastPts[0][0].toFixed(1)} ${H - padB} Z`;
    const bandTop = y(band[1]), bandBot = y(band[0]);
    const nowX = lp[0];
    const goal = projPts[projPts.length - 1];
    const labels = [all[0], all[past.length - 1], all[n - 1]];
    const labelIdx = [0, past.length - 1, n - 1];

    return (
      <svg viewBox={`0 0 ${W} ${H}`} width="100%" style={{ display: 'block' }}>
        <defs>
          <linearGradient id="nvArea" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={color} stopOpacity="0.28" />
            <stop offset="100%" stopColor={color} stopOpacity="0" />
          </linearGradient>
        </defs>
        {/* optimal band */}
        <rect x="0" y={Math.max(padT - 6, Math.min(bandTop, bandBot))} width={W}
          height={Math.abs(bandBot - bandTop)} fill={C.neon} opacity="0.09" />
        <text x={W - padR} y={Math.min(bandTop, bandBot) + 13} textAnchor="end"
          fontFamily={body} fontSize="10" fontWeight="600" fill={C.neon} opacity="0.7">OPTIMAL</text>
        {/* now divider */}
        <line x1={nowX} y1={padT - 4} x2={nowX} y2={H - padB} stroke={C.track} strokeWidth="1" strokeDasharray="3 3" />
        <text x={nowX} y={H - 8} textAnchor="middle" fontFamily={body} fontSize="9.5" fill={C.mute}>now</text>
        {/* past */}
        <path d={areaPath} fill="url(#nvArea)" />
        <path d={pastLine} fill="none" stroke={color} strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
        {/* projection */}
        <path d={projLine} fill="none" stroke={color} strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" strokeDasharray="2 5" opacity="0.85" />
        {/* now dot */}
        <circle cx={lp[0]} cy={lp[1]} r="4.5" fill={C.bg} stroke={color} strokeWidth="2.5" />
        {/* goal dot */}
        <circle cx={goal[0]} cy={goal[1]} r="5" fill={color} />
        <circle cx={goal[0]} cy={goal[1]} r="9" fill="none" stroke={color} strokeWidth="1.5" opacity="0.4" />
        {/* x labels */}
        {labels.map((p, i) => (
          <text key={i} x={Math.min(Math.max(x(labelIdx[i]), 12), W - 12)} y={H - 8}
            textAnchor={i === 0 ? 'start' : i === 2 ? 'end' : 'middle'}
            fontFamily={body} fontSize="9.5" fill={C.mute}>{i === 1 ? '' : p.t}</text>
        ))}
      </svg>
    );
  }

  // Compact progress bar (current within from→to range).
  function ProgressBar({ from, to, current, color = C.neon, lowerBetter }) {
    const span = Math.abs(to - from) || 1;
    const done = Math.min(1, Math.max(0, Math.abs(current - from) / span));
    return (
      <div style={{ height: 6, background: C.track, borderRadius: 6, overflow: 'hidden' }}>
        <div style={{ height: '100%', width: done * 100 + '%', background: color, borderRadius: 6 }} />
      </div>
    );
  }

  function Spark({ values, color = C.neon, w = 56, h = 22, lowerBetter }) {
    const s = HU.spark(values, w, h, 2);
    return (
      <svg width={w} height={h} style={{ display: 'block' }}>
        <path d={s.line} fill="none" stroke={color} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
        <circle cx={s.last.x} cy={s.last.y} r="2" fill={color} />
      </svg>
    );
  }

  // Sleep stages — "cityscape" hypnogram (Awake/REM/Light/Deep, depth-ordered).
  const SLEEP = { awake: '#ff9f6b', rem: '#8bb8ff', light: '#57e0a8', deep: '#2f9e8f' };
  const SLEEP_LABEL = { awake: 'Awake', rem: 'REM', light: 'Light', deep: 'Deep' };
  function Hypnogram({ segments, selected, onSelect }) {
    const W = 324, H = 132, padT = 8, padB = 14, padL = 38, padR = 6;
    const lanes = ['awake', 'rem', 'light', 'deep'];
    const total = segments.reduce((s, x) => s + x.mins, 0);
    const areaW = W - padL - padR, areaH = H - padT - padB, laneH = areaH / lanes.length;
    let cx = padL;
    const blocks = segments.map((s) => {
      const w = (s.mins / total) * areaW, li = lanes.indexOf(s.stage), yy = padT + li * laneH;
      const b = { x: cx, y: yy + 3, w: Math.max(w - 1, 1.5), h: laneH - 6, fill: SLEEP[s.stage], stage: s.stage };
      cx += w; return b;
    });
    const tap = onSelect ? 'pointer' : 'default';
    return (
      <svg viewBox={`0 0 ${W} ${H}`} width="100%" style={{ display: 'block' }}>
        {lanes.map((ln, i) => {
          const dim = selected && selected !== ln;
          return (
            <g key={ln} onClick={onSelect ? () => onSelect(ln) : undefined} style={{ cursor: tap }}>
              <text x={padL - 8} y={padT + i * laneH + laneH / 2 + 3.5} textAnchor="end" fontFamily={body} fontSize="9.5" fontWeight={selected === ln ? 700 : 400} fill={SLEEP[ln]} opacity={dim ? 0.4 : 0.95}>{SLEEP_LABEL[ln]}</text>
              <line x1={padL} y1={padT + i * laneH + laneH / 2} x2={W - padR} y2={padT + i * laneH + laneH / 2} stroke="rgba(255,255,255,0.05)" strokeWidth="1" />
            </g>
          );
        })}
        {blocks.map((b, i) => {
          const active = !selected || b.stage === selected;
          return <rect key={i} x={b.x.toFixed(1)} y={b.y.toFixed(1)} width={b.w.toFixed(1)} height={b.h.toFixed(1)} rx="2" fill={b.fill} opacity={active ? 1 : 0.2} onClick={onSelect ? () => onSelect(b.stage) : undefined} style={{ cursor: tap }} />;
        })}
      </svg>
    );
  }

  // Vertical bar chart with optional goal line + highlighted bar.
  function BarChart({ values, labels, goal, color = C.neon, highlight = -1, height = 150 }) {
    const W = 324, H = height, padT = 14, padB = 22, padX = 4;
    const max = Math.max(...values, goal || 0) * 1.14 || 1;
    const n = values.length, bw = (W - padX * 2) / n;
    const y = (v) => padT + (1 - v / max) * (H - padT - padB);
    return (
      <svg viewBox={`0 0 ${W} ${H}`} width="100%" style={{ display: 'block' }}>
        {goal != null && (
          <g>
            <line x1={padX} y1={y(goal)} x2={W - padX} y2={y(goal)} stroke={C.mute} strokeWidth="1" strokeDasharray="3 4" opacity="0.6" />
            <text x={W - padX} y={y(goal) - 4} textAnchor="end" fontFamily={body} fontSize="9.5" fill={C.mute}>goal</text>
          </g>
        )}
        {values.map((v, i) => {
          const bx = padX + i * bw + bw * 0.2, bwid = bw * 0.6, by = y(v), bh = Math.max((H - padB) - by, 0);
          const on = i === highlight;
          return (
            <g key={i}>
              <rect x={bx.toFixed(1)} y={by.toFixed(1)} width={bwid.toFixed(1)} height={bh.toFixed(1)} rx="4" fill={on ? color : C.track} />
              {labels && <text x={(bx + bwid / 2).toFixed(1)} y={H - 7} textAnchor="middle" fontFamily={body} fontSize="9.5" fill={on ? color : C.mute}>{labels[i]}</text>}
            </g>
          );
        })}
      </svg>
    );
  }

  // Filled line chart (HR day curve, trends) with optional min/max markers.
  function LineChart({ values, color = C.neon, height = 132, labels, markers }) {
    const W = 324, padX = 6, padT = 14, padB = labels ? 20 : 8;
    const s = HU.spark(values, W - padX * 2, height - padT - padB, 0);
    const shift = (d) => d.replace(/([\d.]+) ([\d.]+)/g, (_, a, b) => `${(+a + padX).toFixed(1)} ${(+b + padT).toFixed(1)}`);
    const line = shift(s.line);
    const base = height - padB;
    const area = line + ` L ${(W - padX).toFixed(1)} ${base} L ${padX.toFixed(1)} ${base} Z`;
    return (
      <svg viewBox={`0 0 ${W} ${height}`} width="100%" style={{ display: 'block' }}>
        <defs>
          <linearGradient id="nvLine" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={color} stopOpacity="0.26" />
            <stop offset="100%" stopColor={color} stopOpacity="0" />
          </linearGradient>
        </defs>
        <path d={area} fill="url(#nvLine)" />
        <path d={line} fill="none" stroke={color} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
        {labels && labels.map((l, i) => l && (
          <text key={i} x={(padX + (i / (values.length - 1)) * (W - padX * 2)).toFixed(1)} y={height - 6}
            textAnchor={i === 0 ? 'start' : i === values.length - 1 ? 'end' : 'middle'} fontFamily={body} fontSize="9.5" fill={C.mute}>{l}</text>
        ))}
      </svg>
    );
  }

  // Accessible-tap helper: makes a non-button element keyboard-operable.
  const tapProps = (onClick, label) => ({
    role: 'button', tabIndex: 0, ...(label ? { 'aria-label': label } : {}),
    onClick,
    onKeyDown: (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onClick && onClick(e); } },
  });

  // ---- Motion + feedback primitives ---------------------------------------
  const NotifyCtx = React.createContext(function () {});
  // Frame-level modal host: lets any screen open a centered overlay that dims the
  // current screen behind it (rendered outside the scroll container by the shell).
  const ModalCtx = React.createContext(null);
  const prefersReduced = () => { try { return window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { return false; } };
  const useReduced = () => {
    const [r, setR] = React.useState(prefersReduced);
    React.useEffect(() => {
      try {
        const mq = window.matchMedia('(prefers-reduced-motion: reduce)'); const fn = () => setR(mq.matches);
        mq.addEventListener ? mq.addEventListener('change', fn) : mq.addListener(fn);
        return () => { mq.removeEventListener ? mq.removeEventListener('change', fn) : mq.removeListener(fn); };
      } catch (e) {}
    }, []);
    return r;
  };
  // Count up to `target` on mount (eased); honors reduced-motion.
  function useCountUp(target, ms) {
    ms = ms || 900;
    const reduced = useReduced();
    const [v, setV] = React.useState(reduced ? target : 0);
    React.useEffect(() => {
      if (reduced) { setV(target); return; }
      let raf, start;
      const tick = (ts) => { if (!start) start = ts; const p = Math.min(1, (ts - start) / ms); const e = 1 - Math.pow(1 - p, 3); setV(Math.round(target * e)); if (p < 1) raf = requestAnimationFrame(tick); };
      raf = requestAnimationFrame(tick);
      return () => cancelAnimationFrame(raf);
    }, [target, reduced]);
    return v;
  }
  // Celebration burst — particles fly out once when `trigger` flips truthy.
  function Celebrate({ trigger, colors }) {
    const reduced = useReduced();
    const [on, setOn] = React.useState(false);
    const prev = React.useRef(false);
    React.useEffect(() => {
      if (trigger && !prev.current) { setOn(true); const id = setTimeout(() => setOn(false), 1100); prev.current = true; return () => clearTimeout(id); }
      if (!trigger) prev.current = false;
    }, [trigger]);
    if (!on || reduced) return null;
    const cols = colors || [C.neon, '#8bb8ff', C.amber, C.coral];
    const N = 16;
    return (
      <div aria-hidden="true" style={{ position: 'absolute', left: '50%', top: '40%', width: 0, height: 0, pointerEvents: 'none', zIndex: 50 }}>
        {Array.from({ length: N }).map((_, i) => {
          const ang = (i / N) * Math.PI * 2, dist = 56 + (i % 3) * 28;
          const dx = (Math.cos(ang) * dist).toFixed(0) + 'px', dy = (Math.sin(ang) * dist - 16).toFixed(0) + 'px';
          return <span key={i} style={{ position: 'absolute', width: 8, height: 8, borderRadius: i % 2 ? 4 : 1, background: cols[i % cols.length], '--dx': dx, '--dy': dy, animation: 'nvburst 1s cubic-bezier(.2,.7,.3,1) forwards' }} />;
        })}
      </div>
    );
  }

  const M = (c) => React.memo(c);
  window.NV = { C, stat, statLabel, disp, body, icons, Icon,
    ForecastChart: M(ForecastChart), ProgressBar: M(ProgressBar), Spark: M(Spark), Hypnogram: M(Hypnogram), BarChart: M(BarChart), LineChart: M(LineChart),
    SLEEP, SLEEP_LABEL, tapProps, theme, themes: THEMES, themeId: THEME_ID, setTheme,
    NotifyCtx, useReduced, useCountUp, Celebrate, ModalCtx };
})();

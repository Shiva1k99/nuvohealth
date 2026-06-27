/* Nuvo — Fuel (food + supplement journal) and the Sun → Vitamin D detail.
   ONE unified capture: snap → choose language → speak → the photo dissolves
   into the data and the dashboard updates. Protein, Fat, Fiber each detailed. */
(function () {
  const H = window.HEALTH;
  const { C, disp, body, icons, Icon, theme } = window.NV;
  const LEAF = '#8bb8ff';

  function Ring({ value, max, size = 132, stroke = 12, color = C.neon, track = C.track, children }) {
    const r = (size - stroke) / 2, c = 2 * Math.PI * r, frac = Math.max(0, Math.min(1, value / max));
    return (
      <div style={{ position: 'relative', width: size, height: size, flexShrink: 0 }}>
        <svg width={size} height={size} style={{ transform: 'rotate(-90deg)' }}>
          <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={track} strokeWidth={stroke} />
          <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={color} strokeWidth={stroke} strokeLinecap="round"
            strokeDasharray={c} strokeDashoffset={c * (1 - frac)} style={{ transition: 'stroke-dashoffset .8s cubic-bezier(.2,.7,.2,1)' }} />
        </svg>
        <div style={{ position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' }}>{children}</div>
      </div>
    );
  }

  const Bar = ({ g, target, color, label, sub }) => {
    const pct = Math.min(100, Math.round(g / target * 100));
    return (
      <div>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', fontSize: 12.5, marginBottom: 5 }}>
          <span style={{ color: C.mute }}>{label}</span>
          <span style={{ fontFamily: disp, fontWeight: 600 }}>{g}<span style={{ color: C.mute, fontWeight: 400 }}>/{target}{sub || 'g'}</span></span>
        </div>
        <div style={{ height: 7, borderRadius: 4, background: C.track, overflow: 'hidden' }}>
          <div style={{ width: pct + '%', height: '100%', background: color, borderRadius: 4, transition: 'width .6s ease' }} />
        </div>
      </div>
    );
  };

  // Rich nutrient card (used by Protein, Fats, Fiber & gut — same detail level).
  function NutrientCard({ icon, color, title, tag, bar, stats }) {
    return (
      <div style={{ marginTop: 16, background: C.card, border: `1px solid ${C.line}`, borderRadius: 22, padding: 18 }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 9 }}>
            <Icon d={icon} size={18} color={color} />
            <span style={{ fontFamily: disp, fontWeight: 700, fontSize: 17 }}>{title}</span>
          </div>
          <span style={{ fontSize: 12.5, color: C.mute }}>{tag}</span>
        </div>
        <div style={{ marginTop: 14 }}><Bar g={bar.g} target={bar.target} color={color} label={bar.label} /></div>
        <div style={{ display: 'flex', gap: 10, marginTop: 14 }}>
          {stats.map((s, i) => (
            <div key={i} style={{ flex: 1, background: theme.mode === 'light' ? 'rgba(20,32,26,0.04)' : 'rgba(255,255,255,0.04)', borderRadius: 14, padding: '11px 13px' }}>
              <div style={{ fontFamily: disp, fontWeight: 700, fontSize: 18, color: s.color || C.text }}>{s.big}<span style={{ fontSize: 12, color: C.mute, fontWeight: 400 }}>{s.unit || ''}</span></div>
              <div style={{ fontSize: 11.5, color: C.mute, marginTop: 1 }}>{s.sub}</div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  // ---- Unified capture: snap → language → voice → dissolve → result ---------
  function CaptureSheet({ onClose, onAdd }) {
    const [phase, setPhase] = React.useState('view');   // view→detail→listening→analyzing→result→flyout
    const [lang, setLang] = React.useState('en-IN');
    const [idx, setIdx] = React.useState(Math.floor(Math.random() * H.fuel.recognize.length));
    const [mult, setMult] = React.useState(1);
    const [text, setText] = React.useState('');
    const [extra, setExtra] = React.useState([]);
    const recRef = React.useRef(null);
    const item = H.fuel.recognize[idx];
    const k = (n) => Math.round(n * mult);

    const parse = (t) => {
      const low = ' ' + t.toLowerCase() + ' ';
      const found = H.fuel.lexicon.filter((e) => e.kw.some((w) => low.includes(w)));
      return found.map((e) => ({ n: e.n, kcal: e.kcal, fiber: e.fiber }));
    };
    const stop = () => { try { recRef.current && recRef.current.stop(); } catch (e) {} };
    const listen = () => {
      setPhase('listening'); setText('');
      const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
      if (SR) {
        try {
          const rec = new SR(); recRef.current = rec; rec.lang = lang; rec.interimResults = true; rec.continuous = false;
          let got = '';
          rec.onresult = (e) => { got = Array.from(e.results).map((r) => r[0].transcript).join(' '); setText(got); };
          rec.onerror = () => fallback();
          rec.onend = () => { const t = got || H.fuel.voiceSamples[lang] || H.fuel.voiceSamples.default; setText(t); setExtra(parse(t)); setPhase('detail'); };
          rec.start(); return;
        } catch (e) { /* fall through */ }
      }
      fallback();
    };
    const fallback = () => {
      const sample = H.fuel.voiceSamples[lang] || H.fuel.voiceSamples.default;
      let i = 0; const tick = setInterval(() => { i += 2; setText(sample.slice(0, i)); if (i >= sample.length) { clearInterval(tick); setExtra(parse(sample)); setTimeout(() => setPhase('detail'), 250); } }, 42);
    };
    React.useEffect(() => () => stop(), []);

    const extraKcal = extra.reduce((s, x) => s + x.kcal, 0), extraFib = extra.reduce((s, x) => s + x.fiber, 0);
    const totalKcal = k(item.kcal) + extraKcal, totalFib = k(item.fiber) + extraFib;
    const langLabel = H.fuel.voiceLangs.find((l) => l.code === lang).label;
    const analyze = () => { setPhase('analyzing'); setTimeout(() => setPhase('result'), 1500); };
    const add = () => { setPhase('flyout'); setTimeout(() => onAdd({ name: item.name + (extra.length ? ' + ' + extra.map((x) => x.n).join(', ') : ''), kcal: totalKcal, fiber: totalFib, emoji: item.emoji }), 720); };

    return (
      <div style={{ position: 'absolute', inset: 0, background: 'rgba(3,9,6,0.97)', zIndex: 40, display: 'flex', flexDirection: 'column' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '16px 18px' }}>
          <span style={{ fontFamily: disp, fontWeight: 700, fontSize: 17 }}>Log a meal</span>
          <button onClick={() => { stop(); onClose(); }} aria-label="Close" style={{ background: 'rgba(255,255,255,0.08)', border: 'none', borderRadius: 20, width: 34, height: 34, color: C.text, cursor: 'pointer' }}>
            <Icon d="M6 6l12 12M18 6L6 18" size={16} color={C.text} />
          </button>
        </div>

        {/* VIEWFINDER */}
        {phase === 'view' && (
          <div style={{ flex: 1, margin: '0 18px 18px', borderRadius: 26, position: 'relative', overflow: 'hidden', background: 'linear-gradient(160deg,#13241b,#0a1610)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            {[0, 1, 2, 3].map((i) => (
              <span key={i} style={{ position: 'absolute', [i < 2 ? 'top' : 'bottom']: 22, [i % 2 ? 'right' : 'left']: 22, width: 30, height: 30, borderTop: i < 2 ? `3px solid ${C.neon}` : 'none', borderBottom: i >= 2 ? `3px solid ${C.neon}` : 'none', borderLeft: i % 2 === 0 ? `3px solid ${C.neon}` : 'none', borderRight: i % 2 ? `3px solid ${C.neon}` : 'none', borderRadius: 6 }} />
            ))}
            <div style={{ fontSize: 84, opacity: 0.6 }}>{item.emoji}</div>
            <div style={{ position: 'absolute', top: 20, left: 0, right: 0, textAlign: 'center', fontSize: 13, color: C.mute }}>Point at your food and tap</div>
            <div style={{ position: 'absolute', bottom: 22, left: 0, right: 0, display: 'flex', justifyContent: 'center' }}>
              <button onClick={() => setPhase('detail')} aria-label="Capture" style={{ width: 70, height: 70, borderRadius: 35, background: C.neon, border: '4px solid rgba(255,255,255,0.25)', cursor: 'pointer', boxShadow: '0 6px 22px rgba(93,255,155,0.4)' }} />
            </div>
          </div>
        )}

        {/* DETAIL — photo + language + voice */}
        {(phase === 'detail' || phase === 'listening') && (
          <div style={{ flex: 1, padding: '0 18px 18px', display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
            <div style={{ alignSelf: 'center', width: 104, height: 104, borderRadius: 22, background: 'linear-gradient(160deg,#16291d,#0c1a12)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 52, border: `1px solid ${C.line}`, animation: 'nvpop .4s ease both' }}>{item.emoji}</div>
            <div style={{ textAlign: 'center', marginTop: 10, fontFamily: disp, fontWeight: 700, fontSize: 18 }}>Got the photo</div>
            <div style={{ textAlign: 'center', fontSize: 13, color: C.mute, marginTop: 2 }}>Now tap the mic and say what it is</div>

            {/* language chips */}
            <div style={{ display: 'flex', gap: 8, overflowX: 'auto', padding: '14px 2px 8px', flexShrink: 0 }}>
              {H.fuel.voiceLangs.map((l) => (
                <button key={l.code} onClick={() => setLang(l.code)} style={{ flexShrink: 0, padding: '7px 14px', borderRadius: 18, border: `1px solid ${lang === l.code ? C.neon : C.line}`, background: lang === l.code ? 'rgba(93,255,155,0.14)' : 'transparent', color: lang === l.code ? C.neon : C.text, fontFamily: body, fontSize: 13.5, fontWeight: 600, cursor: 'pointer', whiteSpace: 'nowrap' }}>{l.label}</button>
              ))}
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 12, marginTop: 8 }}>
              <button onClick={phase === 'listening' ? stop : listen} aria-label="Record" style={{ width: 78, height: 78, borderRadius: 39, border: 'none', cursor: 'pointer', background: phase === 'listening' ? C.coral : C.neon, display: 'flex', alignItems: 'center', justifyContent: 'center', boxShadow: `0 0 0 ${phase === 'listening' ? 12 : 0}px rgba(255,138,92,0.18)`, transition: 'box-shadow .4s', animation: phase === 'listening' ? 'none' : 'nvpulse 1.8s ease-in-out infinite' }}>
                <Icon d={icons.mic} size={32} color={C.ink} />
              </button>
              {phase === 'listening' ? (
                <div style={{ textAlign: 'center' }}>
                  <div style={{ display: 'flex', gap: 4, justifyContent: 'center', marginBottom: 8 }}>
                    {[0, 1, 2, 3, 4].map((i) => <span key={i} style={{ width: 5, borderRadius: 3, background: C.neon, height: 12 + (i % 2 ? 22 : 8), animation: `nvbar .7s ease-in-out ${i * 0.1}s infinite alternate` }} />)}
                  </div>
                  <span style={{ fontFamily: disp, fontSize: 16, fontWeight: 600 }}>{text || 'Listening…'}</span>
                </div>
              ) : (
                <span style={{ fontSize: 13, color: C.mute }}>{text ? `“${text}”` : `Tap and speak in ${langLabel}`}</span>
              )}
            </div>

            <button onClick={analyze} style={{ marginTop: 'auto', width: '100%', background: C.neon, color: C.ink, border: 'none', borderRadius: 16, padding: '15px 0', fontFamily: disp, fontWeight: 700, fontSize: 16, cursor: 'pointer' }}>
              {text ? 'Fold it in' : 'Analyze plate'}
            </button>
          </div>
        )}

        {/* ANALYZING — the photo dissolves into the data */}
        {phase === 'analyzing' && (
          <div style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 20 }}>
            <div style={{ position: 'relative', width: 120, height: 120 }}>
              <div style={{ position: 'absolute', inset: 0, borderRadius: 24, background: 'linear-gradient(160deg,#16291d,#0c1a12)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 60, border: `1px solid ${C.line}`, animation: 'nvabsorb 1.4s cubic-bezier(.4,0,.2,1) forwards' }}>{item.emoji}</div>
              <div style={{ position: 'absolute', inset: -6, borderRadius: 28, border: `3px solid ${C.track}`, borderTopColor: C.neon, animation: 'nvspin .8s linear infinite' }} />
            </div>
            <span style={{ fontFamily: disp, fontWeight: 600, fontSize: 17 }}>Folding it into your day…</span>
            <span style={{ fontSize: 12, color: C.mute }}>reading {langLabel} · on-device · prototype</span>
          </div>
        )}

        {/* RESULT */}
        {phase === 'result' && (
          <div style={{ flex: 1, padding: '0 18px 18px', display: 'flex', flexDirection: 'column' }}>
            <div style={{ fontFamily: disp, fontWeight: 700, fontSize: 18, margin: '2px 2px 12px' }}>Does this look right?</div>
            <div style={{ background: C.card, border: `1px solid ${C.line}`, borderRadius: 24, padding: 20 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
                <div style={{ width: 60, height: 60, borderRadius: 16, background: 'rgba(93,255,155,0.1)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 34 }}>{item.emoji}</div>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontFamily: disp, fontWeight: 700, fontSize: 20 }}>{item.name}</div>
                  <div style={{ fontSize: 12.5, color: C.neon, marginTop: 2 }}>{item.conf}% match · {item.portion}</div>
                </div>
              </div>
              {extra.length > 0 && (
                <div style={{ marginTop: 14, padding: '10px 13px', background: 'rgba(139,184,255,0.08)', borderRadius: 12, fontSize: 13 }}>
                  <span style={{ color: LEAF, fontWeight: 600 }}>Heard:</span> <span style={{ color: C.mute }}>{extra.map((x) => x.n).join(', ')} · +{extraKcal} kcal</span>
                </div>
              )}
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginTop: 16, background: theme.mode === 'light' ? 'rgba(20,32,26,0.05)' : 'rgba(255,255,255,0.05)', borderRadius: 14, padding: '10px 14px' }}>
                <span style={{ fontSize: 13.5, color: C.mute }}>Portion</span>
                <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
                  <button onClick={() => setMult((m) => Math.max(0.5, +(m - 0.5).toFixed(1)))} style={{ width: 30, height: 30, borderRadius: 15, background: C.card, border: `1px solid ${C.line}`, color: C.text, fontSize: 18, cursor: 'pointer' }}>–</button>
                  <span style={{ fontFamily: disp, fontWeight: 700, fontSize: 16, minWidth: 34, textAlign: 'center' }}>{mult}×</span>
                  <button onClick={() => setMult((m) => +(m + 0.5).toFixed(1))} style={{ width: 30, height: 30, borderRadius: 15, background: C.card, border: `1px solid ${C.line}`, color: C.text, fontSize: 18, cursor: 'pointer' }}>+</button>
                </div>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 16, textAlign: 'center' }}>
                {[['kcal', totalKcal], ['protein', k(item.p) + 'g'], ['carbs', k(item.c) + 'g'], ['fat', k(item.f) + 'g'], ['fiber', totalFib + 'g']].map(([l, v], i) => (
                  <div key={l}>
                    <div style={{ fontFamily: disp, fontWeight: 700, fontSize: 18, color: i === 4 ? LEAF : C.text }}>{v}</div>
                    <div style={{ fontSize: 11, color: C.mute, marginTop: 2 }}>{l}</div>
                  </div>
                ))}
              </div>
            </div>
            <div style={{ fontSize: 12.5, color: C.mute, textAlign: 'center', margin: '14px 0' }}>Tap the portion to adjust, or <span style={{ color: C.neon }} onClick={() => setIdx((i) => (i + 1) % H.fuel.recognize.length)}>try another match</span></div>
            <button onClick={add} style={{ marginTop: 'auto', width: '100%', background: C.neon, color: C.ink, border: 'none', borderRadius: 16, padding: '15px 0', fontFamily: disp, fontWeight: 700, fontSize: 16, cursor: 'pointer' }}>Add to today</button>
          </div>
        )}

        {/* FLYOUT — card flies into the dashboard */}
        {phase === 'flyout' && (
          <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 14, animation: 'nvflydown .65s cubic-bezier(.5,0,.75,0) forwards' }}>
              <div style={{ width: 84, height: 84, borderRadius: 42, background: C.neon, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <Icon d="M4 12l5 5L20 6" size={38} color={C.ink} sw={3} />
              </div>
              <span style={{ fontFamily: disp, fontWeight: 700, fontSize: 19 }}>+{totalKcal} kcal</span>
            </div>
          </div>
        )}
      </div>
    );
  }

  // Living "garden" — each logged plant type is a bloomed node. The gut reads as
  // a feel (state + bloom), with the index kept secondary. Not just a number.
  function GutBloom({ plants, target, state, color }) {
    const reduced = window.NV.useReduced ? window.NV.useReduced() : false;
    const size = 196, cx = size / 2, cy = size / 2;
    const palette = ['#5dff9b', '#7ef0b0', '#8bd0ff', '#8bb8ff', '#b8e986', '#6ee7c7', '#9be15d', '#7bdcff'];
    const nodes = [];
    for (let i = 0; i < target; i++) {
      const ang = (i / target) * Math.PI * 2 - Math.PI / 2, on = i < plants, rr = on ? 80 : 62;
      nodes.push({ x: cx + Math.cos(ang) * rr, y: cy + Math.sin(ang) * rr, on, col: palette[i % palette.length], i });
    }
    return (
      <div style={{ position: 'relative', width: size, height: size, margin: '4px auto 0' }}>
        <svg width={size} height={size} style={{ display: 'block' }}>
          <defs><radialGradient id="gutcore" cx="50%" cy="50%" r="50%"><stop offset="0" stopColor={color} stopOpacity="0.5" /><stop offset="1" stopColor={color} stopOpacity="0" /></radialGradient></defs>
          <circle cx={cx} cy={cy} r={40} fill="url(#gutcore)" style={{ transformOrigin: `${cx}px ${cy}px`, animation: reduced ? 'none' : 'nvcore 3.4s ease-in-out infinite' }} />
          {nodes.map((n) => (
            <g key={n.i} opacity={n.on ? 1 : 0.16}>
              <line x1={cx} y1={cy} x2={n.x} y2={n.y} stroke={n.col} strokeWidth={n.on ? 1.6 : 1} strokeOpacity={n.on ? 0.3 : 0.12} />
              <circle cx={n.x} cy={n.y} r={n.on ? 5.5 : 3} fill={n.col} style={{ transformOrigin: `${n.x}px ${n.y}px`, animation: (!reduced && n.on) ? `nvbloom .7s cubic-bezier(.2,.8,.25,1) both ${(0.15 + n.i * 0.02).toFixed(2)}s` : 'none' }} />
            </g>
          ))}
        </svg>
        <div style={{ position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', pointerEvents: 'none' }}>
          <span style={{ fontFamily: disp, fontWeight: 800, fontSize: 23, letterSpacing: -0.4 }}>{state}</span>
          <span style={{ fontSize: 11.5, color: C.mute, marginTop: 3 }}>{plants} of {target} plants</span>
        </div>
      </div>
    );
  }

  // ---- Export: a clean Fuel report preview ---------------------------------
  function ExportSheet({ f, gut, onClose }) {
    const [done, setDone] = React.useState(false);
    const t = f.trends, maxP = Math.max(...t.protein);
    const name = (H.profile && H.profile.name) || H.name || 'Aarav Mehta';
    const tile = theme.mode === 'light' ? 'rgba(20,32,26,0.05)' : 'rgba(255,255,255,0.05)';
    return (
      <div style={{ position: 'absolute', inset: 0, background: 'rgba(3,9,6,0.97)', zIndex: 42, display: 'flex', flexDirection: 'column' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '16px 18px' }}>
          <span style={{ fontFamily: disp, fontWeight: 700, fontSize: 17 }}>Fuel report</span>
          <button onClick={onClose} aria-label="Close" style={{ background: 'rgba(255,255,255,0.08)', border: 'none', borderRadius: 20, width: 34, height: 34, color: C.text, cursor: 'pointer' }}><Icon d="M6 6l12 12M18 6L6 18" size={16} color={C.text} /></button>
        </div>
        <div style={{ flex: 1, overflowY: 'auto', padding: '0 18px 12px' }}>
          {/* report sheet preview */}
          <div style={{ background: '#fbfdfb', color: '#0c1c14', borderRadius: 18, padding: 20, boxShadow: '0 12px 40px rgba(0,0,0,0.5)' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', borderBottom: '1px solid rgba(12,28,20,0.12)', paddingBottom: 12 }}>
              <div><div style={{ fontFamily: disp, fontWeight: 800, fontSize: 18 }}>nuvo</div><div style={{ fontSize: 11, color: '#5a6b62' }}>Nutrition summary</div></div>
              <div style={{ textAlign: 'right' }}><div style={{ fontWeight: 700, fontSize: 13 }}>{name}</div><div style={{ fontSize: 11, color: '#5a6b62' }}>Last 7 days</div></div>
            </div>
            <div style={{ display: 'flex', gap: 8, marginTop: 14 }}>
              {[['Avg kcal', Math.round(t.kcal.reduce((a, b) => a + b, 0) / 7)], ['Avg protein', Math.round(t.protein.reduce((a, b) => a + b, 0) / 7) + 'g'], ['Avg fiber', Math.round(t.fiber.reduce((a, b) => a + b, 0) / 7) + 'g']].map(([l, v]) => (
                <div key={l} style={{ flex: 1, background: 'rgba(12,28,20,0.04)', borderRadius: 10, padding: '10px 8px', textAlign: 'center' }}><div style={{ fontFamily: disp, fontWeight: 800, fontSize: 17 }}>{v}</div><div style={{ fontSize: 10, color: '#5a6b62', marginTop: 1 }}>{l}</div></div>
              ))}
            </div>
            <div style={{ fontSize: 11, fontWeight: 700, color: '#5a6b62', marginTop: 16, marginBottom: 6 }}>DAILY PROTEIN (g)</div>
            <div style={{ display: 'flex', alignItems: 'flex-end', gap: 6, height: 64 }}>
              {t.protein.map((p, i) => (
                <div key={i} style={{ flex: 1, textAlign: 'center' }}>
                  <div style={{ height: Math.round(p / maxP * 52), background: '#1f8a5b', borderRadius: 4 }} />
                  <div style={{ fontSize: 9, color: '#5a6b62', marginTop: 4 }}>{t.days[i]}</div>
                </div>
              ))}
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 16, borderTop: '1px solid rgba(12,28,20,0.1)', paddingTop: 12, fontSize: 12 }}>
              <span style={{ color: '#5a6b62' }}>Gut health</span><span style={{ fontWeight: 700 }}>{gut.state} · {gut.index}/100 · {f.gut.plants}/{f.gut.plantsTarget} plants</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 6, fontSize: 12 }}>
              <span style={{ color: '#5a6b62' }}>Supplements</span><span style={{ fontWeight: 700 }}>{f.supplements.filter((s) => s.taken).length}/{f.supplements.length} taken</span>
            </div>
          </div>
          <div style={{ fontSize: 12, color: C.mute, textAlign: 'center', marginTop: 14, lineHeight: 1.5 }}>Sharable with your doctor — macros, gut diversity & supplements, on one page.</div>
        </div>
        <div style={{ padding: '0 18px 20px' }}>
          <button onClick={() => { setDone(true); setTimeout(onClose, 1100); }} disabled={done} style={{ width: '100%', background: done ? 'rgba(93,255,155,0.18)' : C.neon, color: done ? C.neon : C.ink, border: 'none', borderRadius: 16, padding: '15px 0', fontFamily: disp, fontWeight: 700, fontSize: 16, cursor: 'pointer' }}>
            {done ? '✓ Saved to Files' : 'Download PDF'}
          </button>
        </div>
      </div>
    );
  }

  // ---- Fuel-specific accents + day navigation ------------------------------
  const HONEY = '#ffb25c';   // Fuel's signature warm accent (distinct from Home/Body/Train)
  const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  const CAL_ICON = 'M4 6a1 1 0 011-1h14a1 1 0 011 1v13a1 1 0 01-1 1H5a1 1 0 01-1-1V6z M3 9.5h18 M8 3v4 M16 3v4';
  const CHEV_D = 'M6 9l6 6 6-6';
  const MEAL_POOL = [
    { emoji: '\uD83E\uDD63', slot: 'Poha', kcal: 300 }, { emoji: '\uD83C\uDF73', slot: 'Egg bhurji', kcal: 240 },
    { emoji: '\uD83C\uDF5B', slot: 'Dal + rice', kcal: 520 }, { emoji: '\uD83E\uDED3', slot: 'Roti + sabzi', kcal: 430 },
    { emoji: '\uD83E\uDD57', slot: 'Salad bowl', kcal: 260 }, { emoji: '\uD83C\uDF57', slot: 'Chicken curry', kcal: 480 },
    { emoji: '\uD83C\uDF4E', slot: 'Fruit + nuts', kcal: 210 }, { emoji: '\u2615', slot: 'Chai + snack', kcal: 160 },
    { emoji: '\uD83D\uDC1F', slot: 'Fish fry', kcal: 380 }, { emoji: '\uD83E\uDD5B', slot: 'Curd rice', kcal: 340 },
  ];
  function fmtDay(offset) {
    const d = new Date(); d.setDate(d.getDate() + offset);
    if (offset === 0) return 'Today';
    if (offset === -1) return 'Yesterday';
    return d.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });
  }
  function synthDay(offset) {
    const base = H.fuel, s = Math.abs(offset);
    const rnd = (n) => { const x = Math.sin(s * 97 + n * 13.13) * 10000; return x - Math.floor(x); };
    const target = base.calories.target;
    const eaten = Math.round(target * (0.74 + rnd(1) * 0.34));
    const burned = Math.round((base.calories.burned || 320) * (0.6 + rnd(2) * 0.9));
    const protein = Math.round(base.macros.protein.target * (0.62 + rnd(3) * 0.5));
    const carbs = Math.round(base.macros.carbs.target * (0.7 + rnd(4) * 0.5));
    const fat = Math.round(base.macros.fat.target * (0.6 + rnd(5) * 0.6));
    const fiber = Math.round(base.macros.fiber.target * (0.5 + rnd(6) * 0.7));
    const n = 2 + Math.floor(rnd(7) * 3), used = {}, meals = [], times = ['8:10', '11:30', '13:45', '17:20', '20:30'];
    for (let i = 0; i < n; i++) { let j = Math.floor(rnd(8 + i) * MEAL_POOL.length); while (used[j]) j = (j + 1) % MEAL_POOL.length; used[j] = 1; meals.push({ ...MEAL_POOL[j], time: times[i] || '' }); }
    const pHit = protein >= base.macros.protein.target * 0.9, fLow = fiber < base.macros.fiber.target * 0.7;
    const insight = pHit ? 'Protein goal hit. A good day for recovery.' : fLow ? 'Fiber ran low. An extra fruit or dal would lift it.' : 'A balanced day, close to your targets.';
    return { offset, target, eaten, burned, budget: target + burned, protein, carbs, fat, fiber, pT: base.macros.protein.target, cT: base.macros.carbs.target, fT: base.macros.fat.target, fbT: base.macros.fiber.target, meals, insight };
  }
  function monthMatrix(y, m) {
    const first = new Date(y, m, 1).getDay(), days = new Date(y, m + 1, 0).getDate(), cells = [];
    for (let i = 0; i < first; i++) cells.push(null);
    for (let d = 1; d <= days; d++) cells.push(d);
    while (cells.length % 7) cells.push(null);
    const weeks = []; for (let i = 0; i < cells.length; i += 7) weeks.push(cells.slice(i, i + 7));
    return weeks;
  }
  function DateNav({ offset, setOffset, menuOpen, setMenuOpen }) {
    const navBtn = { width: 38, height: 38, borderRadius: 12, background: C.card, border: `1px solid ${C.line}`, color: C.text, cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' };
    return (
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginTop: 10, position: 'relative', zIndex: 26 }}>
        <button onClick={() => setOffset(offset - 1)} aria-label="Previous day" style={navBtn}><Icon d="M15 6l-6 6 6 6" size={18} color={C.text} /></button>
        <button onClick={() => setMenuOpen((o) => !o)} style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '8px 16px', borderRadius: 14, background: 'rgba(255,178,92,0.12)', border: `1px solid ${menuOpen ? HONEY : 'rgba(255,178,92,0.3)'}`, color: C.text, cursor: 'pointer' }}>
          <Icon d={CAL_ICON} size={15} color={HONEY} />
          <span style={{ fontFamily: disp, fontWeight: 700, fontSize: 15 }}>{fmtDay(offset)}</span>
          <Icon d={CHEV_D} size={14} color={C.mute} />
        </button>
        <button onClick={() => offset < 0 && setOffset(offset + 1)} aria-label="Next day" disabled={offset >= 0} style={{ ...navBtn, opacity: offset >= 0 ? 0.4 : 1 }}><Icon d="M9 6l6 6-6 6" size={18} color={C.text} /></button>
      </div>
    );
  }
  function DayMenu({ offset, onPick, onClose }) {
    const today = new Date(); today.setHours(0, 0, 0, 0);
    const [view, setView] = React.useState({ y: today.getFullYear(), m: today.getMonth() });
    const weeks = monthMatrix(view.y, view.m);
    const offFor = (d) => { const dt = new Date(view.y, view.m, d); dt.setHours(0, 0, 0, 0); return Math.round((dt - today) / 86400000); };
    const shiftMonth = (delta) => setView((v) => { const dt = new Date(v.y, v.m + delta, 1); return { y: dt.getFullYear(), m: dt.getMonth() }; });
    const atCurMonth = view.y === today.getFullYear() && view.m >= today.getMonth();
    return (
      <React.Fragment>
        <div onClick={onClose} style={{ position: 'absolute', inset: 0, zIndex: 24 }} />
        <div style={{ position: 'absolute', top: 56, left: 0, right: 0, zIndex: 27, background: C.cardSolid || '#0c1c14', border: `1px solid ${C.line}`, borderRadius: 20, padding: 16, boxShadow: '0 18px 50px rgba(0,0,0,0.5)' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 }}>
            <button onClick={() => shiftMonth(-1)} style={{ background: 'none', border: 'none', color: C.text, cursor: 'pointer', padding: 4 }}><Icon d="M15 6l-6 6 6 6" size={18} /></button>
            <span style={{ fontFamily: disp, fontWeight: 700, fontSize: 15 }}>{MONTHS[view.m]} {view.y}</span>
            <button onClick={() => !atCurMonth && shiftMonth(1)} disabled={atCurMonth} style={{ background: 'none', border: 'none', color: C.text, cursor: atCurMonth ? 'default' : 'pointer', padding: 4, opacity: atCurMonth ? 0.4 : 1 }}><Icon d="M9 6l6 6-6 6" size={18} /></button>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7,1fr)', gap: 2, marginBottom: 4 }}>
            {['S', 'M', 'T', 'W', 'T', 'F', 'S'].map((d, i) => <div key={i} style={{ textAlign: 'center', fontSize: 10.5, color: C.mute, fontWeight: 600 }}>{d}</div>)}
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7,1fr)', gap: 2 }}>
            {weeks.flat().map((d, i) => {
              if (!d) return <div key={i} />;
              const off = offFor(d), future = off > 0, tooOld = off < -120, sel = off === offset, isToday = off === 0;
              return (
                <button key={i} disabled={future || tooOld} onClick={() => onPick(off)} style={{ aspectRatio: '1', borderRadius: 10, border: isToday ? `1px solid ${HONEY}` : '1px solid transparent', background: sel ? HONEY : 'transparent', color: sel ? C.ink : (future || tooOld) ? 'rgba(138,168,153,0.35)' : C.text, fontFamily: body, fontSize: 13, fontWeight: (sel || isToday) ? 700 : 500, cursor: (future || tooOld) ? 'default' : 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>{d}</button>
              );
            })}
          </div>
          <button onClick={() => onPick(0)} style={{ marginTop: 12, width: '100%', background: 'rgba(255,178,92,0.12)', color: HONEY, border: 'none', borderRadius: 12, padding: '10px 0', fontFamily: disp, fontWeight: 700, fontSize: 13.5, cursor: 'pointer' }}>Jump to today</button>
        </div>
      </React.Fragment>
    );
  }
  function ManualSheet({ onClose, onAdd }) {
    const [name, setName] = React.useState(''); const [kcal, setKcal] = React.useState(''); const [fiber, setFiber] = React.useState('');
    const quick = [['\uD83C\uDF5B', 'Dal + rice', 520, 6], ['\uD83E\uDED3', 'Roti + sabzi', 430, 7], ['\uD83E\uDD57', 'Salad', 260, 8], ['\uD83C\uDF73', 'Eggs', 240, 0], ['\uD83C\uDF4E', 'Fruit', 95, 3], ['\uD83E\uDD5B', 'Curd', 120, 0], ['\u2615', 'Chai', 90, 0], ['\uD83C\uDF57', 'Chicken', 300, 0]];
    const inputS = { flex: 1, background: theme.mode === 'light' ? 'rgba(20,32,26,0.05)' : 'rgba(255,255,255,0.06)', border: `1px solid ${C.line}`, borderRadius: 12, padding: '12px 14px', color: C.text, fontFamily: body, fontSize: 15, outline: 'none' };
    const ready = name.trim() && kcal;
    const add = () => { const k = parseInt(kcal || '0', 10); if (!name.trim() || !k) return; onAdd({ name: name.trim(), kcal: k, fiber: parseInt(fiber || '0', 10) || 0, emoji: '\uD83C\uDF7D\uFE0F' }); onClose(); };
    return (
      <div style={{ position: 'absolute', inset: 0, background: 'rgba(3,9,6,0.97)', zIndex: 41, display: 'flex', flexDirection: 'column' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '16px 18px' }}>
          <span style={{ fontFamily: disp, fontWeight: 700, fontSize: 17 }}>Add food manually</span>
          <button onClick={onClose} aria-label="Close" style={{ background: 'rgba(255,255,255,0.08)', border: 'none', borderRadius: 20, width: 34, height: 34, color: C.text, cursor: 'pointer' }}><Icon d="M6 6l12 12M18 6L6 18" size={16} color={C.text} /></button>
        </div>
        <div style={{ flex: 1, padding: '0 18px', overflowY: 'auto' }}>
          <div style={{ fontSize: 12.5, color: C.mute, marginBottom: 6 }}>What did you eat?</div>
          <input value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Paneer paratha" style={{ ...inputS, width: '100%', marginBottom: 12, boxSizing: 'border-box' }} />
          <div style={{ display: 'flex', gap: 10, marginBottom: 16 }}>
            <input value={kcal} onChange={(e) => setKcal(e.target.value.replace(/[^0-9]/g, ''))} inputMode="numeric" placeholder="kcal" style={inputS} />
            <input value={fiber} onChange={(e) => setFiber(e.target.value.replace(/[^0-9]/g, ''))} inputMode="numeric" placeholder="fiber g" style={inputS} />
          </div>
          <div style={{ fontSize: 12.5, color: C.mute, marginBottom: 8 }}>Or pick a common one</div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
            {quick.map((q) => (
              <button key={q[1]} onClick={() => { setName(q[1]); setKcal(String(q[2])); setFiber(String(q[3])); }} style={{ display: 'flex', alignItems: 'center', gap: 7, padding: '9px 13px', borderRadius: 14, background: C.card, border: `1px solid ${name === q[1] ? HONEY : C.line}`, color: C.text, cursor: 'pointer', fontFamily: body, fontSize: 13.5 }}>
                <span style={{ fontSize: 16 }}>{q[0]}</span>{q[1]}<span style={{ color: C.mute, fontSize: 12 }}>{q[2]}</span>
              </button>
            ))}
          </div>
        </div>
        <div style={{ padding: '12px 18px 20px' }}>
          <button onClick={add} disabled={!ready} style={{ width: '100%', background: ready ? C.neon : 'rgba(93,255,155,0.2)', color: ready ? C.ink : C.mute, border: 'none', borderRadius: 16, padding: '15px 0', fontFamily: disp, fontWeight: 700, fontSize: 16, cursor: ready ? 'pointer' : 'default' }}>Add to today</button>
        </div>
      </div>
    );
  }
  function DayRecap({ day, onBack }) {
    const eatenW = Math.max(0, Math.min(100, day.eaten / day.budget * 100));
    const MB = ({ label, g, t, col }) => (
      <div style={{ flex: 1 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11.5, marginBottom: 5 }}><span style={{ color: C.mute }}>{label}</span><span style={{ fontFamily: disp, fontWeight: 600 }}>{g}g</span></div>
        <div style={{ height: 6, borderRadius: 3, background: C.track, overflow: 'hidden' }}><div style={{ width: Math.min(100, g / t * 100) + '%', height: '100%', background: col, borderRadius: 3 }} /></div>
      </div>
    );
    return (
      <div style={{ marginTop: 14 }}>
        <div style={{ borderRadius: 24, background: 'linear-gradient(150deg, rgba(255,178,92,0.16), rgba(93,255,155,0.05))', border: `1px solid ${C.line}`, padding: 20 }}>
          <div style={{ fontSize: 12.5, color: C.mute }}>Energy eaten</div>
          <div style={{ fontFamily: disp, fontWeight: 800, fontSize: 38, letterSpacing: -1.2, lineHeight: 1.05 }}>{day.eaten.toLocaleString()}<span style={{ fontSize: 15, color: C.mute, fontWeight: 600 }}> / {day.budget.toLocaleString()} kcal</span></div>
          <div style={{ height: 14, borderRadius: 7, background: C.track, overflow: 'hidden', marginTop: 14 }}><div style={{ width: eatenW + '%', height: '100%', background: 'linear-gradient(90deg,#ffb25c,#ff9e7d)', borderRadius: 7 }} /></div>
          <div style={{ display: 'flex', gap: 12, marginTop: 16 }}>
            <MB label="Protein" g={day.protein} t={day.pT} col={C.neon} />
            <MB label="Carbs" g={day.carbs} t={day.cT} col={HONEY} />
            <MB label="Fat" g={day.fat} t={day.fT} col={C.coral} />
            <MB label="Fiber" g={day.fiber} t={day.fbT} col={LEAF} />
          </div>
        </div>
        <div style={{ marginTop: 14, display: 'flex', gap: 11, alignItems: 'flex-start', background: 'rgba(255,178,92,0.1)', border: '1px solid rgba(255,178,92,0.22)', borderRadius: 16, padding: '14px 16px' }}>
          <Icon d={icons.sparkles} size={16} color={HONEY} />
          <div style={{ fontSize: 13.5, color: C.text, lineHeight: 1.45 }}>{day.insight}</div>
        </div>
        <div style={{ fontFamily: disp, fontWeight: 700, fontSize: 18, marginTop: 22, marginBottom: 10 }}>Meals</div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          {day.meals.map((m, i) => (
            <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 13, background: C.card, border: `1px solid ${C.line}`, borderRadius: 18, padding: '13px 15px' }}>
              <div style={{ width: 40, height: 40, borderRadius: 12, background: 'rgba(255,178,92,0.12)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 22, flexShrink: 0 }}>{m.emoji}</div>
              <div style={{ flex: 1, minWidth: 0 }}><div style={{ fontFamily: disp, fontWeight: 600, fontSize: 14.5 }}>{m.slot}</div><div style={{ fontSize: 12, color: C.mute, marginTop: 1 }}>{m.time}</div></div>
              <span style={{ fontFamily: disp, fontWeight: 700, fontSize: 15 }}>{m.kcal}</span>
            </div>
          ))}
        </div>
        <button onClick={onBack} style={{ marginTop: 20, width: '100%', background: C.card, color: C.text, border: `1px solid ${C.line}`, borderRadius: 16, padding: '14px 0', fontFamily: disp, fontWeight: 700, fontSize: 15, cursor: 'pointer' }}>\u2190 Back to today</button>
      </div>
    );
  }

  // ---- Fuel main screen -----------------------------------------------------
  function Fuel({ go, openVitD }) {
    const f = H.fuel, M = f.macros;
    const [logged, setLogged] = React.useState([]);
    const [open, setOpen] = React.useState(false);
    const [toast, setToast] = React.useState(null);
    const [showExport, setShowExport] = React.useState(false);
    const [supps, setSupps] = React.useState(() => f.supplements.map((s) => s.taken));
    const [dayOffset, setDayOffset] = React.useState(0);
    const [menuOpen, setMenuOpen] = React.useState(false);
    const [showManual, setShowManual] = React.useState(false);
    const day = dayOffset !== 0 ? synthDay(dayOffset) : null;

    const eaten = f.calories.eaten + logged.reduce((s, x) => s + x.kcal, 0);
    const fiber = M.fiber.g + logged.reduce((s, x) => s + (x.fiber || 0), 0);
    const remaining = Math.max(0, f.calories.target - eaten);
    const gut = window.NuvoGut ? window.NuvoGut.gutIndex(f.gut) : { index: 60, state: 'Building', drivers: [], lever: { label: '' }, leverTip: '' };
    const tile = theme.mode === 'light' ? 'rgba(20,32,26,0.04)' : 'rgba(255,255,255,0.04)';
    const onAdd = (item) => {
      setLogged((l) => [...l, item]); setOpen(false);
      setToast({ msg: `Added ${item.name}`, fiber: item.fiber || 0 });
      setTimeout(() => setToast(null), 2600);
    };

    return (
      <div style={{ padding: '0 18px 28px', position: 'relative' }}>
        <DateNav offset={dayOffset} setOffset={(o) => { setDayOffset(o); setMenuOpen(false); }} menuOpen={menuOpen} setMenuOpen={setMenuOpen} />
        {menuOpen && <DayMenu offset={dayOffset} onPick={(o) => { setDayOffset(o); setMenuOpen(false); }} onClose={() => setMenuOpen(false)} />}
        {dayOffset !== 0 ? (
          <DayRecap day={day} onBack={() => setDayOffset(0)} />
        ) : (
        <>
        <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', marginTop: 8 }}>
          <div style={{ fontFamily: disp, fontWeight: 700, fontSize: 30, letterSpacing: -0.7 }}>Fuel</div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 13.5, color: HONEY }}><Icon d={icons.flame} size={15} color={HONEY} /> {f.streak}-day streak</div>
        </div>

        {/* calorie hero — energy balance */}
        {(() => {
          const budget = f.calories.target + f.calories.burned;
          const eatenW = Math.max(0, Math.min(100, eaten / budget * 100));
          const tick = Math.max(0, Math.min(100, f.calories.target / budget * 100));
          return (
            <div style={{ marginTop: 14, borderRadius: 26, background: 'linear-gradient(150deg, rgba(93,255,155,0.14), rgba(139,184,255,0.05))', border: `1px solid ${C.line}`, padding: 22 }}>
              <div style={{ display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between' }}>
                <div>
                  <div style={{ fontSize: 12.5, color: C.mute }}>Energy left today</div>
                  <div style={{ fontFamily: disp, fontWeight: 800, fontSize: 42, letterSpacing: -1.5, lineHeight: 1.05 }}>{remaining.toLocaleString()}<span style={{ fontSize: 16, color: C.mute, fontWeight: 600 }}> kcal</span></div>
                </div>
                <div style={{ textAlign: 'right', fontSize: 12, color: C.mute, lineHeight: 1.35 }}>{Math.round(eatenW)}% of<br />your budget</div>
              </div>
              {/* energy bar with a target marker; space past the marker = earned back by activity */}
              <div style={{ position: 'relative', marginTop: 18 }}>
                <div style={{ height: 16, borderRadius: 8, background: C.track, overflow: 'hidden' }}>
                  <div style={{ width: eatenW + '%', height: '100%', background: 'linear-gradient(90deg,#5dff9b,#3fd97f)', borderRadius: 8, transition: 'width .7s cubic-bezier(.2,.7,.2,1)' }} />
                </div>
                <div style={{ position: 'absolute', top: -3, bottom: -3, left: tick + '%', width: 2, background: C.text, opacity: 0.5, transform: 'translateX(-1px)' }} />
              </div>
              <div style={{ position: 'relative', height: 14, marginTop: 3 }}>
                <span style={{ position: 'absolute', left: tick + '%', transform: 'translateX(-50%)', fontSize: 9.5, color: C.mute, whiteSpace: 'nowrap' }}>target</span>
              </div>
              <div style={{ display: 'flex', gap: 18, marginTop: 6, flexWrap: 'wrap' }}>
                {[['Eaten', eaten.toLocaleString(), C.neon], ['Burned', '+' + f.calories.burned, C.coral], ['Budget', budget.toLocaleString(), C.mute]].map(([l, v, col]) => (
                  <div key={l} style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
                    <span style={{ width: 9, height: 9, borderRadius: 3, background: col }} />
                    <span style={{ fontSize: 12.5, color: C.mute }}>{l}</span>
                    <span style={{ fontFamily: disp, fontWeight: 700, fontSize: 13.5 }}>{v}</span>
                  </div>
                ))}
              </div>
            </div>
          );
        })()}

        {/* Nuvo intelligence — food × your biology */}
        <div style={{ marginTop: 14, borderRadius: 22, border: '1px solid rgba(93,255,155,0.28)', background: 'linear-gradient(150deg, rgba(93,255,155,0.12), rgba(139,184,255,0.04))', padding: 18 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 9 }}>
            <span style={{ width: 26, height: 26, borderRadius: 8, background: 'rgba(93,255,155,0.18)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><Icon d={icons.sparkles} size={15} color={C.neon} /></span>
            <span style={{ fontFamily: disp, fontWeight: 700, fontSize: 15 }}>Nuvo</span>
            <span style={{ fontSize: 11.5, color: C.mute, marginLeft: 'auto' }}>food × your biology</span>
          </div>
          <div style={{ fontSize: 13.5, color: C.text, lineHeight: 1.5, marginTop: 11 }}>Protein’s on pace for recovery. <b style={{ color: LEAF }}>Fiber is trailing</b>, and it’s the lever on three of your markers.</div>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginTop: 12 }}>
            {[['Fiber ↘', 'LDL · glucose · CRP', C.coral], ['Protein ✓', 'lean mass', C.neon], ['Omega-3 ↘', 'triglycerides', C.amber]].map(([a, b, col]) => (
              <div key={a} style={{ display: 'flex', flexDirection: 'column', background: tile, borderRadius: 12, padding: '8px 11px' }}>
                <span style={{ fontSize: 12.5, fontWeight: 700, color: col }}>{a}</span>
                <span style={{ fontSize: 11, color: C.mute, marginTop: 1 }}>{b}</span>
              </div>
            ))}
          </div>
        </div>

        {/* ONE unified capture CTA */}
        <button onClick={() => setOpen(true)} style={{ marginTop: 14, width: '100%', display: 'flex', alignItems: 'center', gap: 14, padding: '16px 18px', borderRadius: 20, border: 'none', background: C.neon, color: C.ink, cursor: 'pointer', textAlign: 'left' }}>
          <div style={{ width: 44, height: 44, borderRadius: 14, background: 'rgba(6,19,13,0.14)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
            <Icon d={icons.camera} size={24} color={C.ink} />
          </div>
          <div style={{ flex: 1 }}>
            <div style={{ fontFamily: disp, fontWeight: 700, fontSize: 16 }}>Log a meal</div>
            <div style={{ fontSize: 12.5, opacity: 0.78 }}>Snap, then say it in any language</div>
          </div>
          <Icon d={icons.mic} size={20} color={C.ink} />
        </button>

        {/* Macros — Protein · Fats · Carbs · Fiber (each explicit) */}
        <NutrientCard icon={icons.dumbbell} color={C.neon} title="Protein" tag="muscle & repair"
          bar={{ g: M.protein.g, target: M.protein.target, label: 'Protein today' }}
          stats={[{ big: M.protein.perKg, unit: ' g/kg', sub: `target ${M.protein.perKgTarget}` }, { big: M.protein.complete, unit: '%', sub: 'complete protein' }]} />

        <NutrientCard icon={icons.flame} color={C.coral} title="Fats" tag="hormones & brain"
          bar={{ g: M.fat.g, target: M.fat.target, label: 'Fat today' }}
          stats={[{ big: M.fat.omega3, unit: 'g', sub: `Omega-3 · aim ${M.fat.omega3Target}g`, color: LEAF }, { big: M.fat.sat, unit: 'g', sub: `Saturated · cap ${M.fat.satCap}g` }]} />

        <NutrientCard icon={icons.leaf} color={LEAF} title="Fiber" tag="feeds your gut"
          bar={{ g: fiber, target: M.fiber.target, label: 'Fiber today' }}
          stats={[{ big: 3, sub: 'markers it moves', color: LEAF }, { big: Math.max(0, M.fiber.target - fiber), unit: 'g', sub: 'to close the gap' }]} />

        {/* carbs — simple bar */}
        <div style={{ marginTop: 16, background: C.card, border: `1px solid ${C.line}`, borderRadius: 22, padding: 18 }}>
          <Bar g={M.carbs.g} target={M.carbs.target} color={M.carbs.color} label="Carbs" />
        </div>

        {/* GUT — its own presentation, heading inside the block */}
        <div id="sec-gut" style={{ marginTop: 26, borderRadius: 24, overflow: 'hidden', border: `1px solid ${C.line}`, background: 'linear-gradient(168deg, rgba(93,255,155,0.09), rgba(139,184,255,0.045))' }}>
          <div style={{ padding: '20px 18px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 6 }}>
              <span style={{ width: 30, height: 30, borderRadius: 9, background: 'rgba(93,255,155,0.16)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}><Icon d={icons.leaf} size={17} color={C.neon} /></span>
              <span style={{ fontFamily: disp, fontWeight: 800, fontSize: 22, letterSpacing: -0.4 }}>Gut</span>
              <span style={{ fontSize: 12.5, color: C.mute, marginLeft: 'auto' }}>your second brain</span>
            </div>
            <GutBloom plants={f.gut.plants} target={f.gut.plantsTarget} state={gut.state} color={C.neon} />
            <div style={{ textAlign: 'center', fontSize: 13, color: C.mute, marginTop: 8, lineHeight: 1.5, padding: '0 4px' }}>A more varied plate grows a more diverse microbiome. Yours is <b style={{ color: C.text }}>{gut.state.toLowerCase()}</b>. Keep adding new plants.</div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 9, marginTop: 18 }}>
              {gut.drivers.map((d) => (
                <div key={d.key} style={{ display: 'flex', alignItems: 'center', gap: 11 }}>
                  <span style={{ width: 88, fontSize: 12, color: C.mute }}>{d.label}</span>
                  <div style={{ flex: 1, height: 7, background: C.track, borderRadius: 4, overflow: 'hidden' }}><div style={{ width: Math.max(4, d.pct) + '%', height: '100%', background: d.good ? C.neon : C.amber, borderRadius: 4, transition: 'width .6s ease' }} /></div>
                  <span style={{ fontSize: 12, color: C.text, minWidth: 66, textAlign: 'right' }}>{d.value}</span>
                </div>
              ))}
            </div>

            <div style={{ marginTop: 16, display: 'flex', gap: 11, alignItems: 'flex-start', background: tile, borderRadius: 14, padding: '13px 15px' }}>
              <span style={{ width: 30, height: 30, borderRadius: 9, background: 'rgba(139,184,255,0.14)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}><Icon d={icons.me} size={16} color={LEAF} /></span>
              <div>
                <div style={{ fontSize: 13.5, color: C.text, lineHeight: 1.45 }}><b>{f.gut.brain.note}.</b></div>
                <div style={{ fontSize: 12, color: C.mute, marginTop: 3 }}>Fiber feeds the gut-brain axis. Calmer days follow.</div>
              </div>
            </div>

            <div style={{ marginTop: 13, display: 'flex', alignItems: 'flex-start', gap: 9, fontSize: 12.5, color: C.neon, lineHeight: 1.45 }}><Icon d={icons.sparkles} size={14} color={C.neon} /><span>{gut.leverTip}</span></div>

            <div style={{ fontSize: 11, color: C.mute, textAlign: 'center', marginTop: 16, lineHeight: 1.5 }}>Built from plant diversity, fiber, fermented foods and consistency. American Gut Project (2018) · Stanford fermented-foods study (2021).</div>
          </div>
        </div>

        {/* today's meals */}
        <div style={{ fontFamily: disp, fontWeight: 700, fontSize: 18, marginTop: 24, marginBottom: 10 }}>Today</div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          {[...f.meals, ...logged.map((l) => ({ time: 'just now', slot: l.name, kcal: l.kcal, emoji: l.emoji, items: [] }))].map((m, i) => (
            <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 13, background: C.card, border: `1px solid ${C.line}`, borderRadius: 18, padding: '13px 15px', animation: i >= f.meals.length ? 'nvpop .4s ease both' : 'none' }}>
              <div style={{ width: 40, height: 40, borderRadius: 12, background: 'rgba(93,255,155,0.1)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                {m.emoji ? <span style={{ fontSize: 22 }}>{m.emoji}</span> : <Icon d={icons.camera} size={17} color={C.neon} />}
              </div>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontFamily: disp, fontWeight: 600, fontSize: 14.5, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{m.slot}</div>
                <div style={{ fontSize: 12, color: C.mute, marginTop: 1, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{m.items && m.items.length ? m.items.map((x) => x.n).join(' · ') : m.time}</div>
              </div>
              <span style={{ fontFamily: disp, fontWeight: 700, fontSize: 15 }}>{m.kcal}</span>
            </div>
          ))}
        </div>

        <button onClick={() => setShowManual(true)} style={{ marginTop: 10, width: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8, padding: '13px 0', borderRadius: 16, border: `1px dashed ${C.line}`, background: 'transparent', color: C.mute, cursor: 'pointer', fontFamily: body, fontSize: 14 }}>
          <Icon d="M12 5v14M5 12h14" size={16} color={HONEY} /> Add food manually
        </button>

        {/* supplements \u2192 forecasts */}
        <div style={{ fontFamily: disp, fontWeight: 700, fontSize: 18, marginTop: 24, marginBottom: 10 }}>Supplements</div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          {f.supplements.map((s, i) => (
            <div key={s.name} onClick={() => setSupps((v) => v.map((x, j) => (j === i ? !x : x)))} style={{ display: 'flex', alignItems: 'center', gap: 13, background: C.card, border: `1px solid ${supps[i] ? 'rgba(93,255,155,0.3)' : C.line}`, borderRadius: 18, padding: '13px 15px', cursor: 'pointer' }}>
              <span style={{ width: 26, height: 26, borderRadius: 13, border: `2px solid ${supps[i] ? C.neon : C.line}`, background: supps[i] ? C.neon : 'transparent', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                {supps[i] && <Icon d="M2.5 7.5l3 3 6-7" size={13} color={C.ink} sw={2.5} />}
              </span>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontFamily: disp, fontWeight: 600, fontSize: 14.5 }}>{s.name} <span style={{ color: C.mute, fontWeight: 400, fontSize: 12.5 }}>· {s.dose}</span></div>
                <div style={{ fontSize: 12, color: C.neon, marginTop: 1 }}>{s.effect}</div>
              </div>
              {s.marker === 'Vitamin D' && <span onClick={(e) => { e.stopPropagation(); openVitD && openVitD(); }} style={{ fontSize: 12, color: C.amber, fontWeight: 600 }}>Sun ›</span>}
            </div>
          ))}
        </div>

        {/* export */}
        <button onClick={() => setShowExport(true)} style={{ marginTop: 22, width: '100%', display: 'flex', alignItems: 'center', gap: 12, padding: '15px 18px', borderRadius: 18, border: `1px solid ${C.line}`, background: C.card, color: C.text, cursor: 'pointer', textAlign: 'left' }}>
          <span style={{ width: 40, height: 40, borderRadius: 12, background: 'rgba(139,184,255,0.14)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}><Icon d={icons.file || icons.share} size={19} color={LEAF} /></span>
          <div style={{ flex: 1 }}><div style={{ fontFamily: disp, fontWeight: 700, fontSize: 15 }}>Export Fuel report</div><div style={{ fontSize: 12.5, color: C.mute }}>A clean PDF of macros, gut & supplements</div></div>
          <Icon d={icons.chev} size={18} color={C.mute} />
        </button>
        </>
        )}

        {toast && (
          <div style={{ position: 'fixed', left: '50%', bottom: 96, transform: 'translateX(-50%)', zIndex: 30, background: C.cardSolid || '#0c1c14', border: '1px solid rgba(93,255,155,0.3)', borderRadius: 16, padding: '12px 18px', display: 'flex', alignItems: 'center', gap: 10, boxShadow: '0 10px 30px rgba(0,0,0,0.4)', animation: 'nvpop .35s ease both', whiteSpace: 'nowrap' }}>
            <Icon d="M4 12l5 5L20 6" size={16} color={C.neon} sw={3} />
            <span style={{ fontSize: 14, fontWeight: 600 }}>{toast.msg}</span>
            {toast.fiber > 0 && <span style={{ fontSize: 13, color: LEAF }}>+{toast.fiber}g fiber 🌱</span>}
          </div>
        )}

        {open && <CaptureSheet onClose={() => setOpen(false)} onAdd={onAdd} />}
        {showManual && <ManualSheet onClose={() => setShowManual(false)} onAdd={onAdd} />}
        {showExport && <ExportSheet f={f} gut={gut} onClose={() => setShowExport(false)} />}
      </div>
    );
  }

  // ---- Sun → Vitamin D detail (how indoor vs outdoor is decided) ------------
  function SunDetail({ back }) {
    const s = H.sun;
    let blocks = s.blocks;
    if (window.NuvoSun && (blocks[0].iu == null)) {
      blocks = window.NuvoSun.dailySynthesis(s.blocks, { lat: s.lat, dayOfYear: s.dayOfYear, skinType: s.skinType }).blocks;
    }
    const sunIU = blocks.reduce((a, b) => a + (b.iu || 0), 0);
    const serum = s.today.serum, band = s.serumBand;
    return (
      <div style={{ padding: '0 18px 28px' }}>
        <button onClick={back} style={{ display: 'flex', alignItems: 'center', gap: 6, background: 'none', border: 'none', color: C.text, cursor: 'pointer', fontFamily: body, fontSize: 14, padding: '6px 0', marginTop: 6 }}>
          <Icon d={icons.back} size={20} /> Back
        </button>
        <div style={{ fontFamily: disp, fontWeight: 700, fontSize: 30, letterSpacing: -0.6, marginTop: 4 }}>Sun &amp; Vitamin D</div>
        <div style={{ fontSize: 13, color: C.mute, marginTop: 3 }}>Estimated with zero logging · {s.place} · skin {s.skinLabel}</div>

        <div style={{ marginTop: 16, borderRadius: 26, background: 'linear-gradient(150deg, rgba(255,203,92,0.18), rgba(93,255,155,0.05))', border: `1px solid ${C.line}`, padding: 22 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 18 }}>
            <div style={{ width: 56, height: 56, borderRadius: 16, background: 'rgba(255,203,92,0.16)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}><Icon d={icons.sun} size={28} color={C.amber} /></div>
            <div style={{ flex: 1 }}>
              <div style={{ display: 'flex', alignItems: 'baseline', gap: 8 }}>
                <span style={{ fontFamily: disp, fontWeight: 800, fontSize: 38, letterSpacing: -1, color: C.amber }}>+{sunIU}</span>
                <span style={{ fontSize: 15, color: C.mute }}>IU from sun today</span>
              </div>
              <div style={{ fontSize: 13, color: C.mute, marginTop: 2 }}>{s.today.outdoorMin} min outdoors · UV peaked at {s.today.uvPeak}</div>
            </div>
          </div>
        </div>

        <div style={{ marginTop: 16, background: C.card, border: `1px solid ${C.line}`, borderRadius: 22, padding: 18 }}>
          <div style={{ fontFamily: disp, fontWeight: 700, fontSize: 16, marginBottom: 12 }}>How we know you were in the sun</div>
          {[[icons.sun, 'Light level', 'Your phone\u2019s light sensor reads real sun at 10,000\u201360,000 lux. A bright window is only ~400 lux \u2014 so a desk by a window doesn\u2019t count.'],
            [icons.gauge, 'UV index', 'A UV index of 3+ is needed to make Vitamin D. At dusk the sky is bright but UV is ~1, so it makes none.'],
            [icons.walk, 'Sun angle + time outside', 'GPS and your steps confirm you were outdoors, and the sun\u2019s height (from the clock + your location) sets how strong the UVB was.']].map(([d, t, sub], i) => (
            <div key={i} style={{ display: 'flex', gap: 12, marginBottom: i < 2 ? 14 : 0 }}>
              <div style={{ width: 34, height: 34, borderRadius: 10, background: 'rgba(255,203,92,0.12)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}><Icon d={d} size={16} color={C.amber} /></div>
              <div style={{ flex: 1 }}>
                <div style={{ fontFamily: disp, fontWeight: 600, fontSize: 14.5 }}>{t}</div>
                <div style={{ fontSize: 13, color: C.mute, lineHeight: 1.45, marginTop: 2 }}>{sub}</div>
              </div>
            </div>
          ))}
        </div>

        <div style={{ fontFamily: disp, fontWeight: 700, fontSize: 18, marginTop: 24, marginBottom: 10 }}>Your day, decoded</div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          {blocks.map((b, i) => {
            const counted = b.counted != null ? b.counted : (b.iu || 0) > 0;
            return (
              <div key={i} style={{ background: C.card, border: `1px solid ${counted ? 'rgba(255,203,92,0.3)' : C.line}`, borderRadius: 18, padding: '14px 16px' }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                  <div style={{ fontFamily: disp, fontWeight: 600, fontSize: 15 }}>{b.label}</div>
                  <div style={{ fontSize: 12.5, color: C.mute }}>{b.start}–{b.end}</div>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 14, marginTop: 9, flexWrap: 'wrap' }}>
                  <span style={{ fontSize: 12, color: C.mute }}><Icon d={icons.sun} size={12} color={C.mute} /> {(b.lux / 1000).toFixed(b.lux < 1000 ? 1 : 0)}k lux</span>
                  <span style={{ fontSize: 12, color: C.mute }}>UV {b.uvIndex}</span>
                  <span style={{ fontSize: 12, color: C.mute }}>{b.place}</span>
                  <span style={{ marginLeft: 'auto', fontSize: 12.5, fontWeight: 600, color: counted ? C.amber : C.mute, background: counted ? 'rgba(255,203,92,0.14)' : (theme.mode === 'light' ? 'rgba(20,32,26,0.05)' : 'rgba(255,255,255,0.05)'), padding: '4px 11px', borderRadius: 20 }}>
                    {counted ? `+${b.iu} IU` : 'No UVB'}
                  </span>
                </div>
                <div style={{ fontSize: 12, color: C.mute, marginTop: 9, lineHeight: 1.4 }}>{b.reason}</div>
              </div>
            );
          })}
        </div>

        <div style={{ marginTop: 18, background: C.card, border: `1px solid ${C.line}`, borderRadius: 22, padding: 18 }}>
          <div style={{ fontFamily: disp, fontWeight: 700, fontSize: 16 }}>Sun + your D3 → forecast</div>
          <p style={{ fontSize: 13.5, color: C.mute, lineHeight: 1.5, marginTop: 8 }}>
            Today\u2019s <b style={{ color: C.amber }}>+{sunIU} IU</b> from sun plus your <b style={{ color: C.text }}>60,000 IU weekly D3</b> feed your serum estimate, now <b style={{ color: C.text }}>{serum} ng/mL</b> — climbing toward the {band[0]}–{band[1]} optimal band. Every blood draw re-anchors it.
          </p>
          <div style={{ display: 'flex', gap: 10, marginTop: 14 }}>
            <div style={{ flex: 1, background: theme.mode === 'light' ? 'rgba(20,32,26,0.04)' : 'rgba(255,255,255,0.04)', borderRadius: 14, padding: '11px 13px' }}>
              <div style={{ fontFamily: disp, fontWeight: 700, fontSize: 18 }}>{serum}<span style={{ fontSize: 12, color: C.mute }}> ng/mL</span></div>
              <div style={{ fontSize: 11.5, color: C.mute }}>Estimated now</div>
            </div>
            <div style={{ flex: 1, background: theme.mode === 'light' ? 'rgba(20,32,26,0.04)' : 'rgba(255,255,255,0.04)', borderRadius: 14, padding: '11px 13px' }}>
              <div style={{ fontFamily: disp, fontWeight: 700, fontSize: 18, color: C.neon }}>~10 wks</div>
              <div style={{ fontSize: 11.5, color: C.mute }}>To optimal</div>
            </div>
          </div>
        </div>
        <div style={{ fontSize: 12, color: C.mute, textAlign: 'center', marginTop: 16, lineHeight: 1.5 }}>An estimate, not a blood test — re-anchored every time you draw labs.</div>
      </div>
    );
  }

  if (!document.getElementById('nv-fuel-kf')) {
    const st = document.createElement('style'); st.id = 'nv-fuel-kf';
    st.textContent = '@keyframes nvspin{to{transform:rotate(360deg)}}@keyframes nvpop{from{transform:scale(.6);opacity:0}to{transform:scale(1);opacity:1}}@keyframes nvbar{to{height:42px}}@keyframes nvbloom{0%{transform:scale(.2);opacity:0}100%{transform:scale(1);opacity:1}}@keyframes nvcore{0%,100%{transform:scale(1);opacity:.85}50%{transform:scale(1.12);opacity:1}}@keyframes nvabsorb{0%{transform:scale(1);opacity:1}60%{transform:scale(.86) translateY(-6px);opacity:.9}100%{transform:scale(.32) translateY(-46px);opacity:.12}}@keyframes nvflydown{0%{transform:translateY(0) scale(1);opacity:1}70%{opacity:1}100%{transform:translateY(340px) scale(.3);opacity:0}}@keyframes nvpulse{0%,100%{box-shadow:0 0 0 0 rgba(93,255,155,0)}50%{box-shadow:0 0 0 12px rgba(93,255,155,0.14)}}@keyframes nvrise{from{transform:translateY(8px);opacity:0}to{transform:translateY(0);opacity:1}}';
    document.head.appendChild(st);
  }

  Object.assign(window, { NuvoFuel: Fuel, NuvoSunDetail: SunDetail });
})();

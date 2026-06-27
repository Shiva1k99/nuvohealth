/* Nuvo AI — contextual health assistant. Opens from the Vitality score. */
(function () {
  const H = window.HEALTH;
  const { C, disp, body, icons, Icon } = window.NV;

  const rec = (H.metrics && H.metrics.recovery && H.metrics.recovery.value) || H.readiness || 74;
  const watch = (H.biomarkers || []).filter((b) => ['low', 'high', 'watch'].includes(b.status));

  function answer(topic) {
    switch (topic) {
      case 'why':
        return `Your Vitality is ${H.vitality}. It blends three signals: recovery (${rec}%), last night's sleep, and your recent activity. Recovery is your strongest driver right now — your nervous system is well-rested, so the score moved up.`;
      case 'today':
        return H.dailyInsight ? H.dailyInsight.body : `Recovery is solid at ${rec}%. A good day to train with intent — keep hydration up and aim for an early night.`;
      case 'attention':
        if (!watch.length) return `Nothing urgent — every marker we track is in range. Keep doing what you're doing.`;
        return `A couple of markers are drifting:\n` + watch.map((b) => `•  ${b.name} — ${b.value} ${b.unit} (ideal ${b.range}). ${b.status === 'low' ? 'Below' : b.status === 'high' ? 'Above' : 'Near the edge of'} ideal, but trending the right way.`).join('\n');
      case 'train':
        return rec >= 65
          ? `Yes — recovery ${rec}% is a green light. Your body can handle a normal-to-slightly-harder session today. Push your main lifts a touch, and stop a rep short of failure.`
          : `Go easy today — recovery is ${rec}%. Train light, focus on technique, and prioritise sleep tonight.`;
      default:
        return `Based on your recent data you're trending well — recovery ${rec}% and your daily read is "${H.dailyInsight ? H.dailyInsight.title : 'on track'}." Ask me about your sleep, recovery, biomarkers, or what to do today.`;
    }
  }

  const CHIPS = [
    ['Why is my score ' + H.vitality + '?', 'why'],
    ['What should I focus on today?', 'today'],
    ['What needs attention?', 'attention'],
    ['Am I ready to train?', 'train'],
  ];

  function Assistant({ back }) {
    const [msgs, setMsgs] = React.useState([
      { who: 'ai', text: `Hi ${H.first} — I'm Nuvo AI. I've read your latest data. Your Vitality is ${H.vitality}, recovery ${rec}%. What would you like to know?` },
    ]);
    const [text, setText] = React.useState('');
    const [typing, setTyping] = React.useState(false);
    const endRef = React.useRef(null);
    React.useEffect(() => { if (endRef.current) endRef.current.scrollTop = endRef.current.scrollHeight; }, [msgs, typing]);

    const respond = (topic) => {
      setTyping(true);
      setTimeout(() => { setTyping(false); setMsgs((m) => [...m, { who: 'ai', text: answer(topic) }]); }, 480);
    };
    const ask = (label, topic) => { setMsgs((m) => [...m, { who: 'me', text: label }]); respond(topic); };
    const send = () => {
      if (!text.trim()) return;
      const t = text.trim(); setText('');
      const topic = /score|vitality|why/i.test(t) ? 'why' : /today|do|focus|should/i.test(t) ? 'today' : /attention|wrong|bad|worry|marker|blood/i.test(t) ? 'attention' : /train|workout|ready|gym|lift/i.test(t) ? 'train' : 'default';
      setMsgs((m) => [...m, { who: 'me', text: t }]); respond(topic);
    };

    return (
      <div style={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '2px 18px 12px' }}>
          <div style={{ width: 36, height: 36, borderRadius: 18, background: 'linear-gradient(140deg,#5dff9b,#2f9e8f)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
            <Icon d={icons.sparkles} size={19} color={C.ink} />
          </div>
          <div style={{ flex: 1 }}>
            <div style={{ fontFamily: disp, fontWeight: 700, fontSize: 17 }}>Nuvo AI</div>
            <div style={{ fontSize: 11.5, color: C.neon }}>● reading your live data</div>
          </div>
          <button onClick={back} aria-label="Close assistant" style={{ background: 'none', border: 'none', color: C.mute, cursor: 'pointer', fontSize: 22, lineHeight: 1, padding: 4 }}>✕</button>
        </div>

        <div ref={endRef} className="nv-scroll" style={{ flex: 1, overflowY: 'auto', padding: '6px 18px', display: 'flex', flexDirection: 'column', gap: 11 }}>
          {msgs.map((mm, i) => (
            <div key={i} style={{ alignSelf: mm.who === 'me' ? 'flex-end' : 'flex-start', maxWidth: '86%' }}>
              <div style={{ whiteSpace: 'pre-wrap', background: mm.who === 'me' ? C.neon : C.card, color: mm.who === 'me' ? C.ink : C.text, border: mm.who === 'me' ? 'none' : `1px solid ${C.line}`, borderRadius: 18, borderBottomRightRadius: mm.who === 'me' ? 5 : 18, borderBottomLeftRadius: mm.who === 'me' ? 18 : 5, padding: '11px 14px', fontSize: 14, lineHeight: 1.5, fontWeight: mm.who === 'me' ? 600 : 400 }}>{mm.text}</div>
            </div>
          ))}
          {typing && (
            <div style={{ alignSelf: 'flex-start', background: C.card, border: `1px solid ${C.line}`, borderRadius: 18, borderBottomLeftRadius: 5, padding: '13px 16px', display: 'flex', gap: 4 }}>
              {[0, 1, 2].map((d) => <span key={d} style={{ width: 6, height: 6, borderRadius: 3, background: C.mute, opacity: 0.5 }} />)}
            </div>
          )}
        </div>

        <div style={{ display: 'flex', gap: 8, overflowX: 'auto', padding: '10px 18px 8px' }} className="nv-scroll">
          {CHIPS.map(([label, topic]) => (
            <button key={topic} onClick={() => ask(label, topic)} style={{ whiteSpace: 'nowrap', background: C.card, border: `1px solid ${C.line}`, color: C.text, borderRadius: 20, padding: '8px 14px', fontSize: 12.5, cursor: 'pointer', fontFamily: body, flexShrink: 0 }}>{label}</button>
          ))}
        </div>

        <div style={{ display: 'flex', gap: 8, padding: '4px 18px 14px' }}>
          <input value={text} onChange={(e) => setText(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && send()} aria-label="Ask Nuvo about your health" placeholder="Ask Nuvo about your health…" style={{ flex: 1, background: C.card, border: `1px solid ${C.line}`, borderRadius: 22, padding: '12px 16px', color: C.text, fontFamily: body, fontSize: 14, outline: 'none' }} />
          <button onClick={send} aria-label="Send" style={{ width: 44, height: 44, borderRadius: 22, background: C.neon, border: 'none', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
            <Icon d={icons.share} size={18} color={C.ink} />
          </button>
        </div>
        <div style={{ fontSize: 10.5, color: C.mute, textAlign: 'center', padding: '0 24px 14px', lineHeight: 1.4 }}>Nuvo AI gives wellness guidance from your data — not medical advice.</div>
      </div>
    );
  }
  window.NuvoAssistant = Assistant;
})();

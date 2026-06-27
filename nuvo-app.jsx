/* Nuvo app shell — status bar, screen + overlay routing, bottom nav. */
(function () {
  const { C, disp, body, icons, Icon, theme } = window.NV;

  // Resilience: a screen-level error never white-screens the whole app.
  class ErrorBoundary extends React.Component {
    constructor(p) { super(p); this.state = { err: null }; }
    static getDerivedStateFromError(err) { return { err }; }
    render() {
      if (!this.state.err) return this.props.children;
      return (
        <div style={{ padding: '40px 28px', height: '100%', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', textAlign: 'center' }}>
          <div style={{ width: 54, height: 54, borderRadius: 27, background: 'rgba(255,138,92,0.16)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><Icon d={icons.info} size={26} color={C.coral} /></div>
          <div style={{ fontFamily: disp, fontWeight: 700, fontSize: 18, marginTop: 16 }}>This screen hit a snag</div>
          <div style={{ fontSize: 13.5, color: C.mute, marginTop: 6, maxWidth: 250, lineHeight: 1.5 }}>Your data is safe. Reload this screen to pick up where you left off.</div>
          <button onClick={() => this.setState({ err: null })} style={{ marginTop: 20, background: C.neon, color: C.ink, border: 'none', borderRadius: 14, padding: '12px 24px', fontFamily: disp, fontWeight: 700, fontSize: 14, cursor: 'pointer' }}>Reload screen</button>
        </div>
      );
    }
  }

  function NuvoHealthApp({ initialScreen = 'home', initialOverlay = null }) {
    const [screen, setScreen] = React.useState(initialScreen);
    const [overlay, setOverlay] = React.useState(initialOverlay);
    const scrollRef = React.useRef(null);
    const top = () => { if (scrollRef.current) scrollRef.current.scrollTop = 0; };
    // Lightweight, instance-scoped toast (so dead taps give honest feedback).
    const [toast, setToast] = React.useState(null);
    const toastTimer = React.useRef();
    const notify = React.useCallback((msg) => { setToast(msg); clearTimeout(toastTimer.current); toastTimer.current = setTimeout(() => setToast(null), 2400); }, []);
    // Frame-level modal (centered overlay that dims the current screen behind it).
    const [modal, setModal] = React.useState(null);
    const modalApi = React.useMemo(() => ({ open: setModal, close: () => setModal(null) }), []);
    React.useEffect(() => { setModal(null); }, [screen, overlay]);

    const go = (s) => { setOverlay(null); setScreen(s); top(); };
    const openDetail = (name) => { setScreen('blood'); setOverlay({ type: 'biomarker', name }); top(); };
    const openMetric = (key) => { setOverlay({ type: 'metric', key }); top(); };
    const openReport = () => { setOverlay({ type: 'report' }); top(); };
    const openAppointment = () => { setOverlay({ type: 'appointment' }); top(); };
    // VBT is a Pro Max feature — entry auto-routes to upgrade when locked.
    const openVBT = () => { setOverlay(window.NV.hasFeature('vbt') ? { type: 'vbt' } : { type: 'upgrade', feature: 'vbt' }); top(); };
    const openPlans = () => { setOverlay({ type: 'plans' }); top(); };
    const openUpgrade = (feature) => { setOverlay({ type: 'upgrade', feature }); top(); };
    const openAccount = () => { setOverlay({ type: 'account' }); top(); };
    const openDevices = () => { setOverlay({ type: 'devices' }); top(); };
    const openAppSettings = () => { setOverlay({ type: 'appsettings' }); top(); };
    const openVitD = () => { setOverlay({ type: 'vitd' }); top(); };
    const openAssistant = (ctx) => { setOverlay({ type: 'assistant', ctx }); top(); };
    const openActivity = (acfg) => { setOverlay({ type: 'activity', cfg: acfg }); top(); };
    const back = () => { setOverlay(null); top(); };

    let content;
    if (overlay && overlay.type === 'biomarker') content = <window.NuvoBiomarkerDetail name={overlay.name} back={back} go={go} openVitD={openVitD} />;
    else if (overlay && overlay.type === 'metric') content = <window.NuvoMetricDetail metricKey={overlay.key} back={back} />;
    else if (overlay && overlay.type === 'report') content = <window.NuvoReport back={back} />;
    else if (overlay && overlay.type === 'appointment') content = <window.NuvoAppointment back={back} />;
    else if (overlay && overlay.type === 'vbt') content = <window.NuvoVBTScreen back={back} />;
    else if (overlay && overlay.type === 'plans') content = <window.NuvoPlans back={back} />;
    else if (overlay && overlay.type === 'upgrade') content = <window.NuvoUpgrade back={back} feature={overlay.feature} openPlans={openPlans} />;
    else if (overlay && overlay.type === 'account') content = <window.NuvoAccount back={back} openPlans={openPlans} />;
    else if (overlay && overlay.type === 'devices') content = <window.NuvoDevices back={back} />;
    else if (overlay && overlay.type === 'appsettings') content = <window.NuvoAppSettings back={back} />;
    else if (overlay && overlay.type === 'vitd') content = <window.NuvoSunDetail back={back} />;
    else if (overlay && overlay.type === 'assistant') content = <window.NuvoAssistant back={back} ctx={overlay.ctx} />;
    else if (overlay && overlay.type === 'activity') content = <window.NuvoActivity back={back} cfg={overlay.cfg} />;
    else if (screen === 'home') content = <window.NuvoHome go={go} openMetric={openMetric} openReport={openReport} openDetail={openDetail} openAssistant={openAssistant} />;
    else if (screen === 'body') content = <window.NuvoBody go={go} openMetric={openMetric} />;
    else if (screen === 'fuel') content = <window.NuvoFuel go={go} openVitD={openVitD} />;
    else if (screen === 'train') content = <window.NuvoTrain openVBT={openVBT} openMetric={openMetric} openActivity={openActivity} openUpgrade={openUpgrade} />;
    else if (screen === 'blood') content = <window.NuvoBlood openDetail={openDetail} />;
    else if (screen === 'plan') content = <window.NuvoPlan openDetail={openDetail} />;
    else if (screen === 'me') content = <window.NuvoMe go={go} openReport={openReport} openAppointment={openAppointment} openVBT={openVBT} openAccount={openAccount} openDevices={openDevices} openAppSettings={openAppSettings} openPlans={openPlans} openUpgrade={openUpgrade} />;

    const nav = [['home', 'Home'], ['body', 'Body'], ['fuel', 'Fuel'], ['train', 'Train'], ['me', 'Me']];
    // hide tab chrome when a full-screen flow (appointment) is up
    const immersive = overlay && (overlay.type === 'appointment' || overlay.type === 'activity' || overlay.type === 'assistant' || overlay.type === 'upgrade');

    const navKey = overlay ? 'o-' + overlay.type + '-' + (overlay.feature || overlay.name || overlay.key || '') : 's-' + screen;
    return (
      <window.NV.NotifyCtx.Provider value={notify}>
      <window.NV.ModalCtx.Provider value={modalApi}>
      <div style={{ fontFamily: body, height: '100%', backgroundColor: C.bg, backgroundImage: theme.bgImage && theme.bgImage !== 'none' ? theme.bgImage : 'none', color: C.text, display: 'flex', flexDirection: 'column', overflow: 'hidden', position: 'relative' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '14px 22px 6px', fontSize: 13, fontWeight: 700, zIndex: 2 }}>
          <span>9:41</span>
          <span style={{ display: 'flex', gap: 6, alignItems: 'center', opacity: 0.85 }}>
            <svg width="17" height="11" viewBox="0 0 17 11" fill="currentColor"><rect x="0" y="6" width="3" height="5" rx="1"/><rect x="4.5" y="3.5" width="3" height="7.5" rx="1"/><rect x="9" y="1.5" width="3" height="9.5" rx="1"/><rect x="13.5" y="0" width="3" height="11" rx="1"/></svg>
            <svg width="22" height="11" viewBox="0 0 24 12" fill="none"><rect x="1" y="1" width="20" height="10" rx="2.5" stroke="currentColor" opacity="0.5"/><rect x="3" y="3" width="13" height="6" rx="1" fill="currentColor"/></svg>
          </span>
        </div>

        <div ref={scrollRef} className="nv-scroll" style={{ flex: 1, overflowY: 'auto' }}>
          <div key={navKey} className="nv-screen"><ErrorBoundary>{content}</ErrorBoundary></div>
        </div>

        {toast && (
          <div role="status" style={{ position: 'absolute', left: '50%', bottom: immersive ? 30 : 86, transform: 'translateX(-50%)', zIndex: 60, background: C.cardSolid || '#0c1c14', border: `1px solid ${C.line}`, borderRadius: 14, padding: '11px 18px', display: 'flex', alignItems: 'center', gap: 9, boxShadow: '0 12px 30px rgba(0,0,0,0.45)', whiteSpace: 'nowrap', maxWidth: '88%', animation: 'nvtoast .3s ease both' }}>
            <Icon d={icons.info} size={15} color={C.neon} />
            <span style={{ fontSize: 13.5, fontWeight: 600, color: C.text, overflow: 'hidden', textOverflow: 'ellipsis' }}>{toast}</span>
          </div>
        )}

        {!immersive && (
          <div style={{ display: 'flex', borderTop: `1px solid ${C.line}`, background: theme.navBg, backdropFilter: 'blur(12px)', padding: '10px 0 16px', zIndex: 2 }}>
            {nav.map(([k, label]) => {
              const on = screen === k && !overlay;
              return (
                <button key={k} onClick={() => go(k)} aria-label={label} aria-current={on ? 'page' : undefined} style={{ flex: 1, background: 'none', border: 'none', cursor: 'pointer', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 4, color: on ? C.neon : C.mute, fontFamily: 'inherit', position: 'relative' }}>
                  <span aria-hidden="true" style={{ position: 'absolute', top: -10, width: 5, height: 5, borderRadius: 3, background: C.neon, opacity: on ? 1 : 0, transform: on ? 'scale(1)' : 'scale(0.3)', transition: 'opacity .22s ease, transform .22s ease' }} />
                  <Icon d={icons[k]} size={21} color={on ? C.neon : C.mute} />
                  <span style={{ fontSize: 10, fontWeight: 600 }}>{label}</span>
                </button>
              );
            })}
          </div>
        )}

        {modal}
      </div>
      </window.NV.ModalCtx.Provider>
      </window.NV.NotifyCtx.Provider>
    );
  }

  window.NuvoHealthApp = NuvoHealthApp;
})();

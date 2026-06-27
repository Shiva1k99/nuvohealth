/* Nuvo — Profile (Me) + doctor-visit logging. */
(function () {
  const H = window.HEALTH;
  const { C, disp, body, icons, Icon, theme } = window.NV;

  function Row({ icon, title, sub, onClick, accent, right }) {
    return (
      <div onClick={onClick} style={{ background: C.card, border: `1px solid ${C.line}`, borderRadius: 20, padding: 16, display: 'flex', alignItems: 'center', gap: 13, cursor: onClick ? 'pointer' : 'default' }}>
        <div style={{ width: 40, height: 40, borderRadius: 12, background: 'rgba(93,255,155,0.12)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
          <Icon d={icon} size={19} color={accent || C.neon} />
        </div>
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ fontFamily: disp, fontWeight: 600, fontSize: 15 }}>{title}</div>
          <div style={{ fontSize: 12.5, color: C.mute, marginTop: 1 }}>{sub}</div>
        </div>
        {right || (onClick && <Icon d={icons.chev} size={16} color={C.mute} />)}
      </div>
    );
  }
  const Section = ({ title, children }) => (
    <>
      <div style={{ fontFamily: disp, fontWeight: 700, fontSize: 15, color: C.mute, marginTop: 24, marginBottom: 10, letterSpacing: 0.2 }}>{title}</div>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>{children}</div>
    </>
  );

  const Toggle = ({ on, onToggle }) => (
    <span onClick={(e) => { e.stopPropagation(); onToggle(); }} style={{ width: 44, height: 26, borderRadius: 13, background: on ? C.neon : 'rgba(255,255,255,0.12)', position: 'relative', transition: 'background .2s', cursor: 'pointer', flexShrink: 0 }}>
      <span style={{ position: 'absolute', top: 3, left: on ? 21 : 3, width: 20, height: 20, borderRadius: 10, background: on ? C.ink : '#fff', transition: 'left .2s' }} />
    </span>
  );
  function VBTCard({ onClick, on, onToggle, locked }) {
    return (
      <div onClick={onClick} style={{ position: 'relative', overflow: 'hidden', borderRadius: 20, background: 'linear-gradient(150deg, rgba(93,255,155,0.16), rgba(139,184,255,0.05))', border: `1px solid ${C.line}`, padding: 18, cursor: 'pointer' }}>
        <div style={{ position: 'absolute', top: -40, right: -20, width: 130, height: 130, background: 'radial-gradient(circle, rgba(93,255,155,0.22), transparent 65%)' }} />
        <div style={{ display: 'flex', alignItems: 'center', gap: 13, position: 'relative' }}>
          <div style={{ width: 40, height: 40, borderRadius: 12, background: 'rgba(93,255,155,0.16)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
            <Icon d={icons.dumbbell} size={20} color={C.neon} />
          </div>
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <span style={{ fontFamily: disp, fontWeight: 700, fontSize: 15 }}>Velocity-Based Training</span>
              <span style={{ fontSize: 10, fontWeight: 700, color: '#8bb8ff', background: 'rgba(139,184,255,0.16)', padding: '2px 8px', borderRadius: 20, letterSpacing: 0.5 }}>BETA</span>
            </div>
            <div style={{ fontSize: 12.5, color: C.mute, marginTop: 2 }}>Predict your 1RM from bar speed</div>
          </div>
          {locked ? <window.NV.LockChip feature="vbt" /> : <Toggle on={on} onToggle={onToggle} />}
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 5, marginTop: 12, color: C.neon, fontSize: 13, fontWeight: 600, position: 'relative' }}>
          {locked ? 'Unlock with Pro Max' : 'Open preview'} <Icon d={icons.chev} size={15} color={C.neon} />
        </div>
      </div>
    );
  }

  function Me({ go, openReport, openAppointment, openVBT, openAccount, openDevices, openAppSettings, openPlans, openUpgrade }) {
    const ap = H.appointment;
    const tier = window.NV.useTier();
    const has = (k) => window.NV.hasFeature(k, tier);
    const [beta, setBeta] = React.useState(() => { try { return Object.assign({ vbt: true, sport: false, desk: false }, JSON.parse(localStorage.getItem('nuvo.beta') || '{}')); } catch (e) { return { vbt: true, sport: false, desk: false }; } });
    React.useEffect(() => { try { localStorage.setItem('nuvo.beta', JSON.stringify(beta)); } catch (e) {} }, [beta]);
    return (
      <div style={{ padding: '0 18px 24px' }}>
        {/* profile header */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 14, marginTop: 18 }}>
          <div style={{ width: 60, height: 60, borderRadius: 30, background: 'linear-gradient(150deg, rgba(93,255,155,0.3), rgba(93,255,155,0.08))', border: `1px solid ${C.line}`, display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: disp, fontWeight: 800, fontSize: 26, color: C.neon }}>{H.first[0]}</div>
          <div style={{ flex: 1 }}>
            <div style={{ fontFamily: disp, fontWeight: 700, fontSize: 24 }}>{H.user.name}</div>
            <div style={{ fontSize: 13, color: C.mute }}>{H.user.age} · {H.user.city} · member since Jan</div>
          </div>
          <Icon d={icons.settings} size={20} color={C.mute} />
        </div>

        {/* next appointment hero */}
        <div style={{ marginTop: 20, position: 'relative', overflow: 'hidden', borderRadius: 24, background: 'linear-gradient(150deg, rgba(139,184,255,0.16), rgba(93,255,155,0.04))', border: `1px solid ${C.line}`, padding: 20 }}>
          <div style={{ position: 'absolute', top: -50, right: -30, width: 160, height: 160, background: 'radial-gradient(circle, rgba(139,184,255,0.28), transparent 65%)' }} />
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <Icon d={icons.calendar} size={15} color="#8bb8ff" />
            <span style={{ fontSize: 12, color: '#8bb8ff', fontWeight: 600, letterSpacing: 0.4 }}>NEXT APPOINTMENT</span>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 14, marginTop: 12 }}>
            <div style={{ textAlign: 'center', background: 'rgba(255,255,255,0.06)', borderRadius: 14, padding: '8px 14px' }}>
              <div style={{ fontSize: 11, color: C.mute }}>{ap.weekday}</div>
              <div style={{ fontFamily: disp, fontWeight: 800, fontSize: 24, lineHeight: 1 }}>{ap.date.split(' ')[0]}</div>
              <div style={{ fontSize: 11, color: C.mute }}>{ap.date.split(' ')[1]}</div>
            </div>
            <div style={{ flex: 1 }}>
              <div style={{ fontFamily: disp, fontWeight: 700, fontSize: 16 }}>{ap.doctor}</div>
              <div style={{ fontSize: 12.5, color: C.mute, marginTop: 1 }}>{ap.purpose} · {ap.time}</div>
              <div style={{ fontSize: 12.5, color: C.mute }}>{ap.clinic}</div>
            </div>
          </div>
          <div style={{ display: 'flex', gap: 10, marginTop: 16 }}>
            <button onClick={() => openReport()} style={{ flex: 1, background: C.neon, color: C.ink, border: 'none', borderRadius: 14, padding: '11px 0', fontFamily: disp, fontWeight: 700, fontSize: 13.5, cursor: 'pointer' }}>Bring my report</button>
            <button onClick={() => openAppointment()} style={{ background: 'rgba(255,255,255,0.06)', color: C.text, border: `1px solid ${C.line}`, borderRadius: 14, padding: '11px 16px', fontFamily: disp, fontWeight: 600, fontSize: 13.5, cursor: 'pointer' }}>Reschedule</button>
          </div>
        </div>

        <Section title="Account & device">
          <Row icon={icons.user} title="My account" sub="Membership · payments · profile" onClick={() => openAccount && openAccount()} />
          <Row icon={icons.device} title="Devices" sub="Nuvo Band · 78% · synced 2 min ago" onClick={() => openDevices && openDevices()} right={<span style={{ display: 'flex', alignItems: 'center', gap: 6 }}><span style={{ width: 7, height: 7, borderRadius: 4, background: C.neon }} /><Icon d={icons.chev} size={16} color={C.mute} /></span>} />
          <Row icon={icons.settings} title="App settings" sub="Appearance, notifications, units" onClick={() => openAppSettings && openAppSettings()} />
        </Section>

        <Section title="Health records">
          <Row icon={icons.report} title="6-month summary" sub="Progress score 78 · ready to share" onClick={() => openReport()} right={<span style={{ fontSize: 11.5, color: C.neon, fontWeight: 600, background: 'rgba(93,255,155,0.14)', padding: '4px 10px', borderRadius: 20 }}>New</span>} />
          <Row icon={icons.pill} title="My plan" sub="2 prescriptions · 89% adherence" onClick={() => go('plan')} />
          <Row icon={icons.blood} title="Bloodwork history" sub="Last drawn 14 Jun · next due ~14 Dec" onClick={() => go('blood')} />
        </Section>

        <Section title="Care">
          <Row icon={icons.calendar} title="Log a doctor visit" sub="Keep your 6-month rhythm consistent" onClick={() => openAppointment()} />
          <Row icon={icons.bell} title="Reminders" sub="On · 2 days before each visit" right={<span style={{ width: 38, height: 22, borderRadius: 12, background: C.neon, position: 'relative' }}><span style={{ position: 'absolute', right: 2, top: 2, width: 18, height: 18, borderRadius: 9, background: C.ink }} /></span>} />
        </Section>

        <Section title="Beta features">
          <VBTCard onClick={() => (has('vbt') ? openVBT && openVBT() : openUpgrade && openUpgrade('vbt'))} on={beta.vbt} onToggle={() => setBeta((b) => ({ ...b, vbt: !b.vbt }))} locked={!has('vbt')} />
          {has('autoSport')
            ? <Row icon={icons.walk} title="Auto sport detection" sub="Cricket, badminton, running + 50 more" right={<Toggle on={beta.sport} onToggle={() => setBeta((b) => ({ ...b, sport: !b.sport }))} />} />
            : <Row icon={icons.walk} title="Auto sport detection" sub="Cricket, badminton, running + 50 more" onClick={() => openUpgrade && openUpgrade('autoSport')} right={<window.NV.LockChip feature="autoSport" />} />}
          {has('deskTrack')
            ? <Row icon={icons.pulse} title="Desk sit/stand tracking" sub="All-day movement + stand nudges" right={<Toggle on={beta.desk} onToggle={() => setBeta((b) => ({ ...b, desk: !b.desk }))} />} />
            : <Row icon={icons.pulse} title="Desk sit/stand tracking" sub="All-day movement + stand nudges" onClick={() => openUpgrade && openUpgrade('deskTrack')} right={<window.NV.LockChip feature="deskTrack" />} />}
        </Section>
      </div>
    );
  }

  function Appointment({ back }) {
    const ap = H.appointment;
    const dates = [['Tue', '24', 'Jun'], ['Thu', '26', 'Jun'], ['Mon', '30', 'Jun'], ['Wed', '02', 'Jul']];
    const purposes = ['6-month review', 'Follow-up', 'New concern'];
    const [di, setDi] = React.useState(0);
    const [pi, setPi] = React.useState(0);
    const [attach, setAttach] = React.useState(true);
    const [done, setDone] = React.useState(false);

    if (done) {
      const d = dates[di];
      return (
        <div style={{ padding: '0 18px', height: '100%', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', textAlign: 'center', position: 'relative', overflow: 'hidden' }}>
          {[[-70, -60, 0.5], [80, -40, 0.35], [-60, 70, 0.4], [70, 80, 0.3], [0, -110, 0.25]].map(([x, y, o], i) => (
            <span key={i} style={{ position: 'absolute', left: `calc(50% + ${x}px)`, top: `calc(45% + ${y}px)`, width: 8, height: 8, borderRadius: 4, background: i % 2 ? '#8bb8ff' : C.neon, opacity: o }} />
          ))}
          <div style={{ width: 84, height: 84, borderRadius: 42, background: C.neon, display: 'flex', alignItems: 'center', justifyContent: 'center', boxShadow: `0 0 40px rgba(93,255,155,0.6)` }}>
            <Icon d="M4 12l5 5 11-12" size={40} color={C.ink} sw={2.6} />
          </div>
          <div style={{ fontFamily: disp, fontWeight: 700, fontSize: 24, marginTop: 22 }}>Visit logged</div>
          <div style={{ fontSize: 14, color: C.mute, marginTop: 8, lineHeight: 1.55, maxWidth: 280 }}>
            {ap.doctor} · {d[0]} {d[1]} {d[2]} · {purposes[pi]}.<br />We'll remind you 2 days before and prep your summary automatically.
          </div>
          <button onClick={back} style={{ marginTop: 26, background: C.neon, color: C.ink, border: 'none', borderRadius: 16, padding: '13px 32px', fontFamily: disp, fontWeight: 700, fontSize: 15, cursor: 'pointer' }}>Done</button>
        </div>
      );
    }

    return (
      <div style={{ padding: '0 18px 28px' }}>
        <button onClick={back} style={{ display: 'flex', alignItems: 'center', gap: 6, background: 'none', border: 'none', color: C.text, cursor: 'pointer', fontFamily: body, fontSize: 14, padding: '6px 0', marginTop: 6 }}>
          <Icon d={icons.back} size={20} /> Profile
        </button>

        {/* gradient hero */}
        <div style={{ position: 'relative', overflow: 'hidden', borderRadius: 24, background: 'linear-gradient(150deg, rgba(139,184,255,0.18), rgba(93,255,155,0.05))', border: `1px solid ${C.line}`, padding: 22, marginTop: 8 }}>
          <div style={{ position: 'absolute', top: -50, right: -30, width: 160, height: 160, background: 'radial-gradient(circle, rgba(139,184,255,0.3), transparent 65%)' }} />
          <Icon d={icons.calendar} size={24} color="#8bb8ff" />
          <div style={{ fontFamily: disp, fontWeight: 700, fontSize: 22, marginTop: 12, letterSpacing: -0.4 }}>Log a doctor visit</div>
          <div style={{ fontSize: 13, color: C.mute, marginTop: 4, lineHeight: 1.5 }}>We keep your check-ins on a steady {ap.cadence.toLowerCase()} rhythm — and have everything ready when you walk in.</div>
        </div>

        {/* doctor */}
        <div style={{ background: C.card, border: `1px solid ${C.line}`, borderRadius: 20, padding: 16, marginTop: 14, display: 'flex', alignItems: 'center', gap: 13 }}>
          <div style={{ width: 42, height: 42, borderRadius: 21, background: 'rgba(139,184,255,0.16)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: disp, fontWeight: 700, color: '#8bb8ff' }}>MR</div>
          <div style={{ flex: 1 }}>
            <div style={{ fontFamily: disp, fontWeight: 600, fontSize: 15 }}>{ap.doctor}</div>
            <div style={{ fontSize: 12.5, color: C.mute }}>{ap.specialty} · {ap.clinic}</div>
          </div>
          <span style={{ fontSize: 12, color: C.mute }}>Change</span>
        </div>

        {/* date */}
        <div style={{ fontFamily: disp, fontWeight: 700, fontSize: 14, marginTop: 22, marginBottom: 10 }}>Pick a date</div>
        <div style={{ display: 'flex', gap: 10 }}>
          {dates.map((d, i) => {
            const on = i === di;
            return (
              <button key={i} onClick={() => setDi(i)} style={{ flex: 1, background: on ? 'rgba(93,255,155,0.14)' : C.card, border: `1.5px solid ${on ? C.neon : C.line}`, borderRadius: 16, padding: '12px 0', cursor: 'pointer', fontFamily: body }}>
                <div style={{ fontSize: 11, color: on ? C.neon : C.mute }}>{d[0]}</div>
                <div style={{ fontFamily: disp, fontWeight: 800, fontSize: 20, color: on ? C.neon : C.text, lineHeight: 1.1 }}>{d[1]}</div>
                <div style={{ fontSize: 10.5, color: C.mute }}>{d[2]}</div>
              </button>
            );
          })}
        </div>

        {/* purpose */}
        <div style={{ fontFamily: disp, fontWeight: 700, fontSize: 14, marginTop: 22, marginBottom: 10 }}>Reason</div>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
          {purposes.map((p, i) => {
            const on = i === pi;
            return (
              <button key={p} onClick={() => setPi(i)} style={{ background: on ? 'rgba(93,255,155,0.14)' : C.card, border: `1.5px solid ${on ? C.neon : C.line}`, color: on ? C.neon : C.text, borderRadius: 20, padding: '9px 16px', cursor: 'pointer', fontFamily: body, fontSize: 13.5 }}>{p}</button>
            );
          })}
        </div>

        {/* attach */}
        <div onClick={() => setAttach(!attach)} style={{ background: C.card, border: `1px solid ${C.line}`, borderRadius: 20, padding: 16, marginTop: 22, display: 'flex', alignItems: 'center', gap: 13, cursor: 'pointer' }}>
          <Icon d={icons.file} size={19} color={C.neon} />
          <div style={{ flex: 1 }}>
            <div style={{ fontFamily: disp, fontWeight: 600, fontSize: 14.5 }}>Auto-attach my summary</div>
            <div style={{ fontSize: 12, color: C.mute, marginTop: 1 }}>Latest bloodwork + 6-month report</div>
          </div>
          <span style={{ width: 44, height: 26, borderRadius: 13, background: attach ? C.neon : 'rgba(255,255,255,0.12)', position: 'relative', transition: 'background .2s' }}>
            <span style={{ position: 'absolute', top: 3, left: attach ? 21 : 3, width: 20, height: 20, borderRadius: 10, background: attach ? C.ink : '#fff', transition: 'left .2s' }} />
          </span>
        </div>

        <button onClick={() => setDone(true)} style={{ width: '100%', marginTop: 24, background: C.neon, color: C.ink, border: 'none', borderRadius: 16, padding: '15px 0', fontFamily: disp, fontWeight: 700, fontSize: 15.5, cursor: 'pointer' }}>Confirm visit</button>
      </div>
    );
  }

  // ---- Settings sub-screens -------------------------------------------------
  const SubHeader = ({ title, back, sub }) => (
    <>
      <button onClick={back} style={{ display: 'flex', alignItems: 'center', gap: 6, background: 'none', border: 'none', color: C.text, cursor: 'pointer', fontFamily: body, fontSize: 14, padding: '6px 0', marginTop: 6 }}>
        <Icon d={icons.back} size={20} /> Me
      </button>
      <div style={{ fontFamily: disp, fontWeight: 700, fontSize: 30, letterSpacing: -0.6, marginTop: 4 }}>{title}</div>
      {sub && <div style={{ fontSize: 13, color: C.mute, marginTop: 3 }}>{sub}</div>}
    </>
  );

  function AppearancePicker() {
    return (
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
        {['aurora', 'glass', 'soft', 'swiss'].map((id) => {
          const t = window.NV.themes[id]; const on = window.NV.themeId === id;
          return (
            <div key={id} role="button" tabIndex={0} aria-label={t.label + ' theme'} aria-pressed={on}
              onClick={() => window.NV.setTheme(id)}
              onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); window.NV.setTheme(id); } }}
              style={{ cursor: 'pointer', border: `1.5px solid ${on ? C.neon : C.line}`, borderRadius: 18, padding: 12, background: C.card, display: 'flex', flexDirection: 'column', gap: 10 }}>
              <div style={{ height: 48, borderRadius: 12, backgroundColor: t.bg, backgroundImage: t.bgImage && t.bgImage !== 'none' ? t.bgImage : 'none', border: `1px solid ${t.C.line}`, position: 'relative', overflow: 'hidden' }}>
                <span style={{ position: 'absolute', left: 9, top: 10, right: 26, height: 9, borderRadius: 4, background: t.C.card, border: `1px solid ${t.C.line}` }} />
                <span style={{ position: 'absolute', left: 9, top: 26, width: 30, height: 7, borderRadius: 4, background: t.C.text, opacity: 0.45 }} />
                <span style={{ position: 'absolute', right: 9, bottom: 9, width: 15, height: 15, borderRadius: 8, background: t.C.neon }} />
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                <span style={{ fontFamily: disp, fontWeight: 700, fontSize: 14.5 }}>{t.label}</span>
                {on && <span style={{ marginLeft: 'auto', fontSize: 10.5, fontWeight: 700, color: C.neon, background: 'rgba(93,255,155,0.14)', padding: '2px 9px', borderRadius: 20 }}>On</span>}
              </div>
              <div style={{ fontSize: 11.5, color: C.mute, marginTop: -4, lineHeight: 1.4 }}>{t.blurb}</div>
            </div>
          );
        })}
      </div>
    );
  }

  function Account({ back, openPlans }) {
    const fields = [['Full name', 'Aarav Sharma'], ['Email', 'aarav.sharma@gmail.com'], ['Phone', '+91 98861 04432'], ['Date of birth', '14 Mar 1997']];
    const tier = window.NV.useTier(); const T = window.NV.tiers[tier]; const notify = React.useContext(window.NV.NotifyCtx);
    return (
      <div style={{ padding: '0 18px 28px' }}>
        <SubHeader title="My account" back={back} />
        {/* membership hero — reflects the live plan */}
        <div style={{ marginTop: 16, position: 'relative', overflow: 'hidden', borderRadius: 24, background: `linear-gradient(150deg, ${tier === 'base' ? 'rgba(138,168,153,0.18)' : tier === 'promax' ? 'rgba(255,203,92,0.18)' : 'rgba(93,255,155,0.16)'}, rgba(93,255,155,0.04))`, border: `1px solid ${C.line}`, padding: 20 }}>
          <div style={{ position: 'absolute', top: -50, right: -30, width: 150, height: 150, background: `radial-gradient(circle, ${tier === 'promax' ? 'rgba(255,203,92,0.26)' : 'rgba(93,255,155,0.22)'}, transparent 65%)` }} />
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <Icon d={icons.crown} size={16} color={T.color} />
            <span style={{ fontSize: 12, color: T.color, fontWeight: 700, letterSpacing: 0.4 }}>NUVO {T.name.toUpperCase()}</span>
            <span style={{ marginLeft: 'auto', fontSize: 11.5, color: C.neon, fontWeight: 600, background: 'rgba(93,255,155,0.14)', padding: '3px 10px', borderRadius: 20 }}>Active</span>
          </div>
          <div style={{ fontFamily: disp, fontWeight: 800, fontSize: 22, marginTop: 12 }}>{T.price}<span style={{ fontSize: 14, fontWeight: 600, color: C.mute }}> {T.per}</span></div>
          <div style={{ fontSize: 12.5, color: C.mute, marginTop: 2 }}>{tier === 'base' ? 'Free forever · upgrade anytime' : 'Renews 12 Jan 2027 · ' + T.blurb}</div>
          <div style={{ display: 'flex', gap: 10, marginTop: 16 }}>
            <button onClick={() => openPlans && openPlans()} style={{ flex: 1, background: C.neon, color: C.ink, border: 'none', borderRadius: 14, padding: '11px 0', fontFamily: disp, fontWeight: 700, fontSize: 13.5, cursor: 'pointer' }}>{tier === 'promax' ? 'Manage plan' : 'See all plans'}</button>
            <button onClick={() => notify && notify('Renewal settings open here in the build')} style={{ background: 'rgba(255,255,255,0.06)', color: C.text, border: `1px solid ${C.line}`, borderRadius: 14, padding: '11px 16px', fontFamily: disp, fontWeight: 600, fontSize: 13.5, cursor: 'pointer' }}>Extend</button>
          </div>
        </div>

        {/* live plan switcher */}
        <Section title="Your plan">
          <div style={{ background: C.card, border: `1px solid ${C.line}`, borderRadius: 18, padding: 14 }}>
            <window.NV.TierSwitcher />
            <div style={{ fontSize: 12, color: C.mute, marginTop: 10, lineHeight: 1.45 }}>Switch plans to preview what each unlocks — features lock and unlock across the app instantly.</div>
          </div>
        </Section>

        <Section title="Payment methods">
          <Row icon={icons.card} title="Visa ···· 4242" sub="Expires 08 / 28 · default" right={<span style={{ fontSize: 12, color: C.neon, fontWeight: 600 }}>Default</span>} />
          <Row icon={icons.pulse} title="UPI · aarav@okhdfc" sub="Linked for renewals" right={<span style={{ fontSize: 12, color: C.neon, fontWeight: 600 }}>Linked</span>} />
          <Row icon={icons.plus} title="Add card or UPI" sub="Cards, UPI, net-banking" onClick={() => notify && notify('Add a card or UPI in the build')} />
        </Section>

        {/* refer a friend */}
        <div style={{ marginTop: 20, position: 'relative', overflow: 'hidden', borderRadius: 24, background: 'linear-gradient(150deg, rgba(93,255,155,0.16), rgba(139,184,255,0.05))', border: `1px solid ${C.line}`, padding: 20 }}>
          <div style={{ position: 'absolute', top: -40, right: -24, width: 130, height: 130, background: 'radial-gradient(circle, rgba(93,255,155,0.22), transparent 65%)' }} />
          <div style={{ display: 'flex', alignItems: 'center', gap: 12, position: 'relative' }}>
            <div style={{ width: 44, height: 44, borderRadius: 13, background: 'rgba(93,255,155,0.16)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}><Icon d={icons.gift} size={22} color={C.neon} /></div>
            <div style={{ flex: 1 }}>
              <div style={{ fontFamily: disp, fontWeight: 700, fontSize: 16 }}>Give ₹500, get ₹500</div>
              <div style={{ fontSize: 12.5, color: C.mute, marginTop: 1 }}>When a friend starts their Nuvo plan</div>
            </div>
          </div>
          <button onClick={() => notify && notify('Invite link copied to clipboard')} style={{ width: '100%', marginTop: 14, background: C.neon, color: C.ink, border: 'none', borderRadius: 14, padding: '12px 0', fontFamily: disp, fontWeight: 700, fontSize: 14, cursor: 'pointer', position: 'relative' }}>Share invite link</button>
        </div>

        <Section title="Profile information">
          {fields.map(([l, v]) => (
            <div key={l} style={{ background: C.card, border: `1px solid ${C.line}`, borderRadius: 18, padding: '13px 16px', display: 'flex', alignItems: 'center', gap: 12 }}>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontSize: 12, color: C.mute }}>{l}</div>
                <div style={{ fontFamily: disp, fontWeight: 600, fontSize: 14.5, marginTop: 2 }}>{v}</div>
              </div>
              <span style={{ fontSize: 12.5, color: C.neon, fontWeight: 600 }}>Edit</span>
            </div>
          ))}
        </Section>

        <Section title="Sign-in & security">
          <Row icon={icons.lock} title="Change password" sub="Last changed 3 months ago" onClick={() => notify && notify('Password change opens here in the build')} />
          <Row icon={icons.user} title="Two-factor authentication" sub="Extra security on sign-in" right={<Toggle on={false} onToggle={() => notify && notify('Two-factor setup opens here')} />} />
        </Section>

        <div style={{ marginTop: 22 }}>
          <Row icon={icons.logout} title="Sign out" sub="You can sign back in anytime" accent={C.coral} onClick={() => notify && notify('Signed out (demo)')} />
        </div>
      </div>
    );
  }

  function Devices({ back }) {
    const notify = React.useContext(window.NV.NotifyCtx);
    const pct = 78, mins = 6 * 24 * (pct / 100); // rough runtime left
    const r = 34, c = 2 * Math.PI * r;
    return (
      <div style={{ padding: '0 18px 28px' }}>
        <SubHeader title="Devices" back={back} />
        {/* band hero with battery ring */}
        <div style={{ marginTop: 16, borderRadius: 24, background: C.card, border: `1px solid ${C.line}`, padding: 20 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 18 }}>
            <div style={{ position: 'relative', width: 88, height: 88, flexShrink: 0 }}>
              <svg width="88" height="88" style={{ transform: 'rotate(-90deg)' }}>
                <circle cx="44" cy="44" r={r} fill="none" stroke={C.track} strokeWidth="8" />
                <circle cx="44" cy="44" r={r} fill="none" stroke={pct > 25 ? C.neon : C.coral} strokeWidth="8" strokeLinecap="round" strokeDasharray={c} strokeDashoffset={c * (1 - pct / 100)} />
              </svg>
              <div style={{ position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' }}>
                <span style={{ fontFamily: disp, fontWeight: 800, fontSize: 24 }}>{pct}</span>
                <span style={{ fontSize: 10, color: C.mute }}>%</span>
              </div>
            </div>
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ fontFamily: disp, fontWeight: 700, fontSize: 18 }}>Nuvo Band</div>
              <div style={{ fontSize: 12.5, color: C.mute, marginTop: 2, display: 'flex', alignItems: 'center', gap: 6 }}><span style={{ width: 7, height: 7, borderRadius: 4, background: C.neon }} />Connected · ~{Math.round(mins / 24)} days left</div>
              <div style={{ fontSize: 12.5, color: C.mute, marginTop: 2 }}>Firmware v1.4.2 · up to date</div>
            </div>
          </div>
          <div style={{ display: 'flex', gap: 10, marginTop: 16 }}>
            {[['Last sync', '2 min ago'], ['Signal', 'Strong'], ['Worn', '23h today']].map(([l, v]) => (
              <div key={l} style={{ flex: 1, background: theme.mode === 'light' ? 'rgba(20,32,26,0.04)' : 'rgba(255,255,255,0.04)', borderRadius: 14, padding: '11px 12px' }}>
                <div style={{ fontSize: 11, color: C.mute }}>{l}</div>
                <div style={{ fontFamily: disp, fontWeight: 700, fontSize: 14.5, marginTop: 2 }}>{v}</div>
              </div>
            ))}
          </div>
          <button onClick={() => notify && notify('Band synced just now')} style={{ width: '100%', marginTop: 14, background: C.neon, color: C.ink, border: 'none', borderRadius: 14, padding: '12px 0', fontFamily: disp, fontWeight: 700, fontSize: 14, cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8 }}>
            <Icon d={icons.sync} size={16} color={C.ink} /> Sync now
          </button>
        </div>

        <Section title="Connected services">
          <Row icon={icons.blood} title="Apollo · Tata 1mg labs" sub="Bloodwork auto-imports" right={<span style={{ fontSize: 12, color: C.neon, fontWeight: 600 }}>Linked</span>} />
          <Row icon={icons.dumbbell} title={H.gym.partner} sub={`${H.gym.today} · ${H.gym.time}`} right={<span style={{ fontSize: 12, color: C.neon, fontWeight: 600 }}>Linked</span>} />
        </Section>

        <Section title="Add">
          <Row icon={icons.plus} title="Pair a new device" sub="Band, ring or chest strap" onClick={() => notify && notify('Put your device in pairing mode…')} />
        </Section>
      </div>
    );
  }

  function AppSettings({ back }) {
    const notify = React.useContext(window.NV.NotifyCtx);
    const [units, setUnits] = React.useState(() => { try { return localStorage.getItem('nuvo.units') || 'metric'; } catch (e) { return 'metric'; } });
    React.useEffect(() => { try { localStorage.setItem('nuvo.units', units); } catch (e) {} }, [units]);
    const [notif, setNotif] = React.useState(() => { try { return Object.assign({ reminders: true, insights: true, weekly: true, appts: true }, JSON.parse(localStorage.getItem('nuvo.notif') || '{}')); } catch (e) { return { reminders: true, insights: true, weekly: true, appts: true }; } });
    React.useEffect(() => { try { localStorage.setItem('nuvo.notif', JSON.stringify(notif)); } catch (e) {} }, [notif]);
    const tg = (k) => setNotif((n) => ({ ...n, [k]: !n[k] }));
    return (
      <div style={{ padding: '0 18px 28px' }}>
        <SubHeader title="App settings" back={back} />

        <Section title="Appearance">
          <AppearancePicker />
        </Section>

        <Section title="Notifications">
          <Row icon={icons.bell} title="Daily reminders" sub="Your “do this today” nudges" right={<Toggle on={notif.reminders} onToggle={() => tg('reminders')} />} />
          <Row icon={icons.sparkles} title="Insights" sub="When Nuvo spots something new" right={<Toggle on={notif.insights} onToggle={() => tg('insights')} />} />
          <Row icon={icons.report} title="Weekly report" sub="Sunday morning recap" right={<Toggle on={notif.weekly} onToggle={() => tg('weekly')} />} />
          <Row icon={icons.calendar} title="Appointment alerts" sub="2 days before each visit" right={<Toggle on={notif.appts} onToggle={() => tg('appts')} />} />
        </Section>

        <Section title="Units & format">
          <div style={{ background: C.card, border: `1px solid ${C.line}`, borderRadius: 18, padding: 14 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
              <Icon d={icons.ruler} size={18} color={C.neon} />
              <span style={{ flex: 1, fontFamily: disp, fontWeight: 600, fontSize: 14.5 }}>Measurement units</span>
            </div>
            <div style={{ display: 'flex', gap: 6, marginTop: 12, background: theme.mode === 'light' ? 'rgba(20,32,26,0.05)' : 'rgba(255,255,255,0.05)', borderRadius: 12, padding: 4 }}>
              {[['metric', 'Metric · kg, km'], ['imperial', 'Imperial · lb, mi']].map(([k, l]) => (
                <button key={k} onClick={() => setUnits(k)} style={{ flex: 1, background: units === k ? C.neon : 'transparent', color: units === k ? C.ink : C.text, border: 'none', borderRadius: 9, padding: '9px 0', fontFamily: body, fontWeight: 600, fontSize: 12.5, cursor: 'pointer' }}>{l}</button>
              ))}
            </div>
          </div>
          <Row icon={icons.calendar} title="Start of week" sub="Monday" onClick={() => notify && notify('Choose Monday or Sunday in the build')} />
          <Row icon={icons.info} title="Language" sub="English (India)" onClick={() => notify && notify('Language picker opens here')} />
        </Section>

        <Section title="Privacy & data">
          <Row icon={icons.file} title="Export my data" sub="Download everything Nuvo holds" onClick={() => notify && notify('Preparing your data export…')} />
          <Row icon={icons.lock} title="Privacy controls" sub="What’s shared, and with whom" onClick={() => notify && notify('Privacy controls open here')} />
          <Row icon={icons.logout} title="Delete account" sub="Permanently erase your data" accent={C.coral} onClick={() => notify && notify('Account deletion needs confirmation')} />
        </Section>

        <div style={{ textAlign: 'center', fontSize: 12, color: C.mute, marginTop: 24 }}>Nuvo for iPhone · v1.4.2 (2026.6)</div>
      </div>
    );
  }

  Object.assign(window, { NuvoMe: Me, NuvoAppointment: Appointment, NuvoAccount: Account, NuvoDevices: Devices, NuvoAppSettings: AppSettings });
})();

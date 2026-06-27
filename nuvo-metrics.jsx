/* Nuvo — band metric detail screens (Recovery, Sleep, Steps, Heart rate, Workouts). */
(function () {
  const H = window.HEALTH;
  const { C, disp, body, icons, Icon, Hypnogram, BarChart, LineChart, ProgressBar, SLEEP, SLEEP_LABEL } = window.NV;
  const WK = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];
  const hm = (mins) => `${Math.floor(mins / 60)}h ${mins % 60}m`;

  // Plain-language meaning + a tailored tip for each sleep stage.
  const STAGE_INFO = {
    deep: { name: 'Deep sleep', what: 'Physical repair — muscle rebuild and recovery.' },
    rem: { name: 'REM sleep', what: 'Dreaming, memory and mood processing.' },
    light: { name: 'Light sleep', what: 'Transitions between cycles. A high share is normal.' },
    awake: { name: 'Awake', what: 'Brief awakenings between cycles. Normal.' },
  };

  const Card = ({ children, pad = 20 }) => (
    <div style={{ background: C.card, border: `1px solid ${C.line}`, borderRadius: 24, padding: pad, marginTop: 14 }}>{children}</div>
  );
  const CardTitle = ({ children, right }) => (
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 }}>
      <span style={{ fontFamily: disp, fontWeight: 700, fontSize: 16 }}>{children}</span>{right}
    </div>
  );
  const Insight = ({ text }) => (
    <div style={{ marginTop: 14, background: 'rgba(93,255,155,0.06)', border: `1px solid rgba(93,255,155,0.16)`, borderRadius: 20, padding: 18, display: 'flex', gap: 12 }}>
      <Icon d={icons.sparkles} size={18} color={C.neon} />
      <span style={{ fontSize: 13.5, lineHeight: 1.55, color: C.text }}>{text}</span>
    </div>
  );

  function MetricDetail({ metricKey, back }) {
    const [sleepStage, setSleepStage] = React.useState('deep');
    const m = H.metrics[metricKey];
    return (
      <div style={{ padding: '0 18px 28px' }}>
        <button onClick={back} style={{ display: 'flex', alignItems: 'center', gap: 6, background: 'none', border: 'none', color: C.text, cursor: 'pointer', fontFamily: body, fontSize: 14, padding: '6px 0', marginTop: 6 }}>
          <Icon d={icons.back} size={20} /> Home
        </button>

        <div style={{ marginTop: 8 }}>
          <div style={{ fontFamily: disp, fontWeight: 700, fontSize: 30, letterSpacing: -0.6 }}>{m.title}</div>
          <div style={{ display: 'flex', alignItems: 'baseline', gap: 8, marginTop: 4 }}>
            <span style={{ fontFamily: disp, fontWeight: 800, fontSize: 40, color: C.neon, whiteSpace: 'nowrap' }}>{m.value}</span>
            <span style={{ fontSize: 14, color: C.mute }}>{m.unit}</span>
          </div>
          <div style={{ fontSize: 13, color: C.mute, marginTop: 4 }}>{m.caption}</div>
        </div>

        {metricKey === 'recovery' && (
          <>
            <Card>
              <CardTitle>What drove it</CardTitle>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                {m.drivers.map((d, i) => (
                  <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                    <span style={{ width: 8, height: 8, borderRadius: 4, background: d.good ? C.neon : C.coral }} />
                    <span style={{ flex: 1, fontSize: 14 }}>{d.label}</span>
                    <span style={{ fontFamily: disp, fontWeight: 700, fontSize: 14 }}>{d.value}</span>
                    <span style={{ fontSize: 11.5, color: C.mute, minWidth: 92, textAlign: 'right' }}>{d.note}</span>
                  </div>
                ))}
              </div>
            </Card>
            <Card>
              <CardTitle right={<span style={{ fontSize: 11.5, color: C.mute }}>7 days</span>}>Prime trend</CardTitle>
              <BarChart values={m.week} labels={WK} highlight={6} color={C.neon} />
            </Card>
            <Insight text={m.insight} />
          </>
        )}

        {metricKey === 'sleep' && (() => {
          const info = STAGE_INFO[sleepStage];
          return (
          <>
            <Card>
              <CardTitle right={<span style={{ fontSize: 11.5, color: C.mute }}>{m.bedtime} → {m.wake}</span>}>Sleep stages</CardTitle>
              <div style={{ fontSize: 12, color: C.mute, marginBottom: 8 }}>Tap a band</div>
              <Hypnogram segments={m.stages} selected={sleepStage} onSelect={setSleepStage} />
              <div style={{ marginTop: 14, background: `${SLEEP[sleepStage]}14`, border: `1px solid ${SLEEP[sleepStage]}55`, borderRadius: 18, padding: 16 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 9 }}>
                  <span style={{ width: 11, height: 11, borderRadius: 3, background: SLEEP[sleepStage] }} />
                  <span style={{ fontFamily: disp, fontWeight: 700, fontSize: 16 }}>{info.name}</span>
                  <span style={{ marginLeft: 'auto', fontFamily: disp, fontWeight: 700, fontSize: 15, color: SLEEP[sleepStage] }}>{hm(m.totals[sleepStage])} · {m.pct[sleepStage]}%</span>
                </div>
                <div style={{ fontSize: 13, color: C.mute, marginTop: 9, lineHeight: 1.5 }}>{info.what}</div>
              </div>
            </Card>
            <Card>
              <CardTitle>Time in each stage</CardTitle>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                {['deep', 'rem', 'light', 'awake'].map((s) => {
                  const on = s === sleepStage;
                  return (
                  <div key={s} onClick={() => setSleepStage(s)} style={{ display: 'flex', alignItems: 'center', gap: 12, cursor: 'pointer', background: on ? 'rgba(255,255,255,0.05)' : 'transparent', borderRadius: 12, padding: '7px 8px', margin: '0 -8px' }}>
                    <span style={{ width: 10, height: 10, borderRadius: 3, background: SLEEP[s], boxShadow: on ? `0 0 0 3px ${SLEEP[s]}33` : 'none' }} />
                    <span style={{ flex: 1, fontSize: 14, fontWeight: on ? 600 : 400 }}>{SLEEP_LABEL[s]}</span>
                    <div style={{ width: 90, height: 5, background: 'rgba(255,255,255,0.08)', borderRadius: 5, overflow: 'hidden' }}>
                      <div style={{ height: '100%', width: m.pct[s] + '%', background: SLEEP[s] }} />
                    </div>
                    <span style={{ fontFamily: disp, fontWeight: 600, fontSize: 13.5, minWidth: 52, textAlign: 'right' }}>{hm(m.totals[s])}</span>
                  </div>
                  );
                })}
              </div>
              <div style={{ display: 'flex', gap: 10, marginTop: 16 }}>
                <div style={{ flex: 1, background: 'rgba(255,255,255,0.04)', borderRadius: 14, padding: '12px 14px' }}>
                  <div style={{ fontSize: 12, color: C.mute }}>Efficiency</div>
                  <div style={{ fontFamily: disp, fontWeight: 700, fontSize: 20 }}>{m.efficiency}%</div>
                </div>
                <div style={{ flex: 1, background: 'rgba(255,255,255,0.04)', borderRadius: 14, padding: '12px 14px' }}>
                  <div style={{ fontSize: 12, color: C.mute }}>Lowest HR</div>
                  <div style={{ fontFamily: disp, fontWeight: 700, fontSize: 20 }}>{m.hrLow}<span style={{ fontSize: 12, color: C.mute }}> bpm</span></div>
                </div>
              </div>
            </Card>
            <Card>
              <CardTitle right={<span style={{ fontSize: 11.5, color: C.mute }}>hours / night</span>}>Last 7 nights</CardTitle>
              <BarChart values={m.week} labels={WK} goal={7} highlight={6} color={C.neon} />
            </Card>
            <Insight text={m.insight} />
          </>
          );
        })()}

        {metricKey === 'steps' && (
          <>
            <Card>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: 10 }}>
                <span style={{ fontSize: 13, color: C.mute }}>{m.today.toLocaleString()} of {m.goal.toLocaleString()}</span>
                <span style={{ fontSize: 13, color: C.neon, fontWeight: 600 }}>{Math.round(m.today / m.goal * 100)}%</span>
              </div>
              <ProgressBar from={0} to={m.goal} current={m.today} />
              <div style={{ display: 'flex', gap: 10, marginTop: 16 }}>
                {[['Distance', m.distanceKm + ' km'], ['Active', m.activeMin + ' min'], ['Floors', m.floors]].map(([l, v]) => (
                  <div key={l} style={{ flex: 1, background: 'rgba(255,255,255,0.04)', borderRadius: 14, padding: '12px 14px' }}>
                    <div style={{ fontSize: 12, color: C.mute }}>{l}</div>
                    <div style={{ fontFamily: disp, fontWeight: 700, fontSize: 18 }}>{v}</div>
                  </div>
                ))}
              </div>
            </Card>
            <Card>
              <CardTitle right={<span style={{ fontSize: 11.5, color: C.mute }}>avg {m.avg.toLocaleString()}</span>}>This week</CardTitle>
              <BarChart values={m.week} labels={WK} goal={m.goal} highlight={4} color={C.neon} />
            </Card>
            <Insight text={m.insight} />
          </>
        )}

        {metricKey === 'hr' && (
          <>
            <Card>
              <CardTitle right={<span style={{ fontSize: 11.5, color: C.mute }}>last 24 hours</span>}>Heart rate today</CardTitle>
              <LineChart values={m.day} color={C.neon} labels={['12a', '', '', '', '', '', '6a', '', '', '', '', '', '12p', '', '', '', '', '', '6p', '', '', '', '', '11p']} />
              <div style={{ display: 'flex', gap: 10, marginTop: 12 }}>
                {[['Min', m.min], ['Avg', m.avg], ['Max', m.max]].map(([l, v]) => (
                  <div key={l} style={{ flex: 1, background: 'rgba(255,255,255,0.04)', borderRadius: 14, padding: '12px 14px', textAlign: 'center' }}>
                    <div style={{ fontSize: 12, color: C.mute }}>{l}</div>
                    <div style={{ fontFamily: disp, fontWeight: 700, fontSize: 20 }}>{v}</div>
                  </div>
                ))}
              </div>
            </Card>
            <Card>
              <CardTitle right={<span style={{ fontSize: 11.5, color: C.mute }}>7 days</span>}>Resting HR &amp; HRV</CardTitle>
              <div style={{ display: 'flex', gap: 16 }}>
                <div style={{ flex: 1 }}>
                  <div style={{ fontSize: 12, color: C.mute, marginBottom: 6 }}>Resting HR · <span style={{ color: C.text, fontWeight: 600 }}>{m.rhr} bpm</span></div>
                  <LineChart values={m.rhrWeek} color="#8bb8ff" height={70} />
                </div>
                <div style={{ flex: 1 }}>
                  <div style={{ fontSize: 12, color: C.mute, marginBottom: 6 }}>HRV · <span style={{ color: C.text, fontWeight: 600 }}>{m.hrv} ms</span></div>
                  <LineChart values={m.hrvWeek} color={C.neon} height={70} />
                </div>
              </div>
            </Card>
            <Insight text={m.insight} />
          </>
        )}

        {metricKey === 'workouts' && (
          <>
            <Card>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: 10 }}>
                <span style={{ fontSize: 13, color: C.mute }}>{m.thisWeek} of {m.goal} sessions</span>
                <span style={{ fontSize: 13, color: C.neon, fontWeight: 600 }}>{m.strengthMin + m.cardioMin} min total</span>
              </div>
              <ProgressBar from={0} to={m.goal} current={m.thisWeek} />
              <div style={{ display: 'flex', gap: 10, marginTop: 16 }}>
                <div style={{ flex: 1, background: 'rgba(255,255,255,0.04)', borderRadius: 14, padding: '12px 14px' }}>
                  <div style={{ fontSize: 12, color: C.mute }}>Strength</div>
                  <div style={{ fontFamily: disp, fontWeight: 700, fontSize: 18 }}>{m.strengthMin} min</div>
                </div>
                <div style={{ flex: 1, background: 'rgba(255,255,255,0.04)', borderRadius: 14, padding: '12px 14px' }}>
                  <div style={{ fontSize: 12, color: C.mute }}>Cardio</div>
                  <div style={{ fontFamily: disp, fontWeight: 700, fontSize: 18 }}>{m.cardioMin} min</div>
                </div>
              </div>
            </Card>
            <Card>
              <CardTitle>This week's sessions</CardTitle>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                {m.sessions.map((s, i) => (
                  <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                    <div style={{ width: 38, height: 38, borderRadius: 11, background: 'rgba(93,255,155,0.12)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: disp, fontWeight: 700, fontSize: 12, color: C.neon }}>{s.day}</div>
                    <div style={{ flex: 1 }}>
                      <div style={{ fontSize: 14, fontWeight: 600 }}>{s.type}</div>
                      <div style={{ fontSize: 12, color: C.mute, marginTop: 1 }}>{s.mins} min · avg {s.avgHr} bpm</div>
                    </div>
                  </div>
                ))}
              </div>
            </Card>
            <Insight text={m.insight} />
          </>
        )}
      </div>
    );
  }

  window.NuvoMetricDetail = MetricDetail;
})();

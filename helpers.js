// Tiny pure-SVG helpers shared by all three directions (no styling opinions).
window.HU = {
  // Build a sparkline from values fitted to a w×h box. Returns {line, area, last:{x,y}}.
  spark(values, w, h, pad = 3) {
    const min = Math.min(...values), max = Math.max(...values);
    const span = max - min || 1;
    const n = values.length;
    const x = (i) => pad + (i / (n - 1)) * (w - pad * 2);
    const y = (v) => h - pad - ((v - min) / span) * (h - pad * 2);
    const pts = values.map((v, i) => [x(i), y(v)]);
    const line = pts.map((p, i) => (i ? 'L' : 'M') + p[0].toFixed(1) + ' ' + p[1].toFixed(1)).join(' ');
    const area = line + ` L ${x(n - 1).toFixed(1)} ${h} L ${x(0).toFixed(1)} ${h} Z`;
    return { line, area, last: { x: x(n - 1), y: y(values[n - 1]) } };
  },
  // Ring dash values for an SVG circle of radius r filled to pct (0–100).
  ring(r, pct) {
    const c = 2 * Math.PI * r;
    return { c, dash: (pct / 100) * c };
  },
};

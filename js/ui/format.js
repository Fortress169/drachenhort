// Zahlen- und Zeitformatierung (deutsch)
const UNITS = ['K', 'M', 'Mrd', 'B'];
export function fmt(n) {
  n = Math.floor(n);
  if (n < 10000) return n.toLocaleString('de-DE');
  let i = -1;
  while (n >= 1000 && i < UNITS.length - 1) { n /= 1000; i++; }
  const s = n < 10 ? n.toFixed(2) : n < 100 ? n.toFixed(1) : Math.floor(n).toString();
  return s.replace('.', ',') + ' ' + UNITS[i];
}
export function fmtDuration(sec) {
  sec = Math.floor(sec);
  const h = Math.floor(sec / 3600), m = Math.floor(sec / 60) % 60, s = sec % 60;
  if (h > 0) return `${h} Std ${m} Min`;
  if (m > 0) return `${m} Min ${s} s`;
  return `${s} s`;
}
export function fmtPct(x, digits = 0) { return (x * 100).toFixed(digits).replace('.', ',') + ' %'; }

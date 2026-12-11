// Kleiner Helfer zum Bauen von DOM-Elementen
// Keine Emojis im Spiel (Wunsch): Bilder-Symbole (ico) ersetzen sie; was noch irgendwo als Emoji steht, fällt hier still weg.
const EMOJI = /(?:\p{Extended_Pictographic}|[\u{1F1E6}-\u{1F1FF}])(?:\uFE0F|[\u{1F3FB}-\u{1F3FF}]|\u200D\p{Extended_Pictographic}\uFE0F?)* ?|\uFE0F/gu;
export const plain = (s) => { const t = String(s); return t.replace(EMOJI, ''); };
if (typeof CanvasRenderingContext2D !== 'undefined' && !CanvasRenderingContext2D.prototype._plain) {
  const P = CanvasRenderingContext2D.prototype, f = P.fillText, st = P.strokeText;
  P._plain = true;
  P.fillText = function (t, ...a) { return f.call(this, plain(t), ...a); };
  P.strokeText = function (t, ...a) { return st.call(this, plain(t), ...a); };
}
export function h(tag, props = {}, ...kids) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(props || {})) {
    if (v == null || v === false) continue;
    if (k === 'class') el.className = v;
    else if (k === 'text') el.textContent = plain(v);
    else if (k.startsWith('on')) el.addEventListener(k.slice(2).toLowerCase(), v);
    else el.setAttribute(k, v === true ? '' : v);
  }
  for (const kid of kids.flat()) {
    if (kid == null || kid === false) continue;
    el.append(kid instanceof Node ? kid : document.createTextNode(plain(kid)));
  }
  return el;
}
export function setText(el, text) { text = plain(text); if (el.textContent !== text) el.textContent = text; }
export function coin() { return h('span', { class: 'coin', 'aria-hidden': 'true' }); }
export function wood() { return h('span', { class: 'wood', 'aria-hidden': 'true' }); }

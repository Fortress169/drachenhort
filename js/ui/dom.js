// Kleiner Helfer zum Bauen von DOM-Elementen
export function h(tag, props = {}, ...kids) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(props || {})) {
    if (v == null || v === false) continue;
    if (k === 'class') el.className = v;
    else if (k === 'text') el.textContent = v;
    else if (k.startsWith('on')) el.addEventListener(k.slice(2).toLowerCase(), v);
    else el.setAttribute(k, v === true ? '' : v);
  }
  for (const kid of kids.flat()) {
    if (kid == null || kid === false) continue;
    el.append(kid instanceof Node ? kid : document.createTextNode(String(kid)));
  }
  return el;
}
export function setText(el, text) { if (el.textContent !== text) el.textContent = text; }
export function coin() { return h('span', { class: 'coin', 'aria-hidden': 'true' }); }
export function wood() { return h('span', { class: 'wood', 'aria-hidden': 'true' }); }

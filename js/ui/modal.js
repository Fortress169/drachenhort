// Modale Fenster und Toasts
import { h, plain } from './dom.js';

export function openModal({ title, body, buttons = [{ label: 'OK', primary: true }], className = '', dismissable = null }) {
  const root = document.getElementById('modal-root');
  const close = () => {
    overlay.classList.add('closing');
    setTimeout(() => overlay.remove(), 180);
  };
  const footer = !buttons.length ? null : h('div', { class: 'modal-buttons' },
    buttons.map((b) => h('button', {
      class: 'btn ' + (b.primary ? 'btn-primary' : b.danger ? 'btn-danger' : 'btn-secondary'),
      onClick: () => { if (b.onClick?.() !== false) close(); },
    }, b.label)));
  const card = h('div', { class: 'modal ' + className, role: 'dialog' },
    title ? h('h2', { class: 'modal-title' }, title) : null,
    h('div', { class: 'modal-body' }, body),
    footer);
  // Daneben tippen schließt, wenn es einen harmlosen Knopf (Schließen/Abbrechen/Weiter) gibt
  const dismiss = dismissable ?? !!buttons.find((b) => !b.onClick);
  const overlay = h('div', { class: 'overlay' + (dismiss ? ' dismissable' : '') }, card);
  if (dismiss) overlay.addEventListener('click', (e) => { if (e.target === overlay) close(); });
  root.append(overlay);
  return { close, el: card };
}

let toastTimer = null;
export function toast(text, { onClick, duration = 2500 } = {}) {
  const el = document.getElementById('toast');
  el.textContent = plain(text);
  el.onclick = onClick ? () => { onClick(); el.classList.remove('show'); } : null;
  el.classList.add('show');
  clearTimeout(toastTimer);
  if (duration) toastTimer = setTimeout(() => el.classList.remove('show'), duration);
}

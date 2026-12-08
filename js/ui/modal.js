// Modale Fenster und Toasts
import { h } from './dom.js';

export function openModal({ title, body, buttons = [{ label: 'OK', primary: true }], className = '' }) {
  const root = document.getElementById('modal-root');
  const close = () => {
    overlay.classList.add('closing');
    setTimeout(() => overlay.remove(), 180);
  };
  const footer = h('div', { class: 'modal-buttons' },
    buttons.map((b) => h('button', {
      class: 'btn ' + (b.primary ? 'btn-primary' : b.danger ? 'btn-danger' : 'btn-secondary'),
      onClick: () => { if (b.onClick?.() !== false) close(); },
    }, b.label)));
  const card = h('div', { class: 'modal ' + className, role: 'dialog' },
    title ? h('h2', { class: 'modal-title' }, title) : null,
    h('div', { class: 'modal-body' }, body),
    footer);
  // Daneben tippen schließt, wenn es einen harmlosen Knopf (Schließen/Abbrechen/Weiter) gibt
  const dismiss = buttons.find((b) => !b.onClick) && !buttons.some((b) => b.danger && b.onClick && buttons.length === 1);
  const overlay = h('div', { class: 'overlay' + (dismiss ? ' dismissable' : '') }, card);
  if (dismiss) overlay.addEventListener('click', (e) => { if (e.target === overlay) close(); });
  root.append(overlay);
  return { close, el: card };
}

let toastTimer = null;
export function toast(text, { onClick, duration = 2500 } = {}) {
  const el = document.getElementById('toast');
  el.textContent = text;
  el.onclick = onClick ? () => { onClick(); el.classList.remove('show'); } : null;
  el.classList.add('show');
  clearTimeout(toastTimer);
  if (duration) toastTimer = setTimeout(() => el.classList.remove('show'), duration);
}

import './style.css';
import { addVisit, loadVisits, saveVisits, syncPending } from './storage.js';

const app = document.querySelector('#app');
let visits = loadVisits();
let screen = 'today';
let online = true;

const fakeEndpoint = async () => {
  await new Promise((resolve) => setTimeout(resolve, 220));
  if (!online) throw new Error('No connection');
};

function formatTime(value) { return new Intl.DateTimeFormat(undefined, { hour: 'numeric', minute: '2-digit' }).format(new Date(value)); }
function isToday(value) { const date = new Date(value), now = new Date(); return date.toDateString() === now.toDateString(); }
function render() {
  const today = visits.filter((visit) => isToday(visit.createdAt)).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  app.innerHTML = `<main class="shell">
    <header><div><p class="eyebrow">FIELD NOTES</p><h1>${screen === 'today' ? 'Today’s visits' : 'Log a visit'}</h1></div><div class="network ${online ? 'good' : 'bad'}"><i></i>${online ? 'Online' : 'Offline'}</div></header>
    ${screen === 'today' ? `<section class="summary"><div><strong>${today.length}</strong><span>visits today</span></div><div><strong>${today.filter(v => v.syncStatus !== 'synced').length}</strong><span>waiting to sync</span></div></section>
      <section class="visit-list">${today.length ? today.map(card).join('') : `<div class="empty"><div class="empty-icon">✦</div><h2>No visits yet</h2><p>Capture your first shop visit. It will stay on your phone even without signal.</p></div>`}</section>
      <button class="primary bottom-action" data-action="new">＋ Log a visit</button>` : form()}
    <nav><button class="nav-item ${screen === 'today' ? 'active' : ''}" data-action="today"><span>▦</span>Today</button><button class="nav-item ${screen === 'form' ? 'active' : ''}" data-action="new"><span>＋</span>New visit</button></nav>
  </main>`;
  bind();
}
function card(v) { const status = v.syncStatus === 'synced' ? '<span class="status synced">✓ Synced</span>' : `<span class="status pending">${v.syncStatus === 'failed' ? '↻ Retry' : '◷ Waiting to sync'}</span>`; return `<article class="card"><div class="card-top"><div><h2>${escapeHtml(v.shopName)}</h2><p>${formatTime(v.createdAt)}</p></div>${status}</div><div class="outcome">${escapeHtml(v.outcome)}</div>${v.note ? `<p class="note">“${escapeHtml(v.note)}”</p>` : ''}${v.syncStatus !== 'synced' ? `<button class="retry" data-retry="${v.id}">Tap to retry sync</button>` : ''}</article>`; }
function form() { return `<form id="visit-form" class="form"><label>Shop name<input name="shopName" placeholder="e.g. Suresh General Store" required autofocus /></label><label>Outcome<select name="outcome"><option>Order placed</option><option>Follow-up needed</option><option>Not interested</option><option>Shop closed</option></select></label><label>Note <span class="optional">optional</span><textarea name="note" rows="4" placeholder="Anything worth remembering?"></textarea></label><div class="offline-tip"><span>◉</span><div><strong>Works offline</strong><p>This visit is saved on your phone first, then synced when you’re connected.</p></div></div><button class="primary" type="submit">Save visit</button><button class="secondary" type="button" data-action="today">Cancel</button></form>`; }
function escapeHtml(value) { return String(value).replace(/[&<>\"]/g, c => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '\"':'&quot;' }[c])); }
function bind() { document.querySelectorAll('[data-action="new"]').forEach(b => b.onclick = () => { screen = 'form'; render(); }); document.querySelectorAll('[data-action="today"]').forEach(b => b.onclick = () => { screen = 'today'; render(); }); document.querySelectorAll('[data-retry]').forEach(b => b.onclick = async () => { visits = await syncPending(visits, fakeEndpoint); render(); }); const formEl = document.querySelector('#visit-form'); if (formEl) formEl.onsubmit = async (e) => { e.preventDefault(); const data = Object.fromEntries(new FormData(formEl)); visits = [addVisit(data), ...visits]; saveVisits(visits); screen = 'today'; render(); visits = await syncPending(visits, fakeEndpoint); render(); }; }
window.addEventListener('online', () => { online = true; visits = syncPending(visits, fakeEndpoint).then(v => { visits = v; render(); }); render(); });
window.addEventListener('offline', () => { online = false; render(); });
render();

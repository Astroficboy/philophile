import { api } from '../api.js';
import { esc, fmtLife, avatar, progress } from '../util.js';

export async function render(root) {
  const state = progress.read();
  const saved = Object.values(state.saved).sort((a, b) => b.at - a.at);
  const recent = Object.entries(state.visited).sort((a, b) => b[1].at - a[1].at).slice(0, 6);
  const all = saved.length ? await Promise.all(saved.map((item) => api.philosopher(item.id).catch(() => null))) : [];
  const people = all.filter(Boolean);
  const quizzes = state.quizzes;
  const accuracy = quizzes.length ? Math.round(100 * quizzes.reduce((total, q) => total + q.correct / q.total, 0) / quizzes.length) : null;
  const streak = progress.streak(state);

  root.innerHTML = `
    <div class="section-title library-title"><div><h1>Your library</h1><p class="muted">A private study space saved in this browser.</p></div><a class="btn primary" href="#/philosophers">Explore thinkers</a></div>
    <div class="stats-grid" aria-label="Learning summary">
      <section class="card stat"><span>${saved.length}</span><div>saved thinkers</div></section>
      <section class="card stat"><span>${streak}</span><div>day learning streak</div></section>
      <section class="card stat"><span>${quizzes.length}</span><div>quizzes completed${accuracy != null ? ` · ${accuracy}% average` : ''}</div></section>
    </div>
    <div class="two-col" style="margin-top:1.25rem">
      <section><div class="section-title"><h2>Saved thinkers</h2>${saved.length ? '<button class="btn small" type="button" data-clear-saved>Clear saved</button>' : ''}</div>
        <div class="grid">${people.map((p) => card(p, state.notes[p.id]?.text)).join('') || `<div class="card empty-state"><h3>Your library is waiting</h3><p class="muted">Save a thinker from any profile to build a personal reading list.</p><a class="btn primary" href="#/philosophers">Find a philosopher</a></div>`}</div>
      </section>
      <aside class="stack">
        <section class="card"><h3>Continue exploring</h3>${recent.length ? `<ul class="people-list">${recent.map(([id, item]) => `<li><a href="#/philosopher/${encodeURIComponent(id)}">${esc(item.name)}</a><span class="muted small">${item.count} visits</span></li>`).join('')}</ul>` : '<p class="muted small">Your recent profiles will appear here.</p>'}</section>
        <section class="card"><h3>Study prompt</h3><p class="muted">Choose one saved thinker, then ask the tutor: “What problem was this philosopher trying to solve?”</p><a href="#/learn">Open the tutor</a></section>
      </aside>
    </div>`;

  root.querySelector('[data-clear-saved]')?.addEventListener('click', () => {
    if (!confirm('Remove all saved thinkers from your Library? Your notes will remain.')) return;
    const next = progress.read();
    next.saved = {};
    progress.write(next);
    render(root);
  });
}

function card(p, note) {
  return `<article class="card saved-card"><div class="row" style="flex-wrap:nowrap">${avatar(p)}<div><h3><a href="#/philosopher/${encodeURIComponent(p.id)}">${esc(p.name)}</a></h3><div class="dates">${esc(fmtLife(p))}</div></div></div>
    ${note ? `<p class="personal-note">${esc(note)}</p>` : `<p class="muted">No personal note yet.</p>`}
    <a class="small" href="#/philosopher/${encodeURIComponent(p.id)}">Open profile and notes</a></article>`;
}

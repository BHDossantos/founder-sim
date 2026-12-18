// Prova case room UI v1 (14 Dec 2026). Needs PROVA (engine.js) and PROVA_CASES (cases.js).
// Mount: PROVA_CASE_UI.mount({ root, storageKey, getInputs, title }).
// Everything stays in this browser (localStorage); nothing is sent anywhere.
const PROVA_CASE_UI = (() => {
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const C = PROVA_CASES;
  const fmt = (cur) => (v) => (v < 0 ? '−' : '') + cur + Math.abs(Math.round(v)).toLocaleString('en');
  const fmtK = (cur) => (v) => Math.abs(v) >= 10000 ? (v < 0 ? '−' : '') + cur + (Math.abs(v) / 1000).toFixed(Math.abs(v) >= 100000 ? 0 : 1) + 'k' : fmt(cur)(v);

  function mount(opt) {
    const root = opt.root, LS = opt.storageKey || 'prova-cases-v1';
    let st = { done: {}, prog: {}, notes: {} };
    try { const s = JSON.parse(localStorage.getItem(LS) || 'null'); if (s && typeof s === 'object') st = { done: s.done || {}, prog: s.prog || {}, notes: s.notes || {} }; } catch (e) {}
    const save = () => { try { localStorage.setItem(LS, JSON.stringify(st)); } catch (e) {} };
    let theme = 'All', cur = null, picks = [], revealed = false;
    const byId = (id) => C.CASES.find((c) => c.id === id);
    const today = C.ofDay();

    root.innerHTML = `
      <div class="cr-head"><div><h2>Case room</h2><p class="lead">Step into a business at a turning point. Make four calls, see what each one does to the money, then compare your path with the best one Prova finds. Your calls build a decision profile across cases.</p></div>
      <p class="small cr-honest">Every case is fictional. Results come from Prova's money model with the numbers in the story, not from real companies, and "best" means best in the model.</p></div>
      <div class="cr-themes" role="group" aria-label="Case themes"></div>
      <div class="cr-lib"></div>
      <div class="cr-play" hidden></div>
      <div class="cr-prof"></div>`;
    const $ = (s) => root.querySelector(s);

    function renderLib() {
      $('.cr-themes').innerHTML = ['All'].concat(C.THEMES).map((t) => `<button type="button" data-theme="${esc(t)}" aria-pressed="${t === theme}">${esc(t)}</button>`).join('');
      const list = C.CASES.filter((c) => theme === 'All' || c.theme === theme);
      $('.cr-lib').innerHTML = list.map((c) => {
        const d = st.done[c.id], pg = st.prog[c.id];
        const status = d ? `<span class="cr-badge ok">Done · score ${d.score}</span>` : pg && pg.length ? `<span class="cr-badge">Call ${pg.length + 1} of ${c.calls.length}</span>` : '';
        return `<button type="button" class="cr-card" data-open="${c.id}"><span class="cr-theme">${esc(c.theme)}${c.id === today ? ' · <b>Case of the day</b>' : ''}</span><b class="cr-title">${esc(c.title)}</b><span class="cr-role">${esc(c.role)}</span><span class="cr-meta">${c.calls.length} calls · about ${c.minutes} min ${status}</span></button>`;
      }).join('');
    }

    function open(id, fresh) {
      cur = byId(id); if (!cur) return;
      const ok = (arr) => Array.isArray(arr) ? arr.filter((i, d) => cur.calls[d] && cur.calls[d].opts[i]).slice(0, cur.calls.length) : [];
      picks = fresh ? [] : st.prog[id] && st.prog[id].length ? ok(st.prog[id]) : st.done[id] ? ok(st.done[id].picks) : [];
      if (fresh) { delete st.prog[id]; save(); }
      revealed = false;
      $('.cr-play').hidden = false;
      renderPlay();
      $('.cr-play').scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
    function close() { cur = null; $('.cr-play').hidden = true; $('.cr-play').innerHTML = ''; renderLib(); }

    function factLine(c) {
      const m = fmt(c.base.currency || '€');
      return `<div class="cr-facts"><span>Cash at start <b>${m(c.base.startCash || 0)}</b></span><span>Overdraft <b>${c.limit ? m(c.limit) : 'none'}</b></span><span>Judged on <b>cash made by month ${c.months}</b></span></div>`;
    }
    function steps(c, d, end) {
      return `<ol class="cr-steps">${c.calls.map((_, i) => `<li class="${end || i < d ? 'done' : i === d ? 'now' : ''}">Call ${i + 1}</li>`).join('')}<li class="${end ? 'now' : ''}">Your pattern</li></ol>`;
    }

    function renderPlay() {
      const c = cur, m = fmt(c.base.currency || '€');
      const d = revealed ? picks.length - 1 : picks.length;
      if (picks.length === c.calls.length && !revealed) return renderEnd();
      const call = c.calls[d];
      let h = `<div class="cr-top"><button type="button" class="cr-back">← All cases</button><span class="cr-theme">${esc(c.theme)}</span></div>
        <h3 class="cr-h">${esc(c.title)}</h3>${steps(c, d, false)}
        <details class="cr-story"${d === 0 ? ' open' : ''}><summary>The story so far</summary><p>${esc(c.role)} ${esc(c.setup)}</p>${factLine(c)}${picks.slice(0, d).length ? `<p class="small">Your calls so far: ${picks.slice(0, d).map((i, j) => esc(c.calls[j].opts[i].label)).join(' → ')}</p>` : ''}</details>
        <div class="cr-call"><p class="cr-q"><span>Call ${d + 1}</span>${esc(call.q)}</p>
        <div class="cr-lens"><b>Think about it</b><p>${esc(call.lens)}</p></div>
        <div class="cr-opts">${call.opts.map((o, i) => `<button type="button" data-pick="${i}" ${revealed ? 'disabled' : ''} class="${revealed && picks[d] === i ? 'picked' : ''}" aria-pressed="${revealed && picks[d] === i}">${esc(o.label)}</button>`).join('')}</div>`;
      if (revealed) {
        const rev = C.reveal(c, picks, d), mc = C.moneyCall(rev), mine = picks[d];
        const anyFail = rev.some((x) => !x.now.ok);
        h += `<div class="cr-reveal"><p class="cr-verdict ${mc === mine ? 'good' : ''}">${mc === mine ? 'That was the money call in Prova\'s model.' : `In Prova's model the money call was: <b>${esc(call.opts[mc].label)}</b>.`}</p>
          <div class="scroll"><table><thead><tr><th>Option</th><th>Cash made if nothing else changes</th><th>Best still possible after it</th></tr></thead><tbody>${rev.map((x) => `<tr class="${x.i === mine ? 'me' : ''}"><td>${esc(x.label)}${x.i === mine ? '<span class="tag">your call</span>' : ''}${x.i === mc ? '<span class="tag">money call</span>' : ''}</td><td class="${x.now.ok ? '' : 'neg'}">${m(x.now.made)}${x.now.ok ? '' : ' · runs out of cash'}</td><td class="${x.anySafe ? '' : 'neg'}">${x.anySafe ? m(x.best.made) : 'Runs out of cash whatever comes next'}</td></tr>`).join('')}</tbody></table></div>
          <p class="small">"If nothing else changes" keeps the remaining calls at their default. "Best still possible" plays the remaining calls as well as the model allows.${anyFail ? ' "Runs out of cash" means cash falls below the overdraft.' : ''}</p>
          <div class="cr-unseen"><b>What the model can't see</b><p>${esc(call.unseen)}</p></div>
          <button type="button" class="primary cr-next">${d + 1 < c.calls.length ? `Next: call ${d + 2}` : 'See your pattern'}</button></div>`;
      }
      h += `</div>`;
      $('.cr-play').innerHTML = h;
    }

    function chart(c, mine, best) {
      const W = 640, H = 220, pad = { l: 58, r: 14, t: 14, b: 26 }, mk = fmtK(c.base.currency || '€');
      const a = mine.rows.map((r) => r.cash), b = best.rows.map((r) => r.cash), N = a.length;
      let lo = Math.min(0, -c.limit, ...a, ...b), hi = Math.max(1, ...a, ...b); const sp = hi - lo; hi += sp * 0.06; lo -= sp * 0.04;
      const x = (i) => pad.l + (W - pad.l - pad.r) * i / (N - 1), y = (v) => pad.t + (H - pad.t - pad.b) * (1 - (v - lo) / (hi - lo));
      const path = (arr) => arr.map((v, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)},${y(v).toFixed(1)}`).join('');
      let g = '';
      for (const v of [lo + (hi - lo) * 0.1, (lo + hi) / 2, hi - (hi - lo) * 0.1]) g += `<line x1="${pad.l}" x2="${W - pad.r}" y1="${y(v)}" y2="${y(v)}" class="cr-grid"/><text x="${pad.l - 6}" y="${y(v) + 4}" text-anchor="end">${esc(mk(v))}</text>`;
      g += `<line x1="${pad.l}" x2="${W - pad.r}" y1="${y(0)}" y2="${y(0)}" class="cr-zero"/>`;
      if (c.limit > 0) g += `<line x1="${pad.l}" x2="${W - pad.r}" y1="${y(-c.limit)}" y2="${y(-c.limit)}" class="cr-limit"/><text x="${W - pad.r}" y="${y(-c.limit) - 5}" text-anchor="end" class="cr-limtxt">Overdraft limit</text>`;
      for (let i = 0; i < N; i += 6) g += `<text x="${x(i)}" y="${H - 6}" text-anchor="middle">M${i + 1}</text>`;
      g += `<path d="${path(b)}" class="cr-best"/><path d="${path(a)}" class="cr-mine"/>`;
      return `<svg viewBox="0 0 ${W} ${H}" class="cr-chart" role="img" aria-label="Cash month by month: your path and the best path in the model">${g}</svg><div class="cr-legend"><span><i class="cr-mine-k"></i>Your path</span><span><i class="cr-best-k"></i>Best path in the model</span></div>`;
    }

    function renderEnd() {
      const c = cur, m = fmt(c.base.currency || '€'), r = C.result(c, picks);
      const [pn, pl] = r.pattern, [bn] = r.bestPattern;
      st.done[c.id] = { picks: picks.slice(), score: r.score, date: new Date().toISOString().slice(0, 10) }; delete st.prog[c.id]; save();
      const inputs = opt.getInputs ? opt.getInputs() : null;
      let h = `<div class="cr-top"><button type="button" class="cr-back">← All cases</button><span class="cr-theme">${esc(c.theme)}</span></div>
        <h3 class="cr-h">${esc(c.title)}</h3>${steps(c, c.calls.length, true)}
        <div class="cr-end"><div class="cr-pattern"><span>Your pattern in this case</span><b>${esc(pn)}</b><p>${esc(pl)}</p>${bn !== pn ? `<p class="small">The best path in the model leans differently: <b>${esc(bn)}</b>.</p>` : '<p class="small">The best path in the model leans the same way.</p>'}</div>
        <div class="cr-score"><div><b>${r.score}</b><span>Judgment score, 0 to 100</span></div><div><b>${r.matched} of ${c.calls.length}</b><span>Money calls matched</span></div><div><b>${r.rank} of ${r.n}</b><span>Your path among every possible path</span></div><div><b class="${r.mine.ok ? '' : 'neg'}">${r.mine.ok ? m(r.mine.made) : 'Ran out'}</b><span>Cash made by month ${c.months}</span></div></div></div>
        <p class="small">The score ranks your four calls against all ${r.n} combinations in Prova's model: 100 is the best path, 0 the worst. Paths that run past the overdraft rank below every path that doesn't. Cash made leaves out investor money and loan still owed.</p>
        ${chart(c, r.mine, r.best)}
        <div class="scroll"><table class="cr-paths"><thead><tr><th>Call</th><th>Your call</th><th>Best path in the model</th></tr></thead><tbody>${c.calls.map((call, d) => `<tr class="${picks[d] === r.best.picks[d] ? '' : 'diff'}"><td>${d + 1}. ${esc(call.q)}</td><td>${esc(call.opts[picks[d]].label)}</td><td>${esc(call.opts[r.best.picks[d]].label)}${picks[d] === r.best.picks[d] ? ' <span class="tag">same</span>' : ''}</td></tr>`).join('')}<tr><td><b>Cash made</b></td><td><b class="${r.mine.ok ? '' : 'neg'}">${m(r.mine.made)}${r.mine.ok ? '' : ' (ran out)'}</b></td><td><b>${m(r.best.made)}</b></td></tr></tbody></table></div>
        <div class="cr-lesson"><b>The lesson</b><p>${esc(c.lesson)}</p><label for="cr-note">${esc(c.reflect)}</label><textarea id="cr-note" maxlength="1000" placeholder="Your answer stays in this browser.">${esc(st.notes[c.id] || '')}</textarea></div>`;
      if (inputs && inputs.price !== undefined) {
        const y = C.onYours(c, picks, inputs), my = fmt(inputs.currency || '€');
        const dc = y.after.cashEnd - y.before.cashEnd;
        h += `<div class="cr-yours"><b>Your four moves on ${esc(inputs.name || 'your business')}</b><p>Applied as the same changes (for example, price up 15%) to the numbers in the simulator above: cash at month ${inputs.months || 24} goes from ${my(y.before.cashEnd)} to ${my(y.after.cashEnd)} (${dc >= 0 ? '+' : ''}${my(dc)}), lowest cash from ${my(y.before.minCash)} to ${my(y.after.minCash)}. A rough read: the moves were written for this case's business.</p></div>`;
      }
      h += `<div class="cr-actions"><button type="button" class="primary cr-replay">Replay with different calls</button><button type="button" class="cr-back">Back to all cases</button></div>`;
      $('.cr-play').innerHTML = h;
      renderLib(); renderProf();
    }

    function renderProf() {
      const pr = C.profile(st.done);
      if (!pr.cases) { $('.cr-prof').innerHTML = `<div class="cr-profile"><h3>Your decision profile</h3><p class="small">Finish a case to start your profile. It shows how you lean across six dimensions, and it stays in this browser.</p></div>`; return; }
      const [pn, pl] = pr.pattern;
      $('.cr-prof').innerHTML = `<div class="cr-profile"><div class="head"><h3>Your decision profile</h3><button type="button" class="cr-reset">Clear my profile</button></div>
        <p><b>${esc(pn)}.</b> ${esc(pl)} Based on ${pr.cases} of ${C.CASES.length} cases; money calls matched ${pr.matched} of ${pr.calls}.</p>
        <div class="cr-dims">${C.DIMS.map(([k, label, hi, lo]) => { const v = pr.lean[k], w = Math.abs(v) * 50; return `<div class="cr-dim"><span class="cr-dl">${esc(label)}</span><div class="cr-track"><div class="cr-fill ${v < 0 ? 'lo' : 'hi'}" style="width:${w.toFixed(1)}%"></div><div class="cr-mid"></div></div><span class="cr-dv">${v === 0 ? 'neutral' : esc(v > 0 ? hi : lo)}</span></div>`; }).join('')}</div>
        <p class="small">Each option leans on one or more dimensions; a full bar means every call you made leaned that way. A lean is a habit to notice, not a grade.</p></div>`;
    }

    root.addEventListener('click', (e) => {
      const t = e.target.closest('button'); if (!t || !root.contains(t)) return;
      if (t.dataset.theme) { theme = t.dataset.theme; renderLib(); return; }
      if (t.dataset.open) { open(t.dataset.open, false); return; }
      if (t.classList.contains('cr-back')) { close(); root.scrollIntoView({ behavior: 'smooth', block: 'start' }); return; }
      if (t.dataset.pick !== undefined && cur && !revealed) { picks.push(+t.dataset.pick); revealed = true; st.prog[cur.id] = picks.slice(); save(); renderPlay(); renderLib(); return; }
      if (t.classList.contains('cr-next')) { revealed = false; renderPlay(); $('.cr-play').scrollIntoView({ behavior: 'smooth', block: 'start' }); return; }
      if (t.classList.contains('cr-replay') && cur) { open(cur.id, true); return; }
      if (t.classList.contains('cr-reset')) { st = { done: {}, prog: {}, notes: {} }; save(); renderProf(); renderLib(); if (cur && picks.length === cur.calls.length) close(); }
    });
    root.addEventListener('input', (e) => { if (e.target.id === 'cr-note' && cur) { st.notes[cur.id] = e.target.value.slice(0, 1000); save(); } });

    renderLib(); renderProf();
    return { open, refresh() { if (cur && picks.length === cur.calls.length && !revealed) renderEnd(); } };
  }
  return { mount };
})();
if (typeof module !== 'undefined') module.exports = PROVA_CASE_UI;

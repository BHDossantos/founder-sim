// Prova public app UI. Needs PROVA (engine.js) and PROVA_PRESETS (public/presets.js) loaded first.
(() => {
const $ = (s) => document.querySelector(s);
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const LS_RUN = 'prova-public-run-v1', LS_CALLS = 'prova-public-calls-v1', LS_THEME = 'prova-theme';
let CUR = '€';
const money = (v) => (v < 0 ? '−' : '') + CUR + Math.abs(Math.round(v)).toLocaleString('en');
const moneyK = (v) => Math.abs(v) >= 10000 ? (v < 0 ? '−' : '') + CUR + (Math.abs(v) / 1000).toFixed(Math.abs(v) >= 100000 ? 0 : 1) + 'k' : money(v);
const pct = (v) => Math.round(v * 100) + '%';
const n1 = (v) => (Math.round(v * 10) / 10).toLocaleString('en');
const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const nextMonth = () => { const d = new Date(); d.setDate(1); d.setMonth(d.getMonth() + 1); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0'); };

// theme
const root = document.documentElement;
try { const th = localStorage.getItem(LS_THEME); if (th === 'light' || th === 'dark') root.dataset.theme = th; } catch (e) {}
$('#theme').addEventListener('click', () => {
  const dark = root.dataset.theme ? root.dataset.theme === 'dark' : matchMedia('(prefers-color-scheme: dark)').matches;
  root.dataset.theme = dark ? 'light' : 'dark';
  try { localStorage.setItem(LS_THEME, root.dataset.theme); } catch (e) {}
  draw();
});
let toastT = null;
function toast(msg) { const t = $('#toast'); t.textContent = msg; t.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('on'), 2600); }

const FIELDS = [
  ['Offer', true, '', [['subscription', 'How customers pay', 'sel', [[1, 'Monthly subscription'], [0, 'One-time purchase']]], ['price', 'Price (a month, or per sale)', 'money'], ['launchPrice', 'Launch price', 'money'], ['launchMonths', 'Launch months', 'int'], ['launchUpfront', 'Launch price paid upfront for the whole launch period', 'bool'], ['usageUnits', 'Usage per customer a month', 'num'], ['usagePrice', 'Price per usage unit', 'money']]],
  ['Customers', true, '', [['unpaidLeads', 'Leads a month (free channels)', 'num'], ['leadGrowth', 'Lead growth a month', 'pct'], ['growthMonths', 'Growth stops after month (0 = never)', 'int'], ['conversion', 'Leads who buy', 'pct'], ['rampMonths', 'Months to reach full conversion', 'int'], ['churn', 'Subscribers who leave each month', 'pct'], ['capacity', 'Most customers you can serve (0 = no limit)', 'int'], ['startCustomers', 'Customers at start', 'num']]],
  ['Costs', true, '', [['feePct', 'Payment fees', 'pct'], ['cogsPct', 'Cost of goods (share of revenue)', 'pct'], ['varCost', 'Cost per customer or sale', 'money'], ['fixedCost', 'Fixed costs a month', 'money'], ['fixedGrowth', 'Fixed cost growth a month', 'pct'], ['setupCost', 'Setup cost in month 1', 'money']]],
  ['Paid marketing', false, 'optional', [['paidSpend', 'Paid marketing a month', 'money'], ['spendGrowth', 'Spend growth a month', 'pct'], ['costPerLead', 'Cost per paid lead', 'money']]],
  ['Follow-on sale', false, 'optional', [['followShare', 'Buyers who take it', 'pct'], ['followPrice', 'Follow-on price', 'money'], ['followDelay', 'Months after first sale', 'int'], ['followCost', 'Cost to deliver it', 'money']]],
  ['Cash and funding', false, '', [['startCash', 'Cash at start', 'money'], ['payLag', 'Months until customers pay (0 to 3)', 'int'], ['openReceivables', 'Owed to you at the start', 'money'], ['equityAmount', 'Investor money', 'money'], ['equityPct', 'Share you give the investor', 'pct'], ['equityMonth', 'Investor money arrives in month', 'int'], ['loanAmount', 'Loan', 'money'], ['loanRate', 'Loan interest a year', 'pct'], ['loanTerm', 'Loan term in months', 'int'], ['loanMonth', 'Loan arrives in month', 'int']]],
  ['Your time', false, 'optional', [['hoursPerSale', 'Hours per new customer', 'num'], ['hoursPerCustomer', 'Hours per subscriber a month', 'num'], ['hoursPerFollow', 'Hours per follow-on sale', 'num'], ['hoursAvailable', 'Hours you have a month', 'num']]],
];
const ALLF = FIELDS.flatMap((g) => g[3]);
const labelOf = (k) => (ALLF.find((f) => f[0] === k) || [k, k])[1];
const SCEN_LABEL = { conv: 'Conversion', leads: 'Leads', cpl: 'Cost per lead', churn: 'Churn', price: 'Price collected', fixed: 'Fixed costs' };
const GROWTH = ['leadGrowth', 'spendGrowth', 'fixedGrowth'];
const typeOf = {}; for (const [k, , t] of ALLF) typeOf[k] = t;
const PRESET_KEYS = Object.keys(PROVA_PRESETS);
const KEY_INPUTS = ['price', 'unpaidLeads', 'conversion', 'churn', 'varCost', 'fixedCost'];

let p = {}, src = {}, key = PRESET_KEYS[0], scen = JSON.parse(JSON.stringify(PROVA.DEFAULT_SCEN)), metric = 'cash', calls = {}, lastRes = null;
try { calls = JSON.parse(localStorage.getItem(LS_CALLS) || '{}') || {}; } catch (e) { calls = {}; }
const monthName = (i, short) => { const m = /^(\d{4})-(\d{2})$/.exec(p.startLabel || ''); if (!m) return 'Month ' + (i + 1); const t = (+m[2] - 1) + i, y = +m[1] + Math.floor(t / 12); return MON[t % 12] + (short ? ' ' + String(y).slice(2) : ' ' + y); };

$('#pills').innerHTML = PRESET_KEYS.map((k) => `<button type="button" data-k="${k}" aria-pressed="false">${esc(k === 'blank' ? 'Start from scratch' : PROVA_PRESETS[k].name)}</button>`).join('');

function buildForm() {
  let h = `<div class="ihead"><h3 style="margin:0">Your numbers</h3><p class="small" style="margin:4px 0 0">Change any number. Results update as you type.</p></div>`;
  h += `<details open><summary>Business</summary><div class="body"><div class="grid2"><div class="fld wide"><label for="f-name">Name</label><input id="f-name" type="text" maxlength="60"></div><div class="fld"><label for="f-currency">Currency</label><select id="f-currency"><option>€</option><option>$</option><option>£</option></select></div><div class="fld"><label for="f-startLabel">First month (YYYY-MM)</label><input id="f-startLabel" type="text" placeholder="2027-01" inputmode="numeric"></div><div class="fld wide"><label for="f-months">Months to simulate (12 to 60)</label><input id="f-months" type="number" min="12" max="60" step="1" inputmode="numeric"></div></div></div></details>`;
  for (const [g, open, hint, fs] of FIELDS) {
    h += `<details${open ? ' open' : ''}><summary>${g}${hint ? `<small>${hint}</small>` : ''}</summary><div class="body"><div class="grid2">`;
    for (const [k, l, t, opts] of fs) {
      if (t === 'bool') { h += `<div class="fld wide"><label class="chk" for="f-${k}"><input id="f-${k}" type="checkbox"><span>${l}</span><span class="src" id="b-${k}"></span></label></div>`; continue; }
      if (t === 'sel') { h += `<div class="fld wide"><label for="f-${k}"><span>${l}</span><span class="src" id="b-${k}"></span></label><select id="f-${k}">${opts.map(([v, n]) => `<option value="${v}">${n}</option>`).join('')}</select></div>`; continue; }
      const unit = t === 'pct' ? '%' : t === 'money' ? '<span class="cur">€</span>' : '';
      h += `<div class="fld"><label for="f-${k}"><span>${l}</span><span class="src" id="b-${k}"></span></label><div class="u"><input id="f-${k}" type="number" step="${t === 'int' ? 1 : 'any'}" min="${GROWTH.includes(k) ? -100 : 0}" inputmode="decimal">${unit ? `<span class="unit">${unit}</span>` : ''}</div></div>`;
    }
    h += `</div></div></details>`;
  }
  h += `<details><summary>Worst and best case<small>advanced</small></summary><div class="body"><p class="small">1 means as entered. 0.6 means 40% lower in that case.</p><div class="grid2">`;
  for (const k of Object.keys(SCEN_LABEL)) h += `<div class="fld"><label for="s-${k}-w">${SCEN_LABEL[k]}, worst</label><input id="s-${k}-w" type="number" step="0.05" min="0" inputmode="decimal"></div><div class="fld"><label for="s-${k}-b">${SCEN_LABEL[k]}, best</label><input id="s-${k}-b" type="number" step="0.05" min="0" inputmode="decimal"></div>`;
  h += `</div></div></details><button type="button" class="reset" id="resetBtn">Reset to the example</button>`;
  $('#inputs').innerHTML = h;
}
function paintBadges() {
  for (const k in typeOf) { const b = $('#b-' + k); if (!b) continue; const s = src[k] === 'edited'; b.className = 'src' + (s ? ' edited' : ''); b.textContent = s ? 'Yours' : ''; }
  document.querySelectorAll('.cur').forEach((e) => { e.textContent = CUR; }); $('#tUnit').textContent = CUR;
}
function fillForm() {
  CUR = p.currency || '€';
  $('#f-name').value = p.name; $('#f-months').value = p.months; $('#f-currency').value = CUR; $('#f-startLabel').value = p.startLabel || '';
  for (const k in typeOf) {
    const el = $('#f-' + k), v = p[k] || 0, t = typeOf[k];
    if (t === 'bool') el.checked = !!v; else if (t === 'sel') el.value = String(v); else el.value = t === 'pct' ? +(v * 100).toFixed(4) : v;
  }
  for (const k in SCEN_LABEL) { $(`#s-${k}-w`).value = scen[k].worst; $(`#s-${k}-b`).value = scen[k].best; }
  $('#tMrr').value = p.targetMrr || 0; $('#tMonth').value = p.targetMonth || 12;
  paintBadges();
}
const clampNum = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
function sanitize() {
  p.months = clampNum(Math.round(+p.months || 24), 12, 60);
  for (const k in typeOf) { let v = +p[k]; if (!isFinite(v)) v = 0; p[k] = clampNum(v, -1e9, 1e9); }
  for (const k of ['launchMonths', 'rampMonths', 'followDelay', 'equityMonth', 'loanMonth', 'growthMonths']) p[k] = clampNum(Math.round(p[k]), 0, 60);
  p.loanTerm = clampNum(Math.round(p.loanTerm) || 1, 1, 360);
  if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(p.startLabel || '')) p.startLabel = nextMonth();
  if (!['€', '$', '£'].includes(p.currency)) p.currency = '€';
  p.targetMrr = clampNum(+p.targetMrr || 0, 0, 1e9); p.targetMonth = clampNum(Math.round(+p.targetMonth || 12), 1, 60);
}
function readForm(changedId) {
  p.name = $('#f-name').value.trim().slice(0, 60) || 'Your business';
  p.months = +$('#f-months').value || 24;
  p.currency = $('#f-currency').value; CUR = p.currency;
  const sl = $('#f-startLabel').value.trim(); p.startLabel = /^\d{4}-(0[1-9]|1[0-2])$/.test(sl) ? sl : p.startLabel;
  for (const k in typeOf) {
    const el = $('#f-' + k), t = typeOf[k];
    let v = t === 'bool' ? (el.checked ? 1 : 0) : +el.value;
    if (!isFinite(v)) v = 0;
    if (t !== 'bool' && t !== 'sel' && !GROWTH.includes(k) && v < 0) v = 0;
    p[k] = t === 'pct' ? v / 100 : v;
  }
  if (changedId && changedId.startsWith('f-')) { const k = changedId.slice(2); if (k in typeOf) src[k] = 'edited'; }
  for (const k in SCEN_LABEL) { scen[k].worst = clampNum(+$(`#s-${k}-w`).value || 1, 0, 10); scen[k].best = clampNum(+$(`#s-${k}-b`).value || 1, 0, 10); }
  p.targetMrr = +$('#tMrr').value || 0; p.targetMonth = +$('#tMonth').value || 12;
  sanitize();
}
function load(k) {
  key = k; const pr = JSON.parse(JSON.stringify(PROVA_PRESETS[k]));
  src = {}; delete pr.blurb; p = pr; scen = JSON.parse(JSON.stringify(PROVA.DEFAULT_SCEN)); sanitize();
  fillForm(); render();
}
function save() { try { localStorage.setItem(LS_RUN, JSON.stringify({ key, p, src, scen })); } catch (e) {} }

function render() {
  document.querySelectorAll('#pills button').forEach((b) => b.setAttribute('aria-pressed', b.dataset.k === key));
  const pre = PROVA_PRESETS[key];
  $('#blurb').textContent = pre && p.name === pre.name ? pre.blurb : '';
  const base = PROVA.scenario(p, scen, 'base'), worst = PROVA.scenario(p, scen, 'worst'), best = PROVA.scenario(p, scen, 'best');
  const mc = PROVA.monteCarlo(p, scen, 1000, 7);
  lastRes = { base, worst, best, mc };
  const s = base.summary, w = worst.summary;
  const be = s.breakEvenMonth ? `makes an operating profit from ${monthName(s.breakEvenMonth - 1)}` : `doesn't reach a profit within ${p.months} months`;
  const need = w.fundingNeeded > 0 ? `In the worst case you'd need ${money(w.fundingNeeded)} of extra cash` : `Even in the worst case you don't run out of cash`;
  const cap = s.hoursOverMonth ? ` You run out of hours in ${monthName(s.hoursOverMonth - 1)}.` : '';
  $('#finding').textContent = `${p.name} ${be} and brings in ${money(s.mrr12)} in month 12. ${need}.${cap}`;
  const figs = [[money(s.rec3), 'Cash in, first 90 days'], [money(s.rec12), 'Cash in, first 12 months'], [money(s.mrr12), 'Revenue in month 12'], [s.breakEvenMonth ? monthName(s.breakEvenMonth - 1, true) : 'Not yet', 'First profitable month'], [money(w.fundingNeeded), 'Extra cash needed, worst case', w.fundingNeeded > 0], [p.targetMrr > 0 ? pct(mc.pTarget) : '—', p.targetMrr > 0 ? `of 1,000 runs reach ${moneyK(p.targetMrr)} in month ${p.targetMonth}` : 'Set a target below']];
  $('#figs').innerHTML = figs.map(([v, l, bad]) => `<div><div class="fig-n${bad ? ' neg' : ''}">${esc(v)}</div><div class="fig-l">${esc(l)}</div></div>`).join('');
  const example = KEY_INPUTS.filter((k) => !(k === 'churn' && !p.subscription) && src[k] !== 'edited' && p[k]);
  const st = $('#status');
  st.className = 'status' + (example.length ? '' : ' ok');
  st.innerHTML = (example.length
    ? `<span><span class="dot"></span>Still using example numbers for ${esc(example.slice(0, 3).map((k) => labelOf(k).toLowerCase().replace(/ \(.*\)$/, '')).join(', '))}${example.length > 3 ? ` and ${example.length - 3} more` : ''}. Change them to yours to make this your plan.</span>`
    : `<span><span class="dot"></span>All the key numbers are yours. It's still an estimate, so check it against real sales as they come in.</span>`) + `<span class="rid">Run ${PROVA.runId(p, scen)}</span>`;
  const rows = [['First profitable month', (x) => x.breakEvenMonth ? monthName(x.breakEvenMonth - 1, true) : 'None'], ['Cash in, first 12 months', (x) => money(x.rec12)], ['Lowest cash', (x) => money(x.minCash) + ' (' + monthName(x.minCashMonth - 1, true) + ')'], ['Extra cash needed', (x) => money(x.fundingNeeded)], [s.subscription ? 'Customers, month 12' : 'Sales, first 12 months', (x) => n1(s.subscription ? x.cust12 : x.sales12)], ['Revenue in month 12', (x) => money(x.mrr12)], [`Cash at month ${p.months}`, (x) => money(x.cashEnd)]];
  $('#scen').innerHTML = `<thead><tr><th></th><th>Worst</th><th>Base</th><th>Best</th><th>1,000 runs, middle 80%</th></tr></thead><tbody>` + rows.map(([l, f], i) => {
    let extra = '';
    if (i === 5) extra = `${money(mc.mrr12.p10)} to ${money(mc.mrr12.p90)}`; else if (i === 6) extra = `${money(mc.cashEnd.p10)} to ${money(mc.cashEnd.p90)}`; else if (i === 2) extra = `${money(mc.minCash.p10)} to ${money(mc.minCash.p90)}`;
    return `<tr><td>${l}</td><td>${esc(f(w))}</td><td><b>${esc(f(s))}</b></td><td>${esc(f(best.summary))}</td><td>${extra}</td></tr>`;
  }).join('') + `<tr><td>Unit economics</td><td colspan="4" style="text-align:left;white-space:normal">Margin ${money(s.margin)} per ${s.subscription ? 'customer a month' : 'sale'} · lifetime value ${money(s.ltv)}${s.cac ? ` · paid cost to win a customer ${money(s.cac)}` : ''}${s.postMoney ? ` · investor values it at ${money(s.postMoney)}, you keep ${pct(s.founderPct)}` : ''}${s.peakHours ? ` · peak time ${Math.round(s.peakHours)} h a month` : ''}</td></tr></tbody>`;
  draw(); renderCards(); renderBars(); renderTarget(); renderMonths(); save();
}

const chart = $('#chart');
function niceStep(raw) { const p10 = 10 ** Math.floor(Math.log10(raw || 1)); const m = raw / p10; return (m < 1.5 ? 1 : m < 3 ? 2 : m < 7 ? 5 : 10) * p10; }
function draw() {
  if (!lastRes) return;
  const W = chart.clientWidth, H = chart.clientHeight; if (!W || !H) return;
  const { base, worst, best, mc } = lastRes;
  const pad = { l: W < 520 ? 54 : 68, r: 18, t: 18, b: 32 };
  const pick = metric === 'revenue' ? 'earned' : metric;
  const series = [worst.rows.map((r) => r[pick]), base.rows.map((r) => r[pick]), best.rows.map((r) => r[pick])];
  let all = series.flat();
  const extra = metric === 'revenue' ? base.rows.map((r) => r.receipts) : null;
  if (extra) all = all.concat(extra);
  if (metric === 'cash') all = all.concat(mc.band.map((b) => b.p10), mc.band.map((b) => b.p90));
  if (metric === 'hours' && p.hoursAvailable > 0) all.push(p.hoursAvailable);
  let lo = Math.min(0, ...all), hi = Math.max(1, ...all); const span = hi - lo; hi += span * 0.08; if (lo < 0) lo -= span * 0.04;
  const N = base.rows.length, x = (i) => pad.l + (W - pad.l - pad.r) * (i / (N - 1 || 1)), y = (v) => pad.t + (H - pad.t - pad.b) * (1 - (v - lo) / (hi - lo));
  const step = niceStep((hi - lo) / (H < 320 ? 4 : 6));
  const fmt = (v) => metric === 'active' ? n1(v) : metric === 'hours' ? Math.round(v) + ' h' : moneyK(v);
  let g = `<defs><linearGradient id="gArea" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#10b981" stop-opacity=".28"/><stop offset="1" stop-color="#10b981" stop-opacity="0"/></linearGradient></defs>`;
  for (let v = Math.ceil(lo / step) * step; v <= hi; v += step) g += `<line x1="${pad.l}" x2="${W - pad.r}" y1="${y(v)}" y2="${y(v)}" stroke="var(--line)" stroke-width="${Math.abs(v) < step / 2 ? 1.8 : 1}"/><text x="${pad.l - 8}" y="${y(v) + 4}" text-anchor="end">${esc(fmt(v))}</text>`;
  const every = W < 520 ? 6 : N > 36 ? 6 : 3;
  for (let i = 0; i < N; i += every) g += `<text x="${x(i)}" y="${H - 9}" text-anchor="${i === 0 ? 'start' : 'middle'}">${esc(monthName(i, true))}</text>`;
  const path = (arr) => arr.map((v, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)},${y(v).toFixed(1)}`).join('');
  if (metric === 'cash') {
    const top = mc.band.map((b, i) => `${x(i)},${y(b.p90)}`).join(' '), bot = mc.band.map((b, i) => `${x(i)},${y(b.p10)}`).reverse().join(' ');
    g += `<polygon points="${top} ${bot}" fill="#10b981" opacity=".14"/>`;
  } else {
    g += `<path d="${path(series[1])}L${x(N - 1)},${y(Math.max(lo, 0))}L${x(0)},${y(Math.max(lo, 0))}Z" fill="url(#gArea)"/>`;
  }
  if (metric === 'hours' && p.hoursAvailable > 0) g += `<line x1="${pad.l}" x2="${W - pad.r}" y1="${y(p.hoursAvailable)}" y2="${y(p.hoursAvailable)}" stroke="var(--warn)" stroke-width="2" stroke-dasharray="3 4"/><text x="${pad.l + 6}" y="${y(p.hoursAvailable) - 7}" style="fill:var(--warn)">Hours you have</text>`;
  g += `<path d="${path(series[2])}" fill="none" stroke="var(--ink)" stroke-opacity=".4" stroke-width="2"/>`;
  g += `<path d="${path(series[0])}" fill="none" stroke="var(--bad)" stroke-width="2" stroke-dasharray="6 5"/>`;
  if (extra) g += `<path d="${path(extra)}" fill="none" stroke="var(--green-d)" stroke-width="2" stroke-dasharray="2 4"/>`;
  g += `<path d="${path(series[1])}" fill="none" stroke="#10b981" stroke-width="3.5" stroke-linejoin="round" stroke-linecap="round"/>`;
  const last = series[1][N - 1];
  g += `<circle cx="${x(N - 1)}" cy="${y(last)}" r="6" fill="#10b981" stroke="var(--card)" stroke-width="3"/><text x="${x(N - 1) - 10}" y="${y(last) - 12}" text-anchor="end" style="fill:var(--ink);font-weight:600">${esc(fmt(last))}</text>`;
  chart.innerHTML = g;
  const lg = [['#10b981', 'Base'], ['var(--bad)', 'Worst'], ['var(--ink);opacity:.4', 'Best']];
  if (metric === 'cash') lg.push(['#10b981;opacity:.25;height:10px', 'Middle 80% of 1,000 runs']);
  if (extra) lg.push(['repeating-linear-gradient(90deg,var(--green-d) 0 3px,transparent 3px 6px)', 'Cash in, base']);
  $('#legend').innerHTML = lg.map(([c, l]) => `<span><i style="background:${c}"></i>${l}</span>`).join('');
}
if (window.ResizeObserver) new ResizeObserver(draw).observe(chart); else window.addEventListener('resize', draw);
document.querySelectorAll('.seg button').forEach((b) => b.addEventListener('click', () => { metric = b.dataset.m; document.querySelectorAll('.seg button').forEach((o) => o.setAttribute('aria-pressed', o === b)); draw(); }));

function renderCards() {
  const ds = PROVA.decisions(p), who = $('#who').value, mine = (calls[key] || {})[who] || {};
  $('#cards').innerHTML = ds.map((d) => {
    const pick = mine[d.id];
    let h = `<div class="dcard"><h3>${esc(d.q)}</h3><div class="note">${esc(d.note)}</div><div class="opts">` + d.opts.map((o, i) => `<button type="button" data-d="${esc(d.id)}" data-i="${i}" class="${pick === i ? 'picked' : ''}" aria-pressed="${pick === i}">${esc(o.label)}</button>`).join('') + `</div>`;
    if (pick !== undefined && d.opts[pick]) {
      const bestCash = d.opts.reduce((a, o, i) => o.result.cashEnd > d.opts[a].result.cashEnd ? i : a, 0);
      const bestGrow = d.opts.reduce((a, o, i) => o.result.mrr12 > d.opts[a].result.mrr12 ? i : a, 0);
      h += `<div class="reveal scroll"><table><thead><tr><th>Option</th><th>Revenue m12</th><th>Lowest cash</th><th>Cash m${p.months}</th></tr></thead><tbody>` + d.opts.map((o, i) => `<tr class="${i === pick ? 'me' : ''}"><td>${esc(o.label)}${i === pick ? '<span class="tag">your call</span>' : ''}${i === bestCash ? '<span class="tag">most cash</span>' : ''}${i === bestGrow && bestGrow !== bestCash ? '<span class="tag">most growth</span>' : ''}</td><td>${money(o.result.mrr12)}</td><td class="${o.result.minCash < 0 ? 'neg' : ''}">${money(o.result.minCash)}</td><td>${money(o.result.cashEnd)}</td></tr>`).join('') + `</tbody></table></div>`;
    }
    return h + `</div>`;
  }).join('');
  renderProfile(ds);
}
function renderProfile(ds) {
  const byWho = calls[key] || {}, lines = [];
  for (const who of Object.keys(byWho)) {
    const mine = byWho[who]; const picked = ds.filter((d) => mine[d.id] !== undefined && d.opts[mine[d.id]]); if (!picked.length) continue;
    let risk = 0, long = 0, growth = 0, cash = 0, hits = 0;
    for (const d of picked) { const o = d.opts[mine[d.id]]; risk += o.tags.risk; long += o.tags.horizon; if (o.tags.style === 'growth') growth++; if (o.tags.style === 'cash') cash++; const bc = d.opts.reduce((a, x, i) => x.result.cashEnd > d.opts[a].result.cashEnd ? i : a, 0); if (bc === mine[d.id]) hits++; }
    const k = picked.length;
    lines.push(`<p><b>${esc(who)}</b>, ${k} of ${ds.length} calls: ${risk / k >= 0.5 ? 'takes risk' : 'plays it safe'}, ${long / k >= 0.5 ? 'thinks long term' : 'thinks near term'}, leans ${growth > cash ? 'growth' : cash > growth ? 'cash' : 'balanced'}. Picked the option with the most cash ${hits} of ${k} times.</p>`);
  }
  const names = Object.keys(byWho), diff = [];
  for (let a = 0; a < names.length; a++) for (let b = a + 1; b < names.length; b++) for (const d of ds) { const x = (byWho[names[a]] || {})[d.id], y2 = (byWho[names[b]] || {})[d.id]; if (x !== undefined && y2 !== undefined && x !== y2 && d.opts[x] && d.opts[y2]) diff.push(`${esc(d.q)} ${esc(names[a])}: ${esc(d.opts[x].label)}. ${esc(names[b])}: ${esc(d.opts[y2].label)}.`); }
  $('#profile').innerHTML = (lines.join('') || '<p>No answers yet for this business. Pick an option on any card to see every outcome.</p>') + (diff.length ? `<p><b>Where you differ</b></p><ul>${diff.map((x) => `<li>${x}</li>`).join('')}</ul>` : '');
}
function saveCalls() { try { localStorage.setItem(LS_CALLS, JSON.stringify(calls)); } catch (x) {} }
$('#cards').addEventListener('click', (e) => { const b = e.target.closest('button[data-d]'); if (!b) return; const who = $('#who').value; calls[key] = calls[key] || {}; calls[key][who] = calls[key][who] || {}; calls[key][who][b.dataset.d] = +b.dataset.i; saveCalls(); renderCards(); });
$('#who').addEventListener('change', renderCards);
$('#resetCalls').addEventListener('click', () => { if (calls[key]) delete calls[key][$('#who').value]; saveCalls(); renderCards(); });

function renderBars() {
  const sens = PROVA.sensitivity(p, 'cashEnd'); const max = Math.max(1, ...sens.map((s) => Math.max(Math.abs(s.lo), Math.abs(s.hi))));
  const w = (v) => (Math.abs(v) / max * 50).toFixed(1) + '%';
  $('#bars').innerHTML = sens.length ? sens.slice(0, 8).map((s) => {
    const down = Math.min(s.lo, s.hi), up = Math.max(s.lo, s.hi);
    return `<div class="bar"><span>${esc(s.label)}${src[s.key] === 'edited' ? ' <span class="src edited">Yours</span>' : ''}</span><div class="track"><div class="lo" style="width:${w(Math.min(0, down))}"></div><div class="hi" style="width:${w(Math.max(0, up))}"></div><div class="mid"></div></div><span class="v">±${moneyK(s.swing / 2)}</span></div>`;
  }).join('') + `<p class="small" style="margin-top:8px">Change in cash at month ${p.months} when that one number moves 20%.</p>` : '<p class="small">Enter some numbers first.</p>';
}
function renderTarget() {
  if (!(p.targetMrr > 0)) { $('#tOut').textContent = ''; $('#tNote').textContent = 'Enter a revenue level to see the leads it takes.'; return; }
  const r = PROVA.leadsForTarget(p, p.targetMrr, p.targetMonth);
  if (r.leads === null) { $('#tOut').textContent = 'Not reachable'; $('#tNote').textContent = 'Even very high lead numbers do not get there. Check price, churn or capacity.'; return; }
  $('#tOut').textContent = r.already ? 'Already on track' : `${Math.ceil(r.leads).toLocaleString('en')} leads a month`;
  $('#tNote').textContent = r.already ? `Your current plan reaches ${money(p.targetMrr)} by ${monthName(p.targetMonth - 1)}.` : `That's the month 1 figure, growing ${pct(p.leadGrowth)} a month as in your inputs. Today you start at ${n1(p.unpaidLeads)}.`;
}
const MCOLS = [['m', 'Month', (v) => monthName(v - 1, true)], ['newCust', 'New', n1], ['active', 'Customers', n1], ['earned', 'Revenue', money], ['receipts', 'Cash in', money], ['owed', 'Owed to you', money], ['costs', 'Costs', money], ['opProfit', 'Profit', money], ['cash', 'Cash', money], ['hours', 'Hours', (v) => Math.round(v)]];
function renderMonths() {
  const rows = lastRes.base.rows;
  $('#months').innerHTML = `<thead><tr>${MCOLS.map((c) => `<th>${c[1]}</th>`).join('')}</tr></thead><tbody>` + rows.map((r, i) => `<tr class="${(i + 1) % 12 === 0 ? 'alt' : ''}">${MCOLS.map((c) => `<td class="${((c[0] === 'cash' || c[0] === 'opProfit') && r[c[0]] < 0) || (c[0] === 'hours' && p.hoursAvailable > 0 && r.hours > p.hoursAvailable) ? 'neg' : ''}">${esc(c[2](r[c[0]]))}</td>`).join('')}</tr>`).join('') + `</tbody>`;
}
async function copy(text, okMsg) {
  try { await navigator.clipboard.writeText(text); toast(okMsg); $('#jsonMsg').textContent = ''; }
  catch (e) { $('#paste').value = text; $('#jsonMsg').textContent = 'Copying was blocked, so the text is in the box below. Select it and copy.'; toast('Copy blocked. The text is in the box below.'); }
}
// share link: the numbers travel in the part after #, which browsers never send to the server
const b64e = (s) => btoa(unescape(encodeURIComponent(s))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const b64d = (s) => decodeURIComponent(escape(atob(s.replace(/-/g, '+').replace(/_/g, '/'))));
function packRun() { const ed = Object.keys(src).filter((k) => src[k] === 'edited'); return JSON.stringify({ v: 1, p, ed, scen, k: key }); }
// In the phone app the page is served from the device, so share links point at the public site.
const SHARE_BASE = /^(https?:\/\/localhost|capacitor:)/.test(location.origin) ? 'https://simulator.bnbglobal.net/' : location.origin + location.pathname;
function shareLink() { return SHARE_BASE + '#run=' + b64e(packRun()); }
function applyRun(d) {
  const inp = d.p || d.inputs || d; if (!inp || typeof inp !== 'object' || !('price' in inp)) throw new Error('bad');
  const tmpl = PROVA_PRESETS.blank; p = {};
  for (const k in tmpl) { if (k === 'blurb') continue; p[k] = k in inp ? (['name', 'startLabel', 'currency'].includes(k) ? String(inp[k]).slice(0, 60) : (+inp[k] || 0)) : tmpl[k]; }
  src = {}; const ed = Array.isArray(d.ed) ? d.ed : (d.sources && typeof d.sources === 'object' ? Object.keys(d.sources).filter((k) => d.sources[k] === 'edited') : []);
  for (const k of ed) if (k in typeOf) src[k] = 'edited';
  scen = JSON.parse(JSON.stringify(PROVA.DEFAULT_SCEN)); const sc = d.scen || d.scenarios; if (sc && typeof sc === 'object') for (const k in scen) if (sc[k]) { scen[k].worst = clampNum(+sc[k].worst || 1, 0, 10); scen[k].best = clampNum(+sc[k].best || 1, 0, 10); }
  key = typeof d.k === 'string' && PROVA_PRESETS[d.k] && PROVA_PRESETS[d.k].name === p.name ? d.k : 'custom';
  sanitize(); fillForm(); render();
}
$('#share').addEventListener('click', () => copy(shareLink(), 'Share link copied. Anyone with it sees these numbers.'));
$('#copyLink').addEventListener('click', () => copy(shareLink(), 'Share link copied. Anyone with it sees these numbers.'));
$('#copyCsv').addEventListener('click', () => copy([MCOLS.map((c) => c[1]).join('\t')].concat(lastRes.base.rows.map((r) => MCOLS.map((c) => c[0] === 'm' ? monthName(r.m - 1, true) : Math.round(r[c[0]] * 100) / 100).join('\t'))).join('\n'), 'Table copied. Paste it into a spreadsheet.'));
$('#copyJson').addEventListener('click', () => copy(JSON.stringify({ prova: 2, inputs: p, sources: src, scenarios: scen }, null, 1), 'Inputs copied.'));
$('#copyMemo').addEventListener('click', () => {
  const s = lastRes.base.summary, w = lastRes.worst.summary, b = lastRes.best.summary, mc = lastRes.mc, top = PROVA.sensitivity(p)[0];
  const ex = KEY_INPUTS.filter((k) => !(k === 'churn' && !p.subscription) && src[k] !== 'edited' && p[k]);
  copy([`Prova summary: ${p.name}`, `Run ${PROVA.runId(p, scen)}, ${new Date().toISOString().slice(0, 10)}, ${p.months} months from ${monthName(0)}`, '',
    `Base case: ${money(s.rec3)} cash in over the first 90 days and ${money(s.rec12)} over 12 months; ${money(s.mrr12)} revenue in month 12; first profitable month ${s.breakEvenMonth ? monthName(s.breakEvenMonth - 1) : 'none'}; lowest cash ${money(s.minCash)}.`,
    `Worst case: ${money(w.rec12)} cash in over 12 months, extra cash needed ${money(w.fundingNeeded)}. Best case: ${money(b.rec12)} cash in over 12 months.`,
    p.targetMrr > 0 ? `${pct(mc.pTarget)} of 1,000 simulated runs reach ${money(p.targetMrr)} revenue in month ${p.targetMonth}. That's a share of scenarios, not real-world odds.` : '',
    top ? `Biggest driver: ${top.label.toLowerCase()} (about ${money(top.swing / 2)} on cash at month ${p.months} for a 20% move).` : '',
    s.hoursOverMonth ? `Time runs out in ${monthName(s.hoursOverMonth - 1)} (${Math.round(s.peakHours)} h needed at peak, ${p.hoursAvailable} available).` : '',
    ex.length ? `${ex.length} key numbers are still examples, so treat this as a sketch.` : 'Key numbers are the owner\'s own estimates; not yet checked against real sales.',
    '', `Open it: ${shareLink()}`].filter((x) => x !== null && x !== undefined && x !== false).join('\n').replace(/\n{3,}/g, '\n\n'), 'Summary copied.');
});
$('#loadJson').addEventListener('click', () => {
  try { applyRun(JSON.parse($('#paste').value)); $('#jsonMsg').textContent = 'Loaded.'; toast('Inputs loaded.'); }
  catch (e) { $('#jsonMsg').textContent = 'That doesn\'t look like saved inputs. Paste the text from Copy inputs.'; }
});
let t = null;
function onEdit(e) { const id = e && e.target ? e.target.id : ''; clearTimeout(t); t = setTimeout(() => { readForm(id); paintBadges(); render(); }, 150); }
buildForm();
$('#inputs').addEventListener('input', onEdit);
$('#inputs').addEventListener('change', onEdit);
$('#inputs').addEventListener('submit', (e) => e.preventDefault());
$('#tMrr').addEventListener('input', () => { readForm(); render(); });
$('#tMonth').addEventListener('input', () => { readForm(); render(); });
$('#pills').addEventListener('click', (e) => { const b = e.target.closest('button[data-k]'); if (b) { load(b.dataset.k); if (location.hash) history.replaceState(null, '', location.pathname); } });
$('#inputs').addEventListener('click', (e) => { if (e.target.id === 'resetBtn') load(PROVA_PRESETS[key] ? key : PRESET_KEYS[0]); });

function boot() {
  const m = /^#run=([A-Za-z0-9_-]{4,20000})$/.exec(location.hash || '');
  if (m) { try { applyRun(JSON.parse(b64d(m[1]))); toast('Loaded the shared run.'); return; } catch (e) { toast('That share link looks broken, so here is an example instead.'); } }
  let saved = null; try { saved = JSON.parse(localStorage.getItem(LS_RUN) || 'null'); } catch (e) {}
  if (saved && saved.p && saved.p.price !== undefined) { try { applyRun({ p: saved.p, ed: Object.keys(saved.src || {}).filter((k) => saved.src[k] === 'edited'), scen: saved.scen, k: saved.key }); return; } catch (e) {} }
  load(PRESET_KEYS[0]);
}
window.addEventListener('hashchange', () => { if (/^#run=/.test(location.hash)) boot(); });
boot();
})();

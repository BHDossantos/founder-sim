// Prova business simulator engine v2 (30 Nov 2026). Plain JS, no dependencies.
// Mirrored row for row in the Google Sheet (build_sheet.py).
// v2: earned revenue and cash receipts kept apart (prepaid launch offer, 0-3 month payment lag,
// opening receivables), one-time or subscription billing, follow-on offer, founder hours.
const PROVA = (() => {
  const DEFAULT_SCEN = {
    conv:  { worst: 0.6, best: 1.3 },
    leads: { worst: 0.6, best: 1.3 },
    cpl:   { worst: 1.4, best: 0.8 },
    churn: { worst: 1.5, best: 0.7 },
    price: { worst: 0.9, best: 1.0 },
    fixed: { worst: 1.2, best: 1.0 },
  };
  const ONE = { conv: 1, leads: 1, cpl: 1, churn: 1, price: 1, fixed: 1 };

  function run(p, k = ONE) {
    const H = Math.max(1, Math.round(p.months || 24));
    const sub = p.subscription !== 0 && p.subscription !== false;
    const L = Math.max(0, Math.round(p.launchMonths || 0));
    const upfront = sub && L > 0 && !!p.launchUpfront;
    const lag = Math.max(0, Math.min(3, Math.round(p.payLag || 0)));
    const d = Math.max(0, Math.round(p.followDelay || 0));
    const r = (p.loanRate || 0) / 12, term = Math.max(1, Math.round(p.loanTerm || 1));
    const loanPay = p.loanAmount > 0 ? (r === 0 ? p.loanAmount / term : p.loanAmount * r / (1 - (1 + r) ** -term)) : 0;
    const rows = [], billedHist = [], newHist = [], launchPer = [];
    let active = p.startCustomers || 0, cash = p.startCash || 0, cumBilled = 0, cumRec = 0, cumEarned = 0, sumNewLaunch = 0;
    for (let m = 1; m <= H; m++) {
      const inLaunch = m <= L;
      const list = (p.price || 0) * k.price;
      const launch = (p.launchPrice || 0) * k.price;
      const spend = (p.paidSpend || 0) * (1 + (p.spendGrowth || 0)) ** (m - 1);
      const cpl = (p.costPerLead || 0) * k.cpl;
      const paidLeads = cpl > 0 ? spend / cpl : 0;
      const gm = p.growthMonths > 0 ? Math.min(m, p.growthMonths) : m;
      const unpaidLeads = (p.unpaidLeads || 0) * (1 + (p.leadGrowth || 0)) ** (gm - 1) * k.leads;
      const ramp = p.rampMonths > 0 ? Math.min(1, m / p.rampMonths) : 1;
      const conv = Math.min(1, (p.conversion || 0) * k.conv * ramp);
      const churnRate = sub ? Math.min(1, (p.churn || 0) * k.churn) : 1;
      const churned = active * (upfront && inLaunch ? 0 : churnRate);
      let newCust = (paidLeads + unpaidLeads) * conv;
      if (p.capacity > 0) newCust = Math.max(0, Math.min(newCust, p.capacity - (active - churned)));
      active = active - churned + newCust;
      newHist.push(newCust);
      // earned revenue
      let launchEarned = 0, recurring = 0, launchBilled = 0;
      if (upfront && inLaunch) {
        launchPer.push(newCust * launch / (L - m + 1));
        launchEarned = launchPer.reduce((s, x) => s + x, 0);
        sumNewLaunch += newCust;
        recurring = (active - sumNewLaunch) * list;
        launchBilled = newCust * launch;
      } else if (sub) recurring = active * (inLaunch ? launch : list);
      else recurring = newCust * (inLaunch ? launch : list);
      const usage = active * (p.usageUnits || 0) * (p.usagePrice || 0) * k.price;
      const fBuyers = m - d >= 1 ? newHist[m - d - 1] * (p.followShare || 0) : 0;
      const followOn = fBuyers * (p.followPrice || 0) * k.price;
      const earned = launchEarned + recurring + usage + followOn;
      const billed = launchBilled + recurring + usage + followOn;
      billedHist.push(billed);
      const receipts = (m - lag >= 1 ? billedHist[m - lag - 1] : 0) + (m === 1 ? (p.openReceivables || 0) : 0);
      // costs, paid in the month they occur
      const fees = billed * (p.feePct || 0);
      const cogs = earned * (p.cogsPct || 0);
      const varCost = (sub ? active : newCust) * (p.varCost || 0) + fBuyers * (p.followCost || 0);
      const fixed = (p.fixedCost || 0) * (1 + (p.fixedGrowth || 0)) ** (m - 1) * k.fixed;
      const setup = m === 1 ? (p.setupCost || 0) : 0;
      const costs = fees + cogs + varCost + spend + fixed + setup;
      const opProfit = earned - costs;
      const equityIn = m === (p.equityMonth || 1) ? (p.equityAmount || 0) : 0;
      const loanIn = m === (p.loanMonth || 1) ? (p.loanAmount || 0) : 0;
      const lm = p.loanMonth || 1;
      const loanOut = p.loanAmount > 0 && m > lm && m <= lm + term ? loanPay : 0;
      const cashFlow = receipts - costs + equityIn + loanIn - loanOut;
      cash += cashFlow;
      cumBilled += billed; cumRec += receipts; cumEarned += earned;
      const hours = newCust * (p.hoursPerSale || 0) + (sub ? active : 0) * (p.hoursPerCustomer || 0) + fBuyers * (p.hoursPerFollow || 0);
      rows.push({ m, leads: paidLeads + unpaidLeads, newCust, churned, active, followBuyers: fBuyers, earned, billed, receipts,
        revenue: earned, fees, cogs, varCost, marketing: spend, fixed, setup, costs, opProfit, equityIn, loanIn, loanOut, cashFlow, cash,
        owed: cumBilled + (p.openReceivables || 0) - cumRec, prepaid: Math.max(0, cumBilled - cumEarned), hours });
    }
    return { rows, summary: summarize(p, rows, sub) };
  }

  function summarize(p, rows, sub) {
    const at = (m) => rows[Math.min(rows.length, m) - 1];
    const be = rows.find((x) => x.opProfit > 0);
    let min = rows[0];
    for (const x of rows) if (x.cash < min.cash) min = x;
    const out = rows.find((x) => x.cash < 0);
    const over = p.hoursAvailable > 0 ? rows.find((x) => x.hours > p.hoursAvailable) : null;
    const totNew = rows.reduce((s, x) => s + x.newCust, 0);
    const totMkt = rows.reduce((s, x) => s + x.marketing, 0);
    const unit = (p.price || 0) + (p.usageUnits || 0) * (p.usagePrice || 0);
    const margin = unit * (1 - (p.feePct || 0) - (p.cogsPct || 0)) - (p.varCost || 0);
    const follow = (p.followShare || 0) * ((p.followPrice || 0) * (1 - (p.feePct || 0) - (p.cogsPct || 0)) - (p.followCost || 0));
    const ltv = sub ? (p.churn > 0 ? margin / p.churn : margin * rows.length) + follow : margin + follow;
    const cac = totNew > 0 ? totMkt / totNew : 0;
    const last = rows[rows.length - 1];
    const sum = (a, b, f) => rows.slice(a, b).reduce((s, x) => s + x[f], 0);
    return {
      margin, ltv, cac, ltvCac: cac > 0 ? ltv / cac : null,
      breakEvenMonth: be ? be.m : null,
      minCash: min.cash, minCashMonth: min.m,
      runOutMonth: out ? out.m : null,
      fundingNeeded: Math.max(0, -min.cash),
      hoursOverMonth: over ? over.m : null, peakHours: Math.max(...rows.map((x) => x.hours)),
      cash3: at(3).cash, cash12: at(12).cash, cashEnd: last.cash,
      rec3: sum(0, 3, 'receipts'), rec12: sum(0, 12, 'receipts'),
      mrr12: at(12).revenue, mrrEnd: last.revenue,
      cust12: at(12).active, custEnd: last.active, sales12: sum(0, 12, 'newCust'),
      rev12: sum(0, 12, 'revenue'), profit12: sum(0, 12, 'opProfit'),
      postMoney: p.equityAmount > 0 && p.equityPct > 0 ? p.equityAmount / p.equityPct : null,
      founderPct: 1 - (p.equityAmount > 0 ? (p.equityPct || 0) : 0),
      subscription: sub,
    };
  }

  function scenario(p, scen = DEFAULT_SCEN, which = 'base') {
    if (which === 'base') return run(p, ONE);
    const k = {};
    for (const key of Object.keys(ONE)) k[key] = scen[key][which];
    return run(p, k);
  }

  function rng(seed) {
    let s = seed >>> 0 || 1;
    return () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  }
  function tri(u, a, b, c) {
    const lo = Math.min(a, b), hi = Math.max(a, b);
    if (hi === lo) return lo;
    return u < (c - lo) / (hi - lo) ? lo + Math.sqrt(u * (hi - lo) * (c - lo)) : hi - Math.sqrt((1 - u) * (hi - lo) * (hi - c));
  }
  function monteCarlo(p, scen = DEFAULT_SCEN, n = 1000, seed = 42) {
    const rand = rng(seed), H = Math.round(p.months || 24);
    const cashPaths = Array.from({ length: H }, () => []);
    let ranOut = 0, be12 = 0, hit = 0; const end = [], m12 = [], mins = [];
    for (let i = 0; i < n; i++) {
      const k = {};
      for (const key of Object.keys(ONE)) k[key] = tri(rand(), scen[key].worst, scen[key].best, 1);
      const { rows, summary } = run(p, k);
      rows.forEach((x, j) => cashPaths[j].push(x.cash));
      if (summary.runOutMonth) ranOut++;
      if (summary.breakEvenMonth && summary.breakEvenMonth <= 12) be12++;
      if (p.targetMrr > 0 && rows[Math.min(rows.length, p.targetMonth || 12) - 1].revenue >= p.targetMrr) hit++;
      end.push(summary.cashEnd); m12.push(summary.mrr12); mins.push(summary.minCash);
    }
    const q = (arr, pct) => { const s = [...arr].sort((a, b) => a - b); return s[Math.min(s.length - 1, Math.floor(pct * s.length))]; };
    return {
      n, pRunOut: ranOut / n, pBreakEven12: be12 / n, pTarget: hit / n,
      band: cashPaths.map((a) => ({ p10: q(a, 0.1), p50: q(a, 0.5), p90: q(a, 0.9) })),
      cashEnd: { p10: q(end, 0.1), p50: q(end, 0.5), p90: q(end, 0.9) },
      mrr12: { p10: q(m12, 0.1), p50: q(m12, 0.5), p90: q(m12, 0.9) },
      minCash: { p10: q(mins, 0.1), p50: q(mins, 0.5), p90: q(mins, 0.9) },
    };
  }

  const SENS = [
    ['price', 'Price'], ['conversion', 'Lead to customer rate'], ['unpaidLeads', 'Unpaid leads a month'],
    ['churn', 'Monthly churn'], ['fixedCost', 'Fixed costs'], ['paidSpend', 'Paid marketing'],
    ['costPerLead', 'Cost per paid lead'], ['usageUnits', 'Usage per customer'], ['varCost', 'Cost per customer'],
    ['followShare', 'Share buying the follow-on'], ['followPrice', 'Follow-on price'],
  ];
  function sensitivity(p, metric = 'cashEnd') {
    const base = run(p).summary[metric];
    return SENS.filter(([key]) => (p[key] || 0) !== 0 && !(key === 'churn' && p.subscription === 0)).map(([key, label]) => {
      const lo = run({ ...p, [key]: p[key] * 0.8 }).summary[metric];
      const hi = run({ ...p, [key]: p[key] * 1.2 }).summary[metric];
      return { key, label, lo: lo - base, hi: hi - base, swing: Math.abs(hi - lo) };
    }).sort((a, b) => b.swing - a.swing);
  }

  function leadsForTarget(p, target, month) {
    const reach = (x) => run({ ...p, unpaidLeads: x, months: Math.max(month, 1) }).rows[month - 1].revenue;
    if (reach(p.unpaidLeads || 0) >= target) return { leads: p.unpaidLeads || 0, already: true };
    let lo = p.unpaidLeads || 0, hi = Math.max(10, lo * 2);
    for (let i = 0; i < 30 && reach(hi) < target; i++) hi *= 2;
    if (reach(hi) < target) return { leads: null };
    for (let i = 0; i < 50; i++) { const mid = (lo + hi) / 2; if (reach(mid) >= target) hi = mid; else lo = mid; }
    return { leads: hi, already: false };
  }

  function decisions(p) {
    const cur = p.currency || '€';
    const eq = p.equityAmount > 0 ? p.equityAmount : 25000, eqPct = p.equityAmount > 0 ? p.equityPct : 0.15;
    const paidAlt = p.paidSpend > 0 ? p.paidSpend * 2 : 500;
    const sub = p.subscription !== 0;
    const ds = [
      { id: 'price', q: 'Where do you set the price?', note: 'Rule of thumb: each 20% price move changes the lead to customer rate 25% the other way.',
        opts: [
          { label: 'Cut 20% to win more customers', tags: { risk: 0, horizon: 0, style: 'growth' }, p: { ...p, price: p.price * 0.8, launchPrice: p.launchPrice * 0.8, conversion: p.conversion * 1.25 } },
          { label: 'Keep the current price', tags: { risk: 0, horizon: 0, style: 'hold' }, p },
          { label: 'Raise 20% and accept fewer', tags: { risk: 1, horizon: 1, style: 'cash' }, p: { ...p, price: p.price * 1.2, launchPrice: p.launchPrice * 1.2, conversion: p.conversion * 0.8 } },
        ] },
      { id: 'spend', q: 'How hard do you push paid marketing?', note: p.paidSpend > 0 ? 'Doubles paid spend at the same cost per lead.' : `Adds ${cur}500 a month of paid ads at your cost per lead.`,
        opts: [
          { label: 'No paid marketing', tags: { risk: 0, horizon: 0, style: 'cash' }, p: { ...p, paidSpend: 0 } },
          { label: 'Keep the current plan', tags: { risk: 0, horizon: 0, style: 'hold' }, p },
          { label: `Spend ${cur}${Math.round(paidAlt).toLocaleString('en')} a month`, tags: { risk: 1, horizon: 1, style: 'growth' }, p: { ...p, paidSpend: paidAlt, costPerLead: p.costPerLead || 20 } },
        ] },
    ];
    if (sub) ds.push({ id: 'retain', q: 'What do you do about churn?', note: `Onboarding: +${cur}300 a month fixed, churn down 30%. Annual plans: price down 15%, churn down 50%.`,
      opts: [
        { label: 'Nothing for now', tags: { risk: 0, horizon: 0, style: 'hold' }, p },
        { label: 'Invest in onboarding', tags: { risk: 0, horizon: 1, style: 'growth' }, p: { ...p, fixedCost: p.fixedCost + 300, churn: p.churn * 0.7 } },
        { label: 'Push annual plans at a discount', tags: { risk: 0, horizon: 1, style: 'cash' }, p: { ...p, price: p.price * 0.85, churn: p.churn * 0.5 } },
      ] });
    else ds.push({ id: 'follow', q: 'Do you push a follow-on offer?', note: p.followShare > 0 ? 'Doubles the share of buyers who take the follow-on.' : 'Offers a follow-on at twice the price a month later; assumes 20% of buyers take it.',
      opts: [
        { label: 'Single offer only', tags: { risk: 0, horizon: 0, style: 'cash' }, p: { ...p, followShare: 0 } },
        { label: 'Keep the current plan', tags: { risk: 0, horizon: 0, style: 'hold' }, p },
        { label: 'Push the follow-on', tags: { risk: 0, horizon: 1, style: 'growth' }, p: p.followShare > 0 ? { ...p, followShare: Math.min(1, p.followShare * 2) } : { ...p, followShare: 0.2, followPrice: p.price * 2, followDelay: 1 } },
      ] });
    ds.push(
      { id: 'fund', q: 'How do you fund the first months?', note: `Investor: ${cur}${Math.round(eq).toLocaleString('en')} for ${Math.round(eqPct * 100)}% in month 1. Loan: ${cur}25,000 at 8% over 24 months.`,
        opts: [
          { label: 'Bootstrap from revenue', tags: { risk: 0, horizon: 0, style: 'cash' }, p: { ...p, equityAmount: 0, loanAmount: 0 } },
          { label: 'Take investor money', tags: { risk: 1, horizon: 1, style: 'growth' }, p: { ...p, equityAmount: eq, equityPct: eqPct, equityMonth: 1 } },
          { label: 'Take a loan', tags: { risk: 1, horizon: 0, style: 'cash' }, p: { ...p, loanAmount: 25000, loanRate: 0.08, loanTerm: 24, loanMonth: 1 } },
        ] },
      { id: 'hire', q: 'Do you add a part-time seller?', note: `Seller: +${cur}1,500 a month fixed, unpaid leads up 60%.`,
        opts: [
          { label: 'Stay lean', tags: { risk: 0, horizon: 0, style: 'cash' }, p },
          { label: 'Hire from month 1', tags: { risk: 1, horizon: 1, style: 'growth' }, p: { ...p, fixedCost: p.fixedCost + 1500, unpaidLeads: p.unpaidLeads * 1.6 } },
        ] });
    return ds.map((d) => ({ ...d, opts: d.opts.map((o) => ({ ...o, result: run(o.p).summary })) }));
  }

  function runId(p, scen) {
    const s = JSON.stringify([p, scen]); let h = 2166136261;
    for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
    return (h >>> 0).toString(36).toUpperCase().padStart(7, '0');
  }

  return { run, scenario, monteCarlo, sensitivity, leadsForTarget, decisions, runId, DEFAULT_SCEN };
})();
if (typeof module !== 'undefined') module.exports = PROVA;

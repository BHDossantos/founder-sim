// Public example businesses for the Prova simulator. Round, made-up numbers for illustration only.
// They are not any real company's figures. Users replace them with their own.
const PROVA_PRESETS = {
  saas: { name: 'Restaurant booking app', blurb: 'A monthly subscription for restaurants, with a prepaid launch offer for the first three months.',
    subscription: 1, price: 59, launchPrice: 99, launchMonths: 3, launchUpfront: 1,
    unpaidLeads: 40, leadGrowth: 0.1, growthMonths: 12, conversion: 0.08, rampMonths: 3, churn: 0.03,
    feePct: 0.03, varCost: 15, fixedCost: 800, setupCost: 1500, startCash: 3000,
    hoursPerSale: 3, hoursPerCustomer: 0.5, hoursAvailable: 80, targetMrr: 3500, targetMonth: 12 },
  consulting: { name: 'Consulting practice', blurb: 'A paid first audit, then a bigger project for most clients a month later. Clients pay 30 days after the invoice.',
    subscription: 0, price: 1200, followShare: 0.6, followPrice: 4000, followDelay: 1, followCost: 1500,
    unpaidLeads: 10, leadGrowth: 0.03, growthMonths: 12, conversion: 0.25, rampMonths: 2,
    feePct: 0.02, varCost: 200, fixedCost: 900, setupCost: 500, startCash: 2000, payLag: 1,
    hoursPerSale: 8, hoursPerFollow: 30, hoursAvailable: 140, targetMrr: 13000, targetMonth: 12 },
  course: { name: 'Online course', blurb: 'A one-time course sold to website visitors. Lots of traffic, small conversion, almost no cost per sale.',
    subscription: 0, price: 79,
    unpaidLeads: 300, leadGrowth: 0.08, growthMonths: 12, conversion: 0.03, rampMonths: 2,
    feePct: 0.04, varCost: 5, fixedCost: 200, setupCost: 1500, startCash: 1000,
    hoursPerSale: 0.2, hoursAvailable: 40, targetMrr: 1800, targetMonth: 12 },
  events: { name: 'Live events', blurb: 'Tickets to a regular night out. Each guest costs something at the venue.',
    subscription: 0, price: 25,
    unpaidLeads: 150, leadGrowth: 0.05, growthMonths: 12, conversion: 0.2, rampMonths: 2,
    feePct: 0.03, varCost: 9, fixedCost: 300, setupCost: 800, startCash: 1500,
    hoursPerSale: 0.25, hoursAvailable: 40, targetMrr: 1400, targetMonth: 12 },
  agency: { name: 'Insurance agency', blurb: 'A commission per policy sold. Carriers pay the commission two months later, so cash lags sales.',
    subscription: 0, price: 180,
    unpaidLeads: 60, leadGrowth: 0.05, growthMonths: 12, conversion: 0.12, rampMonths: 2,
    varCost: 40, fixedCost: 600, setupCost: 500, startCash: 3000, payLag: 2,
    hoursPerSale: 2.5, hoursAvailable: 100, targetMrr: 2400, targetMonth: 12 },
  blank: { name: 'Your business', blurb: 'A starting point. Replace every number with your own.',
    subscription: 1, price: 50, unpaidLeads: 50, leadGrowth: 0.03, growthMonths: 12, conversion: 0.05, rampMonths: 3, churn: 0.05,
    paidSpend: 500, costPerLead: 10, feePct: 0.03, cogsPct: 0.1, varCost: 2, fixedCost: 1500, setupCost: 2000,
    startCash: 5000, hoursPerSale: 1, hoursPerCustomer: 0.2, hoursAvailable: 80, targetMrr: 3000, targetMonth: 12 },
};
(() => {
  const D = { currency: '€', months: 24, startLabel: '', subscription: 1, price: 0, launchPrice: 0, launchMonths: 0, launchUpfront: 0,
    usageUnits: 0, usagePrice: 0, followShare: 0, followPrice: 0, followDelay: 1, followCost: 0,
    unpaidLeads: 0, leadGrowth: 0, growthMonths: 12, conversion: 0, rampMonths: 0, churn: 0, capacity: 0, startCustomers: 0,
    paidSpend: 0, spendGrowth: 0, costPerLead: 0, feePct: 0, cogsPct: 0, varCost: 0, fixedCost: 0, fixedGrowth: 0, setupCost: 0,
    startCash: 0, payLag: 0, openReceivables: 0, equityAmount: 0, equityPct: 0, equityMonth: 1, loanAmount: 0, loanRate: 0.08, loanTerm: 24, loanMonth: 1,
    hoursPerSale: 0, hoursPerCustomer: 0, hoursPerFollow: 0, hoursAvailable: 0, targetMrr: 0, targetMonth: 12 };
  for (const k of Object.keys(PROVA_PRESETS)) PROVA_PRESETS[k] = { ...D, ...PROVA_PRESETS[k] };
})();
if (typeof module !== 'undefined') module.exports = PROVA_PRESETS;

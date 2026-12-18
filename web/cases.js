// Prova case room v1 (14 Dec 2026). Our own cases and code; needs engine.js (PROVA) loaded first.
// Each case: a short business story, four calls, a lens before each call, a reveal after it
// (Prova's money model plus what the model can't see), a named pattern at the end, a profile
// across cases, and replay with the path compared against the best and the do-nothing path.
// Option effects are plain ops on the engine inputs: ['mul'|'add'|'set', key, value].
// Judged result = "cash you made": cash at the last month minus investor money and loan still
// owed, and only if cash never falls below the case's overdraft limit. Every case is fictional.
const PROVA_CASES = (() => {
  const P = typeof PROVA !== 'undefined' ? PROVA : require('./engine.js');

  const DIMS = [
    ['cash', 'Cash discipline', 'Protects cash and runway', 'Spends ahead of revenue'],
    ['bold', 'Boldness', 'Takes big swings', 'Keeps bets small'],
    ['patience', 'Patience', 'Plays the long game', 'Takes the quick win'],
    ['proof', 'Proof first', 'Tests before scaling', 'Scales on instinct'],
    ['focus', 'Focus', 'Does fewer things well', 'Spreads across options'],
    ['price', 'Pricing nerve', 'Holds or raises price', 'Discounts to win'],
  ];
  const PATTERNS = {
    'cash+': ['The cash keeper', 'You guard runway first and make growth earn its place.'],
    'cash-': ['The spender', 'You put money to work early and trust revenue to catch up.'],
    'bold+': ['The big swing', 'You go for the move that changes the shape of the business.'],
    'bold-': ['The careful builder', 'You stack small, safe wins and avoid bets you can\'t undo.'],
    'patience+': ['The long game', 'You accept slower months now for a stronger position later.'],
    'patience-': ['The quick win', 'You take the result you can bank this quarter.'],
    'proof+': ['The tester', 'You want evidence before you commit money or people.'],
    'proof-': ['The instinct player', 'You move on conviction before the numbers are in.'],
    'focus+': ['The narrow focus', 'You cut options and double down on what already works.'],
    'focus-': ['The spreader', 'You keep several doors open at once.'],
    'price+': ['The price holder', 'You protect your price and let the right customers come.'],
    'price-': ['The discounter', 'You trade price for volume and speed.'],
  };
  const THEMES = ['Pricing and capacity', 'Keeping customers', 'Cash timing', 'Launch and marketing', 'Unit economics and funding'];

  const CASES = [
    {
      id: 'bakery', theme: 'Pricing and capacity', title: 'The bakery that sells out by noon', minutes: 6,
      role: 'You own a busy neighbourhood bakery.',
      setup: 'The shelves are empty by noon most days and the queue goes round the corner on Saturdays. Each sale averages €6. You bake about 3,600 sales\' worth a month, but around 4,500 customers would buy if you had the bread. Rent and staff cost €9,000 a month, ingredients about 35% of sales. You have €15,000 in the bank and a €10,000 overdraft.',
      months: 24, limit: 10000,
      base: { name: 'Corner bakery', currency: '€', months: 24, subscription: 0, price: 6, unpaidLeads: 5000, conversion: 0.9, capacity: 3600, cogsPct: 0.35, feePct: 0.015, fixedCost: 9000, startCash: 15000 },
      lesson: 'When you are sold out, a price rise is the quick win, but capacity is the bigger prize when the demand is there and you can carry the cost. Once you add capacity, the best later moves change, so the order of moves matters as much as the moves.',
      reflect: 'Which call would you make differently if the overdraft were half the size?',
      calls: [
        { q: 'You sell out every day. What do you fix first?',
          lens: 'Sold out means demand is bigger than supply. Raising price earns more on every loaf you already make. Adding capacity earns only if the extra loaves sell.',
          unseen: 'A price rise can cost goodwill with regulars; a second oven needs space and a permit; longer hours tire the team.',
          hold: null,
          opts: [
            { label: 'Raise prices 15%', ops: [['mul', 'price', 1.15], ['mul', 'conversion', 0.9]], tags: { price: 1, cash: 1, bold: 0 } },
            { label: 'Buy a second oven (€18,000)', ops: [['mul', 'capacity', 1.5], ['add', 'setupCost', 18000], ['add', 'fixedCost', 600]], tags: { bold: 1, cash: -1, patience: 1 } },
            { label: 'Open three hours longer', ops: [['mul', 'capacity', 1.2], ['add', 'fixedCost', 2200]], tags: { bold: 0, proof: 1, cash: 0 } },
          ] },
        { q: 'A café chain wants 800 loaves a week at a wholesale price, paying 30 days after delivery.',
          lens: 'Wholesale brings volume at a lower price and later cash. It helps only if you have spare capacity; otherwise it pushes out full-price retail sales.',
          unseen: 'One big customer gives them leverage over you later, and losing them would leave a hole.',
          hold: 1,
          opts: [
            { label: 'Say yes to the chain', ops: [['add', 'unpaidLeads', 1200], ['mul', 'price', 0.95], ['set', 'payLag', 1]], tags: { bold: 1, focus: -1, price: -1 } },
            { label: 'Say no and stay retail', ops: [], tags: { focus: 1, price: 1, bold: -1 } },
            { label: 'Start weekend pre-order boxes instead', ops: [['set', 'followShare', 0.06], ['set', 'followPrice', 30], ['set', 'followDelay', 1], ['set', 'followCost', 12]], tags: { proof: 1, focus: 0, patience: 1 } },
          ] },
        { q: 'A local agency pitches you €800 a month of social ads.',
          lens: 'Marketing fills spare capacity. If you already sell out, paid demand mostly turns into a longer queue.',
          unseen: 'Ads can build a brand that outlasts the spend; a loyalty card gives you a customer list you own.',
          hold: 0,
          opts: [
            { label: 'No ads', ops: [], tags: { cash: 1, bold: -1 } },
            { label: 'Run the ads', ops: [['set', 'paidSpend', 800], ['set', 'costPerLead', 1.6]], tags: { cash: -1, bold: 1, proof: -1 } },
            { label: 'A loyalty card instead (€150 a month)', ops: [['mul', 'conversion', 1.05], ['add', 'fixedCost', 150]], tags: { patience: 1, proof: 1 } },
          ] },
        { q: 'Your head baker asks for a €700 a month raise or she\'ll leave.',
          lens: 'Losing a key person costs output and recruiting money. A raise is a fixed cost forever. A profit share costs less when times are lean.',
          unseen: 'How the rest of the team reads your answer, and whether she trains the next baker.',
          hold: null,
          opts: [
            { label: 'Pay the raise', ops: [['add', 'fixedCost', 700]], tags: { patience: 1, cash: -1 } },
            { label: 'Say no and hire a replacement', ops: [['mul', 'capacity', 0.88], ['add', 'setupCost', 2500]], tags: { cash: 1, patience: -1, bold: 0 } },
            { label: 'Offer a smaller raise plus a profit share', ops: [['add', 'fixedCost', 300], ['add', 'cogsPct', 0.02]], tags: { patience: 1, proof: 0, cash: 0 } },
          ] },
      ],
    },
    {
      id: 'gymsoft', theme: 'Keeping customers', title: 'Gym software with a leaky bucket', minutes: 6,
      role: 'You run a small software company that sells class-booking software to gyms.',
      setup: 'Gyms pay €99 a month. About 70 gyms a month try you and 12% sign up, but 9% of customers cancel every month, so growth stalls. The team costs €6,000 a month and each customer costs €8 a month to serve. You have €40,000 and no overdraft.',
      months: 24, limit: 0,
      base: { name: 'Gym booking software', currency: '€', months: 24, subscription: 1, price: 99, unpaidLeads: 70, leadGrowth: 0.02, growthMonths: 24, conversion: 0.12, churn: 0.09, varCost: 8, feePct: 0.03, fixedCost: 6000, startCash: 40000, startCustomers: 40 },
      lesson: 'With high churn, every new customer only fills the hole. Fixing retention first makes every later growth move worth more.',
      reflect: 'What would you need to see before you believed your churn number?',
      calls: [
        { q: 'Nine in every hundred customers leave each month. Where does the next euro go?',
          lens: 'At 9% churn the average gym stays about 11 months. Halve churn and each customer is worth twice as much, which lifts every later sales move.',
          unseen: 'Exit calls with lost gyms tell you why they leave; none of these options is worth much without that.',
          hold: null,
          opts: [
            { label: 'Hire a customer success lead', ops: [['add', 'fixedCost', 2500], ['mul', 'churn', 0.5]], tags: { patience: 1, focus: 1, cash: -1 } },
            { label: 'Push sales harder with paid ads', ops: [['set', 'paidSpend', 3000], ['set', 'costPerLead', 70]], tags: { bold: 1, cash: -1, proof: -1 } },
            { label: 'Annual plans with two months free', ops: [['mul', 'price', 0.85], ['mul', 'churn', 0.4]], tags: { price: -1, patience: 1, cash: 1 } },
          ] },
        { q: 'A competitor charges €79. Do you move your price?',
          lens: 'A lower price wins more trials but every customer pays less forever. A higher price filters for gyms that value the product and tend to stay.',
          unseen: 'Price signals quality; gyms comparing on price alone are often the first to leave.',
          hold: 1,
          opts: [
            { label: 'Match them at €79', ops: [['mul', 'price', 0.8], ['mul', 'conversion', 1.2]], tags: { price: -1, bold: 0 } },
            { label: 'Keep €99', ops: [], tags: { price: 1, focus: 1 } },
            { label: 'Raise to €129 with more features', ops: [['mul', 'price', 1.3], ['mul', 'conversion', 0.8], ['mul', 'churn', 0.9]], tags: { price: 1, bold: 1 } },
          ] },
        { q: 'An investor offers €150,000 for 20% if you hire two sellers.',
          lens: 'Outside money buys time, not results. It pays off when it lets a working engine run faster; it hurts when it hides a broken one.',
          unseen: 'An investor brings advice and pressure for fast growth; giving up 20% is permanent.',
          hold: 1,
          opts: [
            { label: 'Take it and hire two sellers', ops: [['set', 'equityAmount', 150000], ['set', 'equityPct', 0.2], ['set', 'equityMonth', 1], ['add', 'fixedCost', 8000], ['mul', 'unpaidLeads', 2.2]], tags: { bold: 1, cash: -1, patience: 1 } },
            { label: 'Say no and stay lean', ops: [], tags: { cash: 1, bold: -1, focus: 1 } },
            { label: 'A €50,000 bank loan and one seller', ops: [['set', 'loanAmount', 50000], ['set', 'loanRate', 0.08], ['set', 'loanTerm', 36], ['set', 'loanMonth', 1], ['add', 'fixedCost', 4000], ['mul', 'unpaidLeads', 1.6]], tags: { bold: 0, proof: 1, cash: 0 } },
          ] },
        { q: 'A chain of 40 gyms will sign if you build custom features for them.',
          lens: 'One big customer can double revenue overnight, but custom work slows the product for everyone else.',
          unseen: 'If the chain leaves, 40 gyms leave at once; custom work can lock you into their roadmap.',
          hold: 1,
          opts: [
            { label: 'Build it and sign the chain', ops: [['add', 'startCustomers', 40], ['add', 'setupCost', 25000], ['add', 'fixedCost', 1500]], tags: { bold: 1, focus: -1 } },
            { label: 'Decline politely', ops: [], tags: { focus: 1, bold: -1 } },
          ] },
      ],
    },
    {
      id: 'agency', theme: 'Cash timing', title: 'The design agency paid in 60 days', minutes: 6,
      role: 'You run a design studio with a small team.',
      setup: 'Clients pay a €3,000 monthly retainer, but they pay 60 days after each invoice. You win about one new client a month and lose 8% of clients each month. The team costs €9,000 a month and freelancers cost €1,200 per client. You can serve 12 clients at once. You have €20,000 and a €10,000 overdraft.',
      months: 24, limit: 10000,
      base: { name: 'Design agency', currency: '€', months: 24, subscription: 1, price: 3000, unpaidLeads: 3, conversion: 0.3, churn: 0.08, payLag: 2, varCost: 1200, fixedCost: 9000, capacity: 12, startCustomers: 5, startCash: 20000 },
      lesson: 'Profitable on paper and short of cash are not opposites. When clients pay late, growth eats cash first and repays it later, so payment terms are a growth lever.',
      reflect: 'Which of your own customers pays you last, and what would it take to change that?',
      calls: [
        { q: 'A big client offers a 12-month retainer worth two normal clients, but pays in 90 days.',
          lens: 'Every month of payment delay is a month of costs you carry. A big slow payer can make you busier and poorer at the same time.',
          unseen: 'A deposit request also tests how serious the client is.',
          hold: 2,
          opts: [
            { label: 'Accept on their terms', ops: [['add', 'startCustomers', 2], ['set', 'payLag', 3]], tags: { bold: 1, cash: -1 } },
            { label: 'Accept only with a 30% deposit', ops: [['add', 'startCustomers', 1.4]], tags: { cash: 1, proof: 1 } },
            { label: 'Decline', ops: [], tags: { bold: -1, focus: 1 } },
          ] },
        { q: 'Do you change payment terms for new clients?',
          lens: 'Faster payment is worth more than a small discount when cash is tight; asking for it upfront can cost you some clients.',
          unseen: 'Clients who refuse to pay on time are often the ones who argue scope later.',
          hold: 1,
          opts: [
            { label: 'Monthly in advance for everyone', ops: [['set', 'payLag', 0], ['mul', 'conversion', 0.8]], tags: { cash: 1, price: 1, bold: 1 } },
            { label: 'Keep 60 days', ops: [], tags: { bold: -1 } },
            { label: '3% discount for paying in 15 days', ops: [['mul', 'price', 0.97], ['set', 'payLag', 1]], tags: { cash: 1, price: -1, proof: 1 } },
          ] },
        { q: 'The bank account dips every quarter. How do you cover the gap?',
          lens: 'A loan smooths timing but costs interest; cutting freelancers saves cash but can hurt quality; founders\' pay is the most flexible cost you have.',
          unseen: 'Skipping your own salary works once; as a habit it burns you out.',
          hold: null,
          opts: [
            { label: 'Take a €30,000 loan at 12%', ops: [['set', 'loanAmount', 30000], ['set', 'loanRate', 0.12], ['set', 'loanTerm', 24], ['set', 'loanMonth', 1]], tags: { cash: 0, bold: 1 } },
            { label: 'Cut freelancer use by 30%', ops: [['mul', 'varCost', 0.7], ['mul', 'churn', 1.3]], tags: { cash: 1, patience: -1 } },
            { label: 'Founders cut their pay by €3,000 a month', ops: [['add', 'fixedCost', -3000], ['mul', 'unpaidLeads', 0.8]], tags: { cash: 1, patience: 1 } },
          ] },
        { q: 'Do you hire a senior designer to take on more clients?',
          lens: 'A hire raises capacity, but only pays once the new seats fill, and with late payers the salary goes out before the money comes in.',
          unseen: 'A senior hire can also win work on reputation alone.',
          hold: 1,
          opts: [
            { label: 'Hire now', ops: [['add', 'fixedCost', 5000], ['set', 'capacity', 18], ['mul', 'unpaidLeads', 1.3]], tags: { bold: 1, cash: -1, patience: 1 } },
            { label: 'Not yet', ops: [], tags: { cash: 1, proof: 1 } },
          ] },
      ],
    },
    {
      id: 'course', theme: 'Launch and marketing', title: 'Launching an online course', minutes: 6,
      role: 'You are launching an online course for small-business owners.',
      setup: 'The course costs €299. About 400 people visit the sales page each month from your newsletter and 2% buy, growing 5% a month. One in ten buyers later takes group coaching at €900. Running costs are €1,500 a month. You have €8,000 and no overdraft.',
      months: 24, limit: 0,
      base: { name: 'Online course', currency: '€', months: 24, subscription: 0, price: 299, launchPrice: 199, launchMonths: 2, unpaidLeads: 400, leadGrowth: 0.05, growthMonths: 18, conversion: 0.02, feePct: 0.04, followShare: 0.1, followPrice: 900, followDelay: 2, followCost: 200, fixedCost: 1500, startCash: 8000, costPerLead: 3 },
      lesson: 'A launch is a test of demand, not just a sales event. The follow-on offer often matters more than the front price, and paid ads only pay when the funnel already converts.',
      reflect: 'What is the one number you would measure in the first two weeks of a launch?',
      calls: [
        { q: 'How do you price the launch?',
          lens: 'A launch discount trades margin for momentum. It pays if early buyers spread the word; otherwise it just teaches people to wait.',
          unseen: 'Early reviews and testimonials are worth more than the launch revenue.',
          hold: 1,
          opts: [
            { label: 'No discount, full €299', ops: [['set', 'launchMonths', 0]], tags: { price: 1, patience: 1 } },
            { label: '€199 for the first two months', ops: [], tags: { proof: 1 } },
            { label: 'Half price for one month, push hard', ops: [['set', 'launchPrice', 149], ['set', 'launchMonths', 1], ['mul', 'unpaidLeads', 1.08]], tags: { price: -1, bold: 1, patience: -1 } },
          ] },
        { q: 'How much do you spend on ads?',
          lens: 'Ads scale what already works. At €3 a visitor and 2% conversion, each buyer costs about €150 in ads, half the price.',
          unseen: 'Ad audiences convert worse than your newsletter; bigger budgets usually cost more per visitor.',
          hold: 0,
          opts: [
            { label: 'None yet', ops: [], tags: { cash: 1, proof: 1 } },
            { label: '€1,000 a month', ops: [['set', 'paidSpend', 1000]], tags: { proof: 1, bold: 0 } },
            { label: '€3,000 a month', ops: [['set', 'paidSpend', 3000], ['set', 'costPerLead', 5.5]], tags: { bold: 1, cash: -1, proof: -1 } },
          ] },
        { q: 'What do you offer buyers after the course?',
          lens: 'The follow-on is where most of the profit sits. Group coaching scales; one-to-one coaching earns more per buyer but eats your time.',
          unseen: 'One-to-one coaching gives you the best feedback for the next version of the course.',
          hold: 0,
          opts: [
            { label: 'Group coaching at €900', ops: [], tags: { focus: 1 } },
            { label: 'One-to-one coaching at €2,500', ops: [['set', 'followShare', 0.03], ['set', 'followPrice', 2500], ['set', 'followCost', 400], ['set', 'hoursPerFollow', 12]], tags: { price: 1, bold: 1 } },
            { label: 'Drop it and focus on the course', ops: [['set', 'followShare', 0]], tags: { focus: 1, patience: -1 } },
          ] },
        { q: 'Affiliates offer to promote you for 40% of each sale they bring.',
          lens: 'Affiliates cost nothing until they sell, but take a big cut of every sale and can bring buyers who don\'t fit.',
          unseen: 'Affiliates put your name in front of their audience; you don\'t control what they say.',
          hold: 1,
          opts: [
            { label: 'Sign them up', ops: [['mul', 'unpaidLeads', 1.5], ['add', 'cogsPct', 0.16]], tags: { bold: 1, focus: -1, price: -1 } },
            { label: 'Keep sales in house', ops: [], tags: { focus: 1, cash: 0 } },
          ] },
      ],
    },
    {
      id: 'mealkit', theme: 'Unit economics and funding', title: 'Meal kits with expensive customers', minutes: 6,
      role: 'You run a meal-kit delivery business in one city.',
      setup: 'Customers pay €240 a month. Ingredients are 60% of the price and delivery €25 a customer. You spend €8,000 a month on ads at €15 a visitor and 8% sign up, so each customer costs about €190 to win, and 14% cancel every month. The team costs €7,000 a month. You have €60,000 and no overdraft.',
      months: 24, limit: 0,
      base: { name: 'Meal-kit delivery', currency: '€', months: 24, subscription: 1, price: 240, cogsPct: 0.6, varCost: 25, feePct: 0.02, churn: 0.14, paidSpend: 8000, costPerLead: 15, conversion: 0.08, unpaidLeads: 200, fixedCost: 7000, startCash: 60000, startCustomers: 120 },
      lesson: 'Growth only creates value when a customer is worth more than they cost to win. Fix margin and retention before you pour in more money.',
      reflect: 'How long does it take one of your customers to pay back what it cost to win them?',
      calls: [
        { q: 'Each customer costs about €190 to win and leaves after about seven months. What do you change first?',
          lens: 'A customer earns about €66 a month after ingredients, delivery and fees, about €470 over their life. The first €8,000 of ads wins customers at €190 each; the next euros cost more, because cheap audiences run out.',
          unseen: 'A skip-a-week option also cuts support tickets and food waste.',
          hold: null,
          opts: [
            { label: 'Double ads to €16,000', ops: [['mul', 'paidSpend', 2], ['mul', 'costPerLead', 1.6]], tags: { bold: 1, cash: -1, proof: -1 } },
            { label: 'Halve ads to €4,000', ops: [['mul', 'paidSpend', 0.5]], tags: { cash: 1, bold: -1 } },
            { label: 'Add skip-a-week to cut cancellations', ops: [['mul', 'churn', 0.75], ['mul', 'price', 0.92]], tags: { patience: 1, proof: 1 } },
          ] },
        { q: 'A supplier offers 10% cheaper ingredients if you commit for 12 months.',
          lens: 'Margin compounds: every point of cost you save applies to every box you ever sell.',
          unseen: 'A long commitment limits you if quality drops or volume falls.',
          hold: 1,
          opts: [
            { label: 'Commit for 12 months', ops: [['add', 'cogsPct', -0.06]], tags: { bold: 1, patience: 1 } },
            { label: 'Stay flexible', ops: [], tags: { proof: 1, bold: -1 } },
            { label: 'Negotiate a 5% cut with 6 months', ops: [['add', 'cogsPct', -0.03]], tags: { proof: 1, cash: 1 } },
          ] },
        { q: 'An investor offers €200,000 for 25% to keep growing.',
          lens: 'Money raised is not money made. It only helps if each euro of ads returns more than a euro over the customer\'s life.',
          unseen: 'Revenue-based financing repays from sales and costs no ownership, but takes a cut every month.',
          hold: 1,
          opts: [
            { label: 'Take it and triple ads', ops: [['set', 'equityAmount', 200000], ['set', 'equityPct', 0.25], ['set', 'equityMonth', 1], ['mul', 'paidSpend', 3], ['mul', 'costPerLead', 2.2]], tags: { bold: 1, cash: -1, proof: -1 } },
            { label: 'Decline', ops: [], tags: { cash: 1, bold: -1 } },
            { label: '€80,000 revenue-based financing', ops: [['set', 'loanAmount', 80000], ['set', 'loanRate', 0.15], ['set', 'loanTerm', 18], ['set', 'loanMonth', 1], ['mul', 'paidSpend', 1.5], ['mul', 'costPerLead', 1.25]], tags: { bold: 0, proof: 1 } },
          ] },
        { q: 'Do you launch a cheaper box at €192 a month?',
          lens: 'A cheaper tier widens the market but some existing customers trade down, and margins are thinner.',
          unseen: 'Two tiers double your packing and menu work.',
          hold: 1,
          opts: [
            { label: 'Launch the cheaper box', ops: [['mul', 'price', 0.88], ['mul', 'conversion', 1.35], ['add', 'cogsPct', 0.03]], tags: { price: -1, bold: 1, focus: -1 } },
            { label: 'Keep one box', ops: [], tags: { focus: 1, price: 1 } },
          ] },
      ],
    },
  ];

  function apply(p, ops) {
    const q = { ...p };
    for (const [op, k, v] of ops || []) {
      if (op === 'mul') q[k] = (q[k] || 0) * v;
      else if (op === 'add') q[k] = (q[k] || 0) + v;
      else if (op === 'set') q[k] = v;
    }
    return q;
  }
  function loanOwed(p, H) {
    if (!(p.loanAmount > 0)) return 0;
    const r = (p.loanRate || 0) / 12, n = Math.max(1, Math.round(p.loanTerm || 1)), paid = Math.max(0, Math.min(n, H - (p.loanMonth || 1)));
    if (r === 0) return p.loanAmount * (1 - paid / n);
    return p.loanAmount * ((1 + r) ** n - (1 + r) ** paid) / ((1 + r) ** n - 1);
  }
  // judge one set of inputs: cash made (excluding outside money) and whether cash stayed above the overdraft limit
  function judge(p, limit) {
    const { rows, summary } = P.run(p);
    const made = summary.cashEnd - (p.equityAmount > 0 ? p.equityAmount : 0) - loanOwed(p, rows.length);
    return { made, ok: summary.minCash >= -limit - 1e-6, minCash: summary.minCash, cashEnd: summary.cashEnd, mrrEnd: summary.mrrEnd, rows, summary };
  }
  const better = (a, b) => (a.ok !== b.ok ? a.ok : a.ok ? a.made > b.made : a.minCash > b.minCash); // is a better than b
  function inputsFor(c, picks, basis) {
    let p = { ...(basis || c.base) };
    picks.forEach((i, d) => { if (i !== null && i !== undefined && c.calls[d].opts[i]) p = apply(p, c.calls[d].opts[i].ops); });
    return p;
  }
  // every complete path through the case, judged
  const cache = {};
  function paths(c) {
    if (cache[c.id]) return cache[c.id];
    let all = [[]];
    for (const call of c.calls) all = all.flatMap((pre) => call.opts.map((_, i) => pre.concat(i)));
    const out = all.map((picks) => ({ picks, ...judge(inputsFor(c, picks), c.limit) }));
    const sorted = [...out].sort((a, b) => (better(a, b) ? -1 : better(b, a) ? 1 : 0));
    sorted.forEach((x, i) => { x.rank = i + 1; });
    cache[c.id] = { all: out, sorted, n: out.length };
    return cache[c.id];
  }
  const holdPick = (call) => (call.hold === null || call.hold === undefined ? 0 : call.hold);
  // reveal for call d given earlier picks: per option, the result if the rest stays as it is, and the best still reachable
  function reveal(c, picks, d) {
    const { all } = paths(c);
    return c.calls[d].opts.map((o, i) => {
      const prefix = picks.slice(0, d).concat(i);
      const now = judge(inputsFor(c, prefix.concat(c.calls.slice(d + 1).map(holdPick))), c.limit);
      const reach = all.filter((x) => prefix.every((v, j) => x.picks[j] === v));
      const best = reach.reduce((a, x) => (better(x, a) ? x : a), reach[0]);
      return { i, label: o.label, now, best, bestPicks: best.picks, anySafe: reach.some((x) => x.ok) };
    });
  }
  function moneyCall(rev) { return rev.reduce((a, x) => (better(x.best, a.best) ? x : a), rev[0]).i; }
  function tally(c, picks) {
    const t = {}; for (const [k] of DIMS) t[k] = 0;
    picks.forEach((i, d) => { const o = c.calls[d] && c.calls[d].opts[i]; if (o) for (const k in o.tags) t[k] += o.tags[k]; });
    return t;
  }
  function pattern(t) {
    let top = null;
    for (const [k] of DIMS) if (t[k] !== 0 && (!top || Math.abs(t[k]) > Math.abs(t[top]))) top = k;
    if (!top) return ['The balancer', 'Your calls pull in different directions, with no single lean.'];
    return PATTERNS[top + (t[top] > 0 ? '+' : '-')];
  }
  // finished case summary for a complete set of picks
  function result(c, picks) {
    const pp = paths(c), mine = pp.all.find((x) => x.picks.join() === picks.join());
    const best = pp.sorted[0], hold = pp.all.find((x) => x.picks.join() === c.calls.map(holdPick).join());
    let matched = 0;
    picks.forEach((_, d) => { if (moneyCall(reveal(c, picks, d)) === picks[d]) matched++; });
    const score = pp.n > 1 ? Math.round(100 * (pp.n - mine.rank) / (pp.n - 1)) : 100;
    const t = tally(c, picks), tb = tally(c, best.picks);
    return { mine, best, hold, n: pp.n, rank: mine.rank, score, matched, tally: t, pattern: pattern(t), bestPattern: pattern(tb) };
  }
  // run a finished path's moves on any business's own inputs
  function onYours(c, picks, p) {
    const before = P.run(p).summary, after = P.run(inputsFor(c, picks, p)).summary;
    return { before, after };
  }
  // profile across finished cases: average lean per dimension (-1..1) and money calls matched
  function profile(done) {
    const sum = {}, cnt = {}; let calls = 0, matched = 0, cases = 0;
    for (const [k] of DIMS) { sum[k] = 0; cnt[k] = 0; }
    for (const c of CASES) {
      const d = done[c.id]; if (!d || !Array.isArray(d.picks) || d.picks.length !== c.calls.length) continue;
      cases++;
      d.picks.forEach((i, j) => { const o = c.calls[j].opts[i]; if (!o) return; for (const k in o.tags) { if (o.tags[k] !== 0) { sum[k] += o.tags[k]; cnt[k]++; } } });
      const r = result(c, d.picks); calls += c.calls.length; matched += r.matched;
    }
    const lean = {}; for (const [k] of DIMS) lean[k] = calls ? sum[k] / calls : 0; // average lean per call made, so dimensions you touch often weigh more
    return { cases, calls, matched, lean, pattern: pattern(lean) };
  }
  const ofDay = (date) => { const d = date || new Date(); const n = Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5); return CASES[n % CASES.length].id; };

  return { CASES, DIMS, THEMES, apply, judge, paths, reveal, moneyCall, result, onYours, profile, pattern, tally, ofDay, inputsFor, holdPick };
})();
if (typeof module !== 'undefined') module.exports = PROVA_CASES;

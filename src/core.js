// LoadLight core — pure, dependency-free, testable in Node and browser.
// No network, no paid APIs. All computation is local.

export const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, Number(v) || 0));
export const round2 = (v) => Math.round((Number(v) || 0) * 100) / 100;

/**
 * Estimate weekly study hours for a course.
 * Model (transparent, adjustable in UI copy): base = credits * (0.6 + 0.35*difficulty)
 * plus deadline pressure: deadlinesPerMonth * 0.9h/week amortised.
 * This is a planning heuristic, not a validated psychometric measure.
 */
export function courseLoad(course) {
  const credits = clamp(course.credits, 0, 10);
  const difficulty = clamp(course.difficulty, 1, 5);
  const classHours = clamp(course.classHours, 0, 20);
  const deadlines = clamp(course.deadlinesPerMonth, 0, 12);
  const studyHours = credits * (0.6 + 0.35 * difficulty) + deadlines * 0.9;
  const total = classHours + studyHours;
  // Value: credits weighted by interest (1-5) — used by optimizer.
  const value = credits * (0.5 + clamp(course.interest, 1, 5) / 5);
  return { studyHours: round2(studyHours), totalHours: round2(total), value: round2(value) };
}

export function analyzeLoad(courses, capacityHours = 45) {
  const rows = (courses || []).map((c) => ({ ...c, ...courseLoad(c) }));
  const totalHours = round2(rows.reduce((s, r) => s + r.totalHours, 0));
  const totalCredits = round2(rows.reduce((s, r) => s + clamp(r.credits, 0, 10), 0));
  const capacity = clamp(capacityHours, 10, 80) || 45;
  const utilization = round2(totalHours / capacity);
  // Risk bands are explicit thresholds, shown in UI.
  let risk = "sustainable";
  if (utilization > 1.15) risk = "overload";
  else if (utilization > 0.95) risk = "tight";
  else if (utilization < 0.55) risk = "underloaded";
  const hardest = rows.length ? [...rows].sort((a, b) => b.totalHours - a.totalHours)[0] : null;
  return { rows, totalHours, totalCredits, capacity, utilization, risk, hardest, headroom: round2(capacity - totalHours) };
}

/**
 * 0/1 knapsack (DP over half-hour units) selecting the subset of OPTIONAL
 * items that maximises value while fitting in `budgetHours`.
 * Mandatory courses are never dropped by the optimizer.
 */
export function optimizeOptional(optionalItems, budgetHours) {
  const budgetUnits = Math.max(0, Math.floor(clamp(budgetHours, 0, 200) * 2));
  const items = (optionalItems || []).map((it) => {
    const load = courseLoad(it);
    return { ...it, ...load, units: Math.max(1, Math.round(load.totalHours * 2)) };
  });
  const n = items.length;
  // dp[i][w] = best value using first i items within w units
  const dp = Array.from({ length: n + 1 }, () => new Array(budgetUnits + 1).fill(0));
  for (let i = 1; i <= n; i++) {
    for (let w = 0; w <= budgetUnits; w++) {
      dp[i][w] = dp[i - 1][w];
      const u = items[i - 1].units;
      if (u <= w) dp[i][w] = Math.max(dp[i][w], dp[i - 1][w - u] + items[i - 1].value);
    }
  }
  const chosen = [];
  let w = budgetUnits;
  for (let i = n; i >= 1; i--) {
    if (dp[i][w] !== dp[i - 1][w]) { chosen.push(items[i - 1]); w -= items[i - 1].units; }
  }
  chosen.reverse();
  const chosenIds = new Set(chosen.map((c) => c.id));
  return {
    chosen,
    deferred: items.filter((it) => !chosenIds.has(it.id)),
    totalValue: round2(chosen.reduce((s, c) => s + c.value, 0)),
    totalHours: round2(chosen.reduce((s, c) => s + c.totalHours, 0)),
    budgetHours: round2(budgetUnits / 2),
  };
}

export function analyzeBudget({ income = 0, fixed = [], variable = [], savingsGoal = 0 } = {}) {
  const sum = (arr) => round2((arr || []).reduce((s, x) => s + clamp(x.amount, 0, 1e7), 0));
  const fixedTotal = sum(fixed), variableTotal = sum(variable);
  const inc = clamp(income, 0, 1e7);
  const spending = round2(fixedTotal + variableTotal);
  const surplus = round2(inc - spending);
  const savingsRate = inc > 0 ? round2(surplus / inc) : 0;
  const goal = clamp(savingsGoal, 0, 1e7);
  const monthsToGoal = surplus > 0 && goal > 0 ? round2(goal / surplus) : null;
  const dailySafeSpend = round2(Math.max(0, surplus) / 30);
  // Largest variable category = first lever.
  const topVariable = variable.length ? [...variable].sort((a, b) => b.amount - a.amount)[0] : null;
  let status = "balanced";
  if (surplus < 0) status = "deficit";
  else if (savingsRate >= 0.2) status = "strong";
  else if (savingsRate < 0.05) status = "fragile";
  return { income: inc, fixedTotal, variableTotal, spending, surplus, savingsRate, monthsToGoal, dailySafeSpend, topVariable, status };
}

/** Combined weekly plan: study load + part-time work + sleep sanity check. */
export function weekBalance({ studyHours = 0, workHours = 0, sleepHoursPerNight = 7, commuteHours = 0 } = {}) {
  const sleep = clamp(sleepHoursPerNight, 0, 12) * 7;
  const committed = round2(clamp(studyHours, 0, 120) + clamp(workHours, 0, 80) + sleep + clamp(commuteHours, 0, 40));
  const free = round2(168 - committed);
  const warnings = [];
  if (sleepHoursPerNight < 6.5) warnings.push("Sleep below 6.5h/night — recovery debt likely; protect sleep before adding load.");
  if (free < 10) warnings.push("Under 10 free hours/week — no buffer for illness, deadlines, or rest.");
  if (workHours > 20 && studyHours > 35) warnings.push("Work >20h plus study >35h is a classic overload combination.");
  return { sleepWeekly: round2(sleep), committed, free, warnings };
}

export function toCSV(rows) {
  if (!rows.length) return "";
  const headers = Object.keys(rows[0]);
  const esc = (v) => { const s = String(v ?? ""); return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; };
  return [headers.join(","), ...rows.map((r) => headers.map((h) => esc(r[h])).join(","))].join("\n");
}

export const SAMPLE = {
  capacityHours: 45, workHours: 8, sleepHoursPerNight: 7, commuteHours: 5,
  courses: [
    { id: "c1", name: "Data Structures", credits: 4, difficulty: 4, classHours: 4, deadlinesPerMonth: 4, interest: 5, optional: false },
    { id: "c2", name: "Calculus II", credits: 4, difficulty: 5, classHours: 5, deadlinesPerMonth: 4, interest: 3, optional: false },
    { id: "c3", name: "College English", credits: 2, difficulty: 2, classHours: 2, deadlinesPerMonth: 2, interest: 3, optional: false },
    { id: "c4", name: "AI Club Project", credits: 2, difficulty: 4, classHours: 2, deadlinesPerMonth: 3, interest: 5, optional: true },
    { id: "c5", name: "Photography Elective", credits: 2, difficulty: 1, classHours: 2, deadlinesPerMonth: 1, interest: 4, optional: true },
    { id: "c6", name: "Competition Sprint", credits: 3, difficulty: 5, classHours: 3, deadlinesPerMonth: 6, interest: 5, optional: true },
  ],
  budget: {
    income: 2500, savingsGoal: 3000,
    fixed: [{ name: "Dorm + utilities", amount: 450 }, { name: "Phone / data", amount: 80 }, { name: "Transport pass", amount: 120 }],
    variable: [{ name: "Food", amount: 1100 }, { name: "Books & tools", amount: 200 }, { name: "Social", amount: 250 }, { name: "Subscriptions", amount: 60 }],
  },
};

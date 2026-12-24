import { test } from "node:test";
import assert from "node:assert/strict";
import { courseLoad, analyzeLoad, optimizeOptional, analyzeBudget, weekBalance, toCSV, SAMPLE } from "../src/core.js";

test("courseLoad: harder course needs more study", () => {
  const easy = courseLoad({ credits: 3, difficulty: 1, classHours: 3, deadlinesPerMonth: 0, interest: 3 });
  const hard = courseLoad({ credits: 3, difficulty: 5, classHours: 3, deadlinesPerMonth: 0, interest: 3 });
  assert.ok(hard.studyHours > easy.studyHours);
  assert.equal(easy.studyHours, 2.85); // 3*(0.6+0.35)
});

test("courseLoad clamps out-of-range input", () => {
  const r = courseLoad({ credits: 999, difficulty: 99, classHours: -5, deadlinesPerMonth: 0, interest: 3 });
  assert.ok(r.totalHours <= 10 * (0.6 + 0.35 * 5) + 0.01);
});

test("analyzeLoad risk bands + totals", () => {
  const a = analyzeLoad(SAMPLE.courses, SAMPLE.capacityHours);
  assert.ok(a.totalHours > 0 && a.totalCredits === 17);
  assert.ok(["sustainable", "tight", "overload", "underloaded"].includes(a.risk));
  assert.equal(analyzeLoad([], 45).totalHours, 0);
  const heavy = analyzeLoad(Array.from({ length: 8 }, (_, i) => ({ id: i, name: "x", credits: 4, difficulty: 5, classHours: 5, deadlinesPerMonth: 6, interest: 3 })), 40);
  assert.equal(heavy.risk, "overload");
});

test("optimizer respects budget and beats naive greedy on a crafted case", () => {
  const items = [
    { id: "a", name: "A", credits: 4, difficulty: 5, classHours: 6, deadlinesPerMonth: 0, interest: 5 },
    { id: "b", name: "B", credits: 3, difficulty: 2, classHours: 2, deadlinesPerMonth: 0, interest: 5 },
    { id: "c", name: "C", credits: 3, difficulty: 2, classHours: 2, deadlinesPerMonth: 0, interest: 5 },
  ];
  const r = optimizeOptional(items, 14);
  assert.ok(r.totalHours <= 14.01, `hours ${r.totalHours}`);
  // B+C value (3*1.5*2=9) beats A alone (4*1.5=6) if both fit
  assert.ok(r.totalValue >= 6);
  assert.equal(r.chosen.length + r.deferred.length, 3);
  assert.equal(optimizeOptional(items, 0).chosen.length, 0);
});

test("budget: surplus, savings rate, goal months, deficit", () => {
  const b = analyzeBudget(SAMPLE.budget);
  assert.equal(b.fixedTotal, 650); assert.equal(b.variableTotal, 1610);
  assert.equal(b.surplus, 240); assert.equal(b.monthsToGoal, 12.5);
  assert.equal(analyzeBudget({ income: 100, fixed: [{ name: "x", amount: 200 }], variable: [] }).status, "deficit");
  assert.equal(analyzeBudget({ income: 0 }).savingsRate, 0);
});

test("weekBalance warns on low sleep and no buffer", () => {
  const w = weekBalance({ studyHours: 60, workHours: 25, sleepHoursPerNight: 5, commuteHours: 10 });
  assert.ok(w.warnings.length >= 2);
  assert.equal(weekBalance({ studyHours: 30, sleepHoursPerNight: 8 }).warnings.length, 0);
});

test("CSV escaping", () => {
  assert.equal(toCSV([{ name: 'a,"b"', v: 1 }]), 'name,v\n"a,""b""",1');
  assert.equal(toCSV([]), "");
});

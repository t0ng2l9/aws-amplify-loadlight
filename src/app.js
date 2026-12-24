import { analyzeLoad, optimizeOptional, analyzeBudget, weekBalance, toCSV, SAMPLE } from "./core.js";

const $ = (s) => document.querySelector(s);
let state = load() || structuredClone(SAMPLE);
function load() { try { return JSON.parse(localStorage.getItem("loadlight-v1")); } catch { return null; } }
function save() { localStorage.setItem("loadlight-v1", JSON.stringify(state)); }
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

function renderCourses() {
  const tb = $("#courseTable tbody"); tb.innerHTML = "";
  const { rows } = analyzeLoad(state.courses, state.capacityHours);
  rows.forEach((r, i) => {
    const tr = document.createElement("tr");
    tr.innerHTML = `<td><input type="text" value="${esc(r.name)}" data-k="name" aria-label="Course name"></td>
      ${["credits","difficulty","classHours","deadlinesPerMonth","interest"].map(k=>`<td><input type="number" value="${r[k]}" data-k="${k}" aria-label="${k}"></td>`).join("")}
      <td><input type="checkbox" ${r.optional?"checked":""} data-k="optional" aria-label="Optional"></td>
      <td><b>${r.totalHours}</b></td><td><button data-del aria-label="Delete ${esc(r.name)}">✕</button></td>`;
    tr.querySelectorAll("input").forEach((inp) => inp.addEventListener("input", () => {
      const k = inp.dataset.k;
      state.courses[i][k] = k === "name" ? inp.value : k === "optional" ? inp.checked : Number(inp.value);
      save(); renderSummary();
      // update only this row's total without losing focus
      tr.children[7].innerHTML = `<b>${analyzeLoad(state.courses, state.capacityHours).rows[i].totalHours}</b>`;
    }));
    tr.querySelector("[data-del]").onclick = () => { state.courses.splice(i, 1); save(); renderAll(); };
    tb.appendChild(tr);
  });
}

function barChart(canvas, labels, values, color = "#146eb4") {
  const ctx = canvas.getContext("2d"), W = canvas.width, H = canvas.height;
  ctx.clearRect(0, 0, W, H);
  if (!values.length) { ctx.fillStyle = "#5b6b82"; ctx.fillText("No data yet — add a course.", 20, 40); return; }
  const max = Math.max(...values, 1), bw = Math.min(90, (W - 60) / values.length);
  values.forEach((v, i) => {
    const h = (v / max) * (H - 80), x = 40 + i * ((W - 60) / values.length);
    ctx.fillStyle = color; ctx.fillRect(x, H - 50 - h, bw * 0.7, h);
    ctx.fillStyle = "#172033"; ctx.font = "13px system-ui";
    ctx.fillText(String(v), x, H - 58 - h);
    ctx.save(); ctx.translate(x, H - 38); ctx.rotate(-0.35); ctx.textAlign = "right";
    ctx.fillText(String(labels[i]).slice(0, 22), 0, 0); ctx.restore();
  });
}

function renderSummary() {
  const load = analyzeLoad(state.courses, state.capacityHours);
  const week = weekBalance({ studyHours: load.totalHours, workHours: state.workHours, sleepHoursPerNight: state.sleepHoursPerNight, commuteHours: state.commuteHours });
  $("#summary").innerHTML = `
    <div class="stat"><b>${load.totalHours}h</b><span>estimated load / week</span></div>
    <div class="stat"><b>${load.totalCredits}</b><span>total credits</span></div>
    <div class="stat"><b class="risk-${load.risk}">${Math.round(load.utilization * 100)}%</b><span>of ${load.capacity}h capacity — ${load.risk}</span></div>
    <div class="stat"><b>${week.free}h</b><span>free time / week (of 168h)</span></div>`;
  $("#warnings").innerHTML = week.warnings.map(w => `<div class="warn">⚠ ${esc(w)}</div>`).join("")
    + (load.risk === "overload" ? `<div class="warn">⚠ Over capacity by ${Math.abs(load.headroom)}h. Defer an optional item below or renegotiate a deadline — do not fund it from sleep.</div>` : "")
    + (load.risk === "sustainable" ? `<div class="ok">✓ Load looks sustainable with ${load.headroom}h headroom. Keep a buffer — estimates are optimistic in deadline weeks.</div>` : "");
  barChart($("#chart"), load.rows.map(r => r.name), load.rows.map(r => r.totalHours));

  const mandatory = state.courses.filter(c => !c.optional), optional = state.courses.filter(c => c.optional);
  const mandHours = analyzeLoad(mandatory, state.capacityHours).totalHours;
  const opt = optimizeOptional(optional, Math.max(0, state.capacityHours - mandHours));
  $("#optimizer").innerHTML = optional.length ? `
    <p>Mandatory load <b>${mandHours}h</b> leaves <b>${opt.budgetHours}h</b> for optional items.</p>
    <div class="ok"><b>Keep (${opt.totalHours}h, value ${opt.totalValue}):</b> ${opt.chosen.map(c => esc(c.name)).join(", ") || "none fit"}</div>
    ${opt.deferred.length ? `<div class="warn"><b>Defer this term:</b> ${opt.deferred.map(c => `${esc(c.name)} (${c.totalHours}h)`).join(", ")} — deferring is a plan, not a failure.</div>` : ""}`
    : "<p>No optional items marked. Tick “Optional?” on electives, clubs, or competitions to get a fit plan.</p>";

  const b = analyzeBudget(state.budget);
  $("#budgetSummary").innerHTML = `<p>Spending <b>${b.spending}</b> of ${b.income} · surplus <b>${b.surplus}</b> · savings rate <b>${Math.round(b.savingsRate * 100)}%</b> (${b.status})
    ${b.monthsToGoal ? `· goal reached in ~<b>${b.monthsToGoal} months</b>` : ""} · safe extra spend ≈ <b>${b.dailySafeSpend}/day</b>
    ${b.topVariable ? `· biggest variable lever: <b>${esc(b.topVariable.name)} (${b.topVariable.amount})</b>` : ""}</p>`;
  barChart($("#budgetChart"),
    [...state.budget.fixed.map(x => x.name), ...state.budget.variable.map(x => x.name)],
    [...state.budget.fixed.map(x => x.amount), ...state.budget.variable.map(x => x.amount)], "#ff9900");
}

function renderBudgetList(el, key) {
  el.innerHTML = "";
  state.budget[key].forEach((item, i) => {
    const d = document.createElement("div"); d.className = "row";
    d.innerHTML = `<input type="text" value="${esc(item.name)}" aria-label="Name"><input type="number" value="${item.amount}" aria-label="Amount"><button aria-label="Delete">✕</button>`;
    const [n, a, del] = d.children;
    n.oninput = () => { item.name = n.value; save(); renderSummary(); };
    a.oninput = () => { item.amount = Number(a.value); save(); renderSummary(); };
    del.onclick = () => { state.budget[key].splice(i, 1); save(); renderAll(); };
    el.appendChild(d);
  });
}

function renderAll() {
  $("#capacity").value = state.capacityHours; $("#work").value = state.workHours;
  $("#sleep").value = state.sleepHoursPerNight; $("#commute").value = state.commuteHours;
  $("#income").value = state.budget.income; $("#goal").value = state.budget.savingsGoal;
  renderCourses(); renderBudgetList($("#fixedList"), "fixed"); renderBudgetList($("#variableList"), "variable"); renderSummary();
}

const bind = (id, fn) => $(id).addEventListener("input", (e) => { fn(Number(e.target.value)); save(); renderSummary(); });
bind("#capacity", v => state.capacityHours = v); bind("#work", v => state.workHours = v);
bind("#sleep", v => state.sleepHoursPerNight = v); bind("#commute", v => state.commuteHours = v);
bind("#income", v => state.budget.income = v); bind("#goal", v => state.budget.savingsGoal = v);

$("#addCourse").onclick = () => { state.courses.push({ id: "c" + Date.now(), name: "New course", credits: 3, difficulty: 3, classHours: 3, deadlinesPerMonth: 2, interest: 3, optional: true }); save(); renderAll(); };
$("#addFixed").onclick = () => { state.budget.fixed.push({ name: "New fixed", amount: 0 }); save(); renderAll(); };
$("#addVariable").onclick = () => { state.budget.variable.push({ name: "New variable", amount: 0 }); save(); renderAll(); };
$("#resetBtn").onclick = () => { state = structuredClone(SAMPLE); save(); renderAll(); };
$("#printBtn").onclick = () => window.print();

function download(name, text, type) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([text], { type })); a.download = name; a.click();
  URL.revokeObjectURL(a.href);
}
$("#exportJson").onclick = () => download("loadlight-plan.json", JSON.stringify(state, null, 2), "application/json");
$("#exportCsv").onclick = () => download("loadlight-courses.csv",
  toCSV(analyzeLoad(state.courses, state.capacityHours).rows.map(r => ({ name: r.name, credits: r.credits, difficulty: r.difficulty, classHours: r.classHours, studyHours: r.studyHours, totalHours: r.totalHours, optional: r.optional }))), "text/csv");
$("#importJson").addEventListener("change", async (e) => {
  try {
    const data = JSON.parse(await e.target.files[0].text());
    if (!Array.isArray(data.courses) || !data.budget) throw new Error("shape");
    state = data; save(); renderAll();
  } catch { alert("That file is not a LoadLight JSON export."); }
});

renderAll();

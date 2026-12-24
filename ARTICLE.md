<!-- Builder Center article draft. Category tag: Daily Life Enhancement.
     TODO before publishing: insert live Amplify URL, Amplify-skill (AWS Agent Toolkit)
     proof, demo video link, public GitHub URL, and measured running cost.
     Do NOT publish claims of deployment/cost until they are real. -->

# LoadLight: I Built a Student Load Optimizer That Tells You What to Drop — Before Burnout Does

Every semester starts the same way. You register for courses that each look
reasonable on their own, add a club, maybe a competition, maybe a part-time job,
and tell yourself it will be fine. Six weeks later you are sleeping five hours a
night and wondering which commitment betrayed you. The honest answer is usually
none of them individually — it is the sum nobody ever computed. LoadLight is the
tool I wanted at registration time: enter your courses, your capacity, your sleep
and your budget, and see the real weekly load, the risk band you are in, and —
most importantly — which optional commitments actually fit and which one you
should defer on purpose instead of failing by accident.

## What it does

LoadLight estimates weekly hours per course from credits, a 1–5 difficulty rating
you assign, scheduled class hours, and deadline density. The formula is printed
right in the interface — study hours equal credits times (0.6 + 0.35 × difficulty)
plus 0.9 hours per monthly deadline — because a planning tool you cannot inspect
is just an opinion with a progress bar. It is a heuristic, and the app says so;
you calibrate difficulty from your own experience. Totals are compared with the
weekly capacity you state, producing an explicit risk band: underloaded,
sustainable, tight, or overload. A separate 168-hour week check adds part-time
work, commuting, and sleep, and warns when sleep drops below six and a half hours
or free time falls under ten hours a week, because students reliably fund
overcommitment from sleep first.

The centrepiece is the optimizer. Mark electives, clubs, and competitions as
optional, and LoadLight runs an exact 0/1 knapsack dynamic program over half-hour
units to select the subset that maximises credit-and-interest value within your
remaining capacity. Required courses are never touched. Greedy "keep the most
interesting thing first" heuristics can strand capacity; the DP guarantees the
best fitting combination under the stated values, and the deferred list is framed
deliberately: deferring is a plan, not a failure. Alongside load, a monthly budget
panel computes surplus, savings rate, months to reach a savings goal, a safe daily
spend figure, and your largest variable cost — the first lever to pull. Charts are
hand-drawn on canvas, data persists in localStorage, and you can export JSON or
CSV, re-import a plan, or print a clean summary. Nothing leaves the browser: no
account, no upload, no analytics, no paid APIs.

## How it was built, and the role of AI

I built LoadLight with AI assistance, and I want to be precise about what that
means. I directed the product decisions — the problem, the heuristic's
transparency requirement, the rule that the optimizer may never drop a required
course, and the local-only privacy stance — while an AI assistant helped write
and test the code. The architecture reflects that collaboration: all logic lives
in a pure, dependency-free core module (`src/core.js`) with seven unit tests
covering the load model, risk bands, optimizer correctness against a case where
greedy fails, budget arithmetic, sleep warnings, and CSV escaping, while the UI
layer only renders. Zero dependencies was a deliberate choice, not a shortcut:
the entire app is three small files, loads instantly, and has no supply chain to
audit. [TODO: describe using the Amplify skill in the AWS Agent Toolkit here,
with proof, once done — this section must reflect what actually happened.]

## Deploying on AWS Amplify

LoadLight is a zero-build static site, which makes it a natural fit for AWS
Amplify Hosting: connect the public GitHub repository, Amplify reads the
committed `amplify.yml`, and the site is served over HTTPS from Amplify's CDN
with no servers to patch and no build pipeline to maintain. [TODO: insert the
live Amplify URL and deployment details after deployment; this draft was written
before deployment and intentionally claims nothing about it yet.]

## What it costs to run

The running-cost story is the reason static architecture matters. There is no
backend, no database, and no per-request compute; the only metered resources are
hosting storage and data transfer for a few kilobytes of HTML, CSS, and
JavaScript. That profile is expected to sit comfortably inside the Amplify free
tier at hackathon and classroom scale. I am not going to invent a precise monthly
figure in this draft: the honest number comes from the AWS billing console after
real deployment and real traffic, and I will update this section with the
measured cost, the traffic it corresponded to, and what would change at ten or a
hundred times the usage. A tool that preaches honest numbers about your week
should publish honest numbers about itself.

## What I learned and what is next

The most useful design decision was refusing to hide the model. Once the formula
is visible, users argue with it productively — "this course is a 4, not a 3" —
and that argument is exactly the reflection the tool exists to provoke. Next I
would add deadline-week simulation, because average load hides peak load; an
optional Amplify-backed sync for students who want their plan on two devices,
with the local-only mode remaining the default; and calibration data, collected
only with explicit consent, to test whether the difficulty heuristic predicts
self-reported study time. If LoadLight saves even one student from discovering
their overload in week six instead of week zero, it has done its job.

<!-- Word count: verify >=500 before publishing (draft body is ~750 words). -->

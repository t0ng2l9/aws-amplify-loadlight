# LoadLight — Student Load & Budget Optimizer

**Category: Daily Life Enhancement** · AWS Amplify Your Ideas Hackathon
Official page: https://builder.aws.com/build/hackathons/f6996585-e410-3e91-911c-cffaf779e7ae/amplify-your-ideas?tab=rules
(2026-12-07 – 2027-01-15 23:59 PT; $100,000 total, 5 categories × Champion $15k + Runner-up $5k)

Know your real weekly load before the semester knows it for you. LoadLight estimates
study hours per course, checks them against your capacity, sleep and part-time work,
uses an exact knapsack optimizer to choose which *optional* commitments actually fit,
and pairs that with a monthly budget view. Everything runs locally in the browser:
no account, no upload, no paid APIs.

## Run locally
```bash
python3 -m http.server 8000   # then open http://localhost:8000
node --test tests/core.test.js   # 7 unit tests, zero dependencies
```

## Deploy on AWS Amplify (free tier) — TODO, not yet deployed
1. Push this folder to a public GitHub repo.
2. AWS Console → Amplify → Create app → Host web app → connect the repo.
3. Amplify auto-detects `amplify.yml` (zero-build static site, publish root).
4. Deploy, copy the `*.amplifyapp.com` URL here and into the submission + article.
5. Use the **Amplify skill in the AWS Agent Toolkit** during setup and capture
   proof (screenshot/log) — required by the rules; not yet done.

**Live URL:** _pending deployment — do not claim otherwise._

## How it works
- Study estimate: `credits × (0.6 + 0.35 × difficulty) + deadlines/mo × 0.9 h/week`
  — a transparent heuristic, shown in the UI, not a validated predictor.
- Risk bands vs. your stated capacity; sleep/work/commute checked against 168 h/week.
- Optional-item selection: exact 0/1 knapsack DP over half-hour units maximising
  credit × interest. Required courses are never dropped.
- Budget: surplus, savings rate, months-to-goal, safe daily spend, biggest lever.
- Canvas charts (no chart library), localStorage persistence, JSON/CSV export,
  JSON import, print-to-PDF, keyboard focus styles, ARIA live summaries.

## Structure
`index.html` · `styles.css` · `src/core.js` (pure logic) · `src/app.js` (UI) ·
`tests/core.test.js` · `amplify.yml` · `ARTICLE.md` (Builder Center draft) ·
`VIDEO_SCRIPT.md` (<3 min) · `SCORE.md` (honest self-assessment)

## Eligibility note (verify before submitting)
Per the official rules as read 2026-12-25: 18+, builder.aws.com profile required;
the exclusion list includes Hong Kong among others, and mainland China was **not**
listed. This is an observation, not legal advice — re-check the live rules and
prize/payout eligibility at submission time.

## AI disclosure
Built with AI assistance (code, tests, article draft) under human direction and
review. All model assumptions are documented above; no user data leaves the browser.

## Cost
Static hosting only. Expected within Amplify free tier for hackathon-scale traffic;
**actual cost to be measured after deployment** and reported in the article —
no figure is claimed yet.

# Tracker

What is done, what is decided, and what is still open. Mark items `[x]` as they land. Updated 23 December 2026.

---

## 1. Accounts, payments and sync (dropped)

Dropped (owner, 26 and 27 November 2026): the app is a static site on GitHub Pages with no sign-in, accounts,
payments, database or sync. A learner's progress stays on their device; the backup export in Settings moves it.
Hosting and deploys: [docs/deploy.md](../deploy.md).

---

## 2a. Intermediate and Final (started 23 December 2026)

Plan and decisions: [three-levels/README.md](three-levels/README.md). Branch `feat/three-levels`.

- [x] App shell for three exams; CA path, study plan, cross-reference sheets, official links
- [x] Intermediate: 115 of 115 topics written and examined
- [x] Final: 132 of 132 topics written and examined
- [x] Open doubts settled or recorded: [three-levels/examiner-notes.md](three-levels/examiner-notes.md)
- [x] Sums draw again when a wrong option would give itself away (`REDRAWS` in `src/content/guide.ts`; `scripts/sweep-draws.ts` lists what is left)
- [x] Blind test: fresh readers answered all 4,842 objective questions without the key (`scripts/blind-test.ts`); no marked answer was wrong, one rule was (PAN for motorcycles), some 25 questions reworded
- [ ] Before the May 2027 exam: read the institute's May 2027 statutory updates for GST and auditing when they appear, and recheck the export remission scheme after 31 December 2026
- [ ] For exams after 1 April 2027: rewrite U12 (expected credit loss for banks)

Examined means that a second reader worked every question against the source. Working material (chapter text, briefs, blind test) is in `.work/three-levels/`, which git ignores.

- [x] Full test run on the finished branch, 23 December 2026
- [x] Merged into main and published with the owner's go-ahead, 24 December 2026 (`6ad6bb3`)
- [x] Timed mock papers for all 14 papers of Intermediate and Final (branch `feat/higher-mocks`, 24 December 2026; not yet merged or published)
- [ ] More full case studies for Final Paper 6: there are five, so its full mock is always the same paper

---

## 2. Content

All 93 topics are written and examined (A 24/24, L 20/20, Q 26/26, E 23/23). Batches 1 to 9 are done.

**Free trial:** the free account gets the first topic of each paper. All four are now written: A01, L01, Q01, E01 (L01, Q01 and E01 done 29 Oct).

### Batch 6: Quantitative Aptitude, remaining high-frequency (10/10)

- [x] Q01 Ratio and proportion (3–4 questions) — done 29 Oct (examined: sound after corrections)
- [x] Q10 Arithmetic and geometric progressions (3–5) — done 29 Oct (examined: sound after corrections)
- [x] Q11 Sets, relations and functions (3–4) — done 29 Oct (examined: sound after corrections)
- [x] Q15 Number series, coding-decoding, odd man out (5) — done 29 Oct (examined; small-letter blank series not yet covered)
- [x] Q16 Direction tests (4–5) — done 29 Oct (examined: sound after corrections)
- [x] Q17 Seating arrangements (5–6) — done 30 Oct (examined; linear and circular only, as ICAI Chapter 11 says)
- [x] Q18 Blood relations (5) — done 30 Oct (examined; coded relations kept though ICAI Chapter 12 omits them)
- [x] Q23 Theoretical distributions (4–6) — done 29 Oct (examined: sound after corrections)
- [x] Q24 Correlation (2–4) — done 29 Oct (examined; probable error left out, as current ICAI Chapter 17 does not teach it)
- [x] Q25 Regression (2–3) — done 29 Oct (examined; "mean of the coefficients ≥ r" left out, as Chapter 17 does not teach it)

### Batch 7: Business Laws, remaining (13/13)

- [x] L16 Relations of partners — done 30 Oct (examined: sound after corrections)
- [x] L17 Registration and dissolution — done 30 Oct (examined: sound after corrections)
- [x] L10 Agency — done 30 Oct (examined: sound after corrections)
- [x] L09 Bailment and pledge — done 30 Oct (examined: sound after corrections)
- [x] L05 Performance of contract — done 30 Oct (examined: sound after corrections)
- [x] L03 Consideration — done 30 Oct (examined: sound after corrections)
- [x] L11 Sale of goods: formation of the contract — done 30 Oct (examined: sound after corrections)
- [x] L14 Unpaid seller and auction sale — done 30 Oct (examined: sound after corrections)
- [x] L15 Partnership: general nature — done 30 Oct (examined: sound after corrections)
- [x] L18 Limited Liability Partnership Act, 2008 (5–7 marks)
- [x] L20 Negotiable Instruments Act, 1881 (6–7 marks)
- [x] L01 Indian regulatory framework (up to 6 marks) — done 29 Oct (examined: sound after corrections)
- [x] L07 Contingent and quasi contracts — done 30 Oct (examined: sound after corrections)

### Batch 8: Business Economics, remaining (17/17)

- [x] E05 Supply and market equilibrium (4–5 questions) — done 31 Oct (examined: sound after corrections)
- [x] E06 Theory of production (4–5) — done 31 Oct (examined: sound after corrections)
- [x] E07 Theory of cost (4–5) — done 31 Oct (examined: sound after corrections)
- [x] E08 Markets, revenue concepts and price determination (3–4) — done 31 Oct (examined: sound after corrections)
- [x] E09 Perfect competition (2–3) — done 31 Oct (examined: sound after corrections)
- [x] E10 Monopoly (2–3) — done 31 Oct (examined: sound after corrections)
- [x] E11 Monopolistic competition and oligopoly (2–3) — done 31 Oct (examined; game-theory terms go beyond the chapter, owner may cut)
- [x] E19 Trade theories and trade policy instruments (4–5) — done 31 Oct (examined: sound after corrections)
- [x] E04 Consumer behaviour (4–5) — done 31 Oct (examined: sound after corrections)
- [x] E12 Business cycles (4–5) — done 31 Oct (examined: sound after corrections)
- [x] E21 Exchange rates (2–3) — done 31 Oct (examined: sound after corrections)
- [x] E17 Demand for money (3–4) — done 31 Oct (examined: sound after corrections)
- [x] E01 Nature and scope of business economics (2–3) — done 29 Oct (examined: sound after corrections)
- [x] E02 Basic problems and price mechanism (2–3) — done 31 Oct (examined; production possibility curve kept from the plan though the unit omits it)
- [x] E20 Trade negotiations (2) — done 31 Oct (examined: sound after corrections)
- [x] E22 International capital movements (2) — done 31 Oct (examined: sound after corrections)
- [x] E23 Indian economy (3–6) — done 31 Oct (examined; owner may want a short table of the chapter's dated figures)

### Batch 9: remaining syllabus lines (19/19)

- [x] A03 Journal entries and the accounting equation, including GST — done 2 Nov (examined: sound after corrections)
- [x] A04 Ledger and trial balance — done 2 Nov (examined: sound after corrections)
- [x] A05 Subsidiary books and cash book including petty cash — done 2 Nov (examined: sound after corrections)
- [x] A12 Final accounts of manufacturing entities (5 marks) — done 2 Nov (examined: sound after corrections)
- [x] A16 Goodwill in partnership — done 31 Oct (examined: sound after corrections)
- [x] A19 Dissolution of firms and LLPs including piecemeal distribution — done 2 Nov (examined; LLP s.64(c) ground left out as omitted by the 2016 Code, though ICAI still lists it)
- [x] A21 Issue of debentures — done 2 Nov (examined: sound after corrections)
- [x] A22 Bonus issue and rights issue — done 2 Nov (examined; rights offer period follows the amended Section 62, recheck against the official text)
- [x] A23 Redemption of preference shares — done 2 Nov (examined: sound after corrections)
- [x] A24 Redemption of debentures — done 2 Nov (examined; questions keep to cases where ICAI and rule 18(7) agree)
- [x] Q02 Indices and logarithms — done 2 Nov (examined: sound after corrections)
- [x] Q03 Equations — done 2 Nov (examined: sound after corrections)
- [x] Q04 Linear inequalities — done 2 Nov (examined: sound after corrections)
- [x] Q07 Bonds, EMI, returns and CAGR — done 2 Nov (examined; flat-rate EMI and SLM are slips only, as ICAI Chapter 4 teaches neither)
- [x] Q08 Permutations — done 2 Nov (examined: sound after corrections)
- [x] Q09 Combinations — done 2 Nov (examined: sound after corrections)
- [x] Q12 Limits and continuity — done 2 Nov (examined: sound after corrections)
- [x] Q13 Differential calculus and applications — done 2 Nov (examined: sound after corrections)
- [x] Q14 Integral calculus and applications — done 2 Nov (examined; consumer and producer surplus left out, as ICAI Chapter 8 omits them)

Batch 9 holds some heavy Accounting lines (A16 and A19 share 15–22 marks with partnership; A21 to A24 share 10–20
marks with A20). Consider moving them ahead of batch 8's low-weight Economics topics.

### Content follow-ups on live topics

- [x] A08: count adjustments for goods on approval, goods in transit and consignment stock — done 12 Nov (examined).
- [x] L19: the classify templates' "Other facts" column should say "not governed by a special Act".
- [ ] Economics diagram-reading (curves are described in words or tables until then; planned for M4).
- [ ] Written-paper mocks for Papers 1 and 2 (the hub says "Written-paper mocks come later").
- [ ] Re-verify dated facts and statutory thresholds at each phase start. Corporate Laws (Amendment) Bill, 2026: checked 12 Nov, not passed (JPC reported 3 Aug 2026); if enacted it lets the small company ceilings rise to ₹ 20 crore and ₹ 200 crore and amends Sections 62(1)(b) and 68. Recheck before January 2027.
  Checked 26 Nov 2026 for the January 2027 sitting: no change needed. ICAI applies Companies and LLP Act amendments up to 30.06.26 (the only one listed, G.S.R. 880(E) small company limits, is already in the app); the Corporate Laws (Amendment) Bill, 2026 and the CGST s.17(5)(h) free-samples change are not in force; every dated fact is current. Recheck for May 2027: ICAI's May 2027 applicability notice and cut-off; the Bill (small company ceilings, s.62(1)(b), s.68, CSR, LLP); CGST s.17(5)(h) through the Finance Bill 2027; the draft Foreign Investment Rules 2026 (fdiListedStakeMinPct); GVA, PLFS and Economic Survey 2026-27 figures.

- [x] ICAI has published Paper 4 material for May 2027 onward (August 2026 edition, chapters reordered). Each Economics topic is compared with it as it is written; E05, E06 and E07 are unchanged. Recheck E01 to E03 and E13 to E18. Keep the mock and syllabus chapter order (Business Cycles Ch 5, National Income Ch 6) until the January 2027 sitting, which uses the August 2024 edition; swap them after it (counts are unaffected).
  Done 12 Nov: E01 to E03 and E13 to E18 rechecked and corrected (examined); primary deficit now follows the edition (fiscal deficit less net interest) wherever interest received is printed.

- [x] Q15: small-letter blank series (repeating blocks) covered — done 12 Nov (examined); ICAI's single growing-block example is not templated, as its own answer admits two fillings.
- [x] Q17: unused square, rectangle and hexagon code removed — done 12 Nov (output unchanged).
- [ ] Q18: coded relations are kept though ICAI Chapter 12 omits them (owner may overrule).
- [x] Engine: progression, distribution, correlation, regression, counting and annuity helpers now in src/engine; Law bank builders in law.shared — done 12 Nov (all 2,891 templates identical over seeds 1–300).

- [ ] A03: if the free-samples credit block in CGST s.17(5)(h) is removed, revise the lesson and card 18. Checked 12 Nov: recommended by the 57th GST Council (8 Oct 2026) but not enacted; the block still applies.

- [ ] Platform: format questions carry slips, but the marker returns no feedback and no screen shows them; learners get cell ticks, working and explanation only.

- [x] Q06 decision questions: the true figure no longer always repeats, and the answer is never the only option with its verdict — done 12 Nov (examined).

- [x] Q06 to Q14 shared helpers: annuity and nCr moved; the expression readers stay per topic, because each reads a different grammar.

- [x] Q12: the (1 + px)ⁿ form now has an mcq template — done 12 Nov (examined).

- [x] Answer place: 28 released mcqs had the answer always the smallest or largest option; fixed with real slips or reworded questions (done 12 Nov, examined). Left as they are, because every real slip falls on one side: E14 break-even-income, saving-at-income, aps-at-income, investment-needed-for-rise, investment-to-reach-target; E09.supply-from-mc-function is between the extremes on about 30% of seeds.

- [x] L20: compared with the Act text on 12 Nov (India Code mirrors; the official site was down): Sections 54, 98(g) and 118(f) corrected. The content plan row is wider than ICAI Chapter 7; the extra points are kept.

### Content decisions still open (content plan §9)

- [ ] Which sitting the first learners target (January 2027 or May 2027); it sets how much breadth comes before
  December.

### Platform limits that content will hit

- [x] **Offline shell budget.** Fixed 30 October: 2,651,423 B of 3,000,000 B at 44 topics, under 1 KB per new topic, with build checks that keep it so.
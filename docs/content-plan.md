# Content plan: CA Foundation (ICAI) learning app

Status: Phase 0 draft for owner review. Last verified: 17 October 2026.

This file is the single source of truth for *what is examined*, *how it is examined*, the house rules every
question must follow, and the coverage table that maps every syllabus line to concepts, generator families,
long questions and case stages. Update it at the start of every phase (re-run section 1).

---

## 1. Scope, sources and dates

### 1.1 What the app covers

| Setting | Value |
|---|---|
| Subject | Chartered Accountancy Foundation Course (entry level), The Institute of Chartered Accountants of India (ICAI) |
| Courses (one per paper) | Paper 1 Accounting · Paper 2 Business Laws · Paper 3 Quantitative Aptitude · Paper 4 Business Economics |
| Exam sessions targeted | January 2027 (next sitting), then May 2027 and September 2027 under the same scheme |
| Audience | Class 12 pass / appearing students, roughly 17 to 20 years old |
| Language | English only in the first release |
| Syllabus edition | ICAI Board of Studies study material, August 2024 edition (reprint August 2025 onwards), stated by the Board as applicable to the September 2026 and January 2027 examinations, plus the Revision Test Paper (RTP) of the session |

### 1.2 Official facts verified online (source: organisation and page, date checked)

| Fact | Value | Source | Checked |
|---|---|---|---|
| Papers and marks | 4 papers × 100 marks = 400 | ICAI Examination Dept, Foundation guidance notes (June 2024 edition, still current) | 17 Oct 2026 |
| Paper 1 Accounting | Descriptive, 3 hours, 15 min reading time, no negative marking | same | 17 Oct 2026 |
| Paper 2 Business Laws | Descriptive, 3 hours, 15 min reading time, no negative marking | same | 17 Oct 2026 |
| Paper 3 Quantitative Aptitude | Objective (OMR), 2 hours, 100 MCQs × 1 mark, **−¼ mark per wrong answer**, no reading time; multiple darkened circles count as wrong | same; re-checked against the ICAI Examination Dept January 2027 announcement (2 hours, 2 PM to 4 PM, no advance reading time) and the Foundation guidance notes (−¼ per wrong answer). The count of 100 questions is not stated in either ICAI notice; it is confirmed by secondary sources (coaching and education sites) | 17 Oct 2026; re-checked 24 Oct 2026 |
| Paper 4 Business Economics | Objective (OMR), 2 hours, 100 MCQs × 1 mark, **−¼ mark per wrong answer** | same, re-checked as for Paper 3 | 17 Oct 2026; re-checked 24 Oct 2026 |
| Passing | Minimum **40 marks in each paper** and **50% in aggregate** of all four papers, **in one sitting**; no paper-wise exemption | same (ICAI Foundation guidance notes, "Pass Requirement"; also the ICAI FAQ on the new scheme) | 17 Oct 2026; re-checked 24 Oct 2026 |
| Calculator | Battery-operated, portable; any type with at most **6 functions, 12 digits and 2 memories**; scientific calculators not allowed; a calculator with more features counts as unfair means. Secondary sources add that programmable calculators are barred | ICAI Foundation guidance notes, para 14 "Use of Calculator"; secondary sources (education news and coaching sites) for the programmable bar | 24 Oct 2026 |
| Distinction | 70% or more | same | 17 Oct 2026 |
| Rounding | Papers 1 & 2: half or more rounds up to the next mark. Papers 3 & 4: any fraction rounds up | same | 17 Oct 2026 |
| Next exam | Foundation January 2027: **3, 5, 7 and 9 January 2027**; Papers 1 & 2 at 2 PM to 5 PM, Papers 3 & 4 at 2 PM to 4 PM (IST) | ICAI Examination Dept notification dated 23 Sep 2026 (Important Announcement No. 13-CA (EXAM)/JANUARY/2027) | 17 Oct 2026; re-checked 24 Oct 2026 |
| Exam form window | 3 Nov 2026 to 16 Nov 2026 (late fee till 19 Nov 2026) | same | 17 Oct 2026 |
| Study material applicable (Sep 2026) | All four papers: August 2024 edition, reprint August 2025 onwards, plus RTP for the session | ICAI Board of Studies announcement, 21 Apr 2026 | 17 Oct 2026 |
| Study material applicable (Jan 2027) | Board of Studies announcement of 16 Sep 2026 lists the same edition plus RTP for January 2027 (table partly confirmed; re-check when the January 2027 RTP is published, expected Oct–Nov 2026) | ICAI Board of Studies announcements page | 17 Oct 2026 |
| Syllabus change | ICAI has published Paper 4 material "Relevant for May, 2027 and onward Examinations" (Edition August 2026; chapters renumbered, Determination of National Income is now Ch 5 and Business Cycles Ch 6). Units compared so far (Ch 2 Unit 3, Ch 3 Units 1 and 2) are unchanged. January 2027 still uses the August 2024 edition. Re-verify at each phase start | ICAI Board of Studies, icai.org/post/sm-foundation-p4-may2027 | 30 Oct 2026 |
| Model Test Papers | Board of Studies Model Test Papers booklet (Feb 2025 edition, "relevant for May 2025 and onwards"): 10 papers per subject with answers; used for pattern and weight analysis below | ICAI Board of Studies | 17 Oct 2026 |

Re-check of 24 Oct 2026 (before the mock papers were built): the ICAI Examination Department's January 2027
announcement and the latest Foundation guidance notes found on ICAI's site (the June 2024 edition; no January 2027
edition was found) were read directly. They agree with every figure above; nothing has changed. Where an ICAI page
does not state a figure (the count of 100 questions in Papers 3 and 4, the bar on programmable calculators), the
rows say that it rests on secondary sources.

Attached study materials (official study material modules for all four papers, the model test paper booklet, a
suggested-answers booklet, an RTP, and several third-party notes) were used as private aids to confirm scope,
terminology, standard definitions and difficulty. They are not copied, not committed, and not named in the app.
Some attached files are DRM-protected and were not readable; nothing in this plan depends on them.

### 1.3 Differences between the attached syllabus and the live syllabus

None found. The attached study material is the edition the Board of Studies lists as applicable for January 2027.

### 1.4 Things the board does not publish for Foundation (and how we handle them)

- **Section-wise or chapter-wise mark weightage.** Not published for Foundation. Section 3 derives weights from
  the ten Board model test papers per subject and the May 2025 Paper 3 question paper. Treat them as ranges.
- **Examiners' comments.** Published for Intermediate and Final, not Foundation. The "common mistakes" lists in
  section 4 are built from the model-paper answers (True/False "reasons", working-note conventions) and from
  the structure of distractors in the Board's own MCQs.
- **Study Guidelines (inclusions/exclusions).** None for Foundation at the time of checking. The study material
  edition plus the session RTP define the applicable law and standards. Any amendment in the January 2027 RTP
  must be reflected in the facts module (section 5.6) before release.

---

## 2. Exam pattern per paper (verified from the Board's model test papers and guidance)

### 2.1 Paper 1 Accounting (descriptive, 100 marks, 3 hours)

- Question 1 is compulsory, 20 marks:
  - (a) six **True/False statements with reasons**, 2 marks each = 12 marks;
  - (b) one short theory question, 4 marks;
  - (c) one short practical question, 4 marks.
- Questions 2 to 6: 20 marks each; **answer any four**. Observed sub-part patterns: 10+10, 8+12, 12+8, 15+5,
  10+5+5, 5+5+10. Question 5 often contains an internal "attempt any one" pair of 5-mark parts.
- "Working notes should form part of the answer"; assumptions must be stated as notes.
- Typical topic placement (across 10 model papers): Q2 rectification and bank reconciliation; Q3 and Q4 partnership
  (admission/retirement/death, dissolution) with not-for-profit or incomplete records; Q5 trial balance, closing
  entries or manufacturing account plus company accounts; Q6 final accounts of a sole proprietor (15) plus theory (5).

### 2.2 Paper 2 Business Laws (descriptive, 100 marks, 3 hours)

- Question 1 is compulsory, 20 marks: three parts of 7 + 7 + 6 marks, usually a Contract Act case, a Companies
  Act case, and a Partnership or Sale of Goods question (the 6-mark part is often split 4 + 2 or 3 + 3).
- Questions 2 to 6: 20 marks each (7 + 7 + 6, with 7-mark parts sometimes split 4 + 3); **answer any four**.
- Expected answer form for case questions: **provision (with section) → facts applied → conclusion**, and a
  second limb where the question varies the facts ("what will be your answer if…").

### 2.3 Paper 3 Quantitative Aptitude (objective, 100 marks, 2 hours, −¼ per wrong answer)

- 100 MCQs, four options, 1 mark each. Fixed order: Part A Business Mathematics Q1–40, Part B Logical Reasoning
  Q41–60, Part C Statistics Q61–100.
- Official part weights: Mathematics 40, Logical Reasoning 20, Statistics 40.

### 2.4 Paper 4 Business Economics (objective, 100 marks, 2 hours, −¼ per wrong answer)

- 100 MCQs, four options, 1 mark each. No fixed chapter order; model papers mix chapters freely.

---

## 3. Blueprint for mock papers (marks per unit)

Weights are derived from the Board's ten model test papers per subject (and, for Paper 3, the May 2025 paper).
They are ranges; the mock-paper builder draws within them so papers vary like the real ones.

### 3.1 Paper 1 Accounting (100 marks, student attempts Q1 + 4 of 5)

| Unit | Marks on the paper (range) | Typical slots |
|---|---|---|
| Theoretical framework (Ch 1) | 12–16 | Q1(a) True/False, Q1(b), Q6(b) theory |
| Accounting process: journal, ledger, trial balance, subsidiary books, cash book (Ch 2 U1–5) | 5–10 | Q1(c), Q5(a) trial balance, closing entries |
| Rectification of errors (Ch 2 U6) | 8–12 | Q2(a) |
| Bank reconciliation statement (Ch 3) | 8–12 | Q2(b), Q1(c) |
| Inventories (Ch 4) | 4–8 | Q1(c), 5-mark part |
| Depreciation and amortisation (Ch 5) | 4–10 | Q1(c), 5–10-mark part |
| Bills of exchange and promissory notes (Ch 6) | 4–10 | 5–10-mark part, True/False |
| Final accounts of sole proprietors incl. manufacturing (Ch 7) | 15–20 | Q6(a) 15 marks; Q5(b) manufacturing account 5 |
| Not-for-profit organisations (Ch 8) | 8–12 | Q4(b) |
| Accounts from incomplete records (Ch 9) | 8–12 | Q3(a) |
| Partnership and LLP accounts (Ch 10) | 15–22 | Q3(b), Q4(a) |
| Company accounts (Ch 11) | 10–20 | Q5(c), Q6 |

### 3.2 Paper 2 Business Laws (100 marks, Q1 + 4 of 5)

| Unit | Marks (range) |
|---|---|
| Indian regulatory framework (Ch 1) | 0–6 |
| Indian Contract Act, 1872 (Ch 2) | 28–36 |
| Sale of Goods Act, 1930 (Ch 3) | 13–20 |
| Indian Partnership Act, 1932 (Ch 4) | 13–20 |
| Limited Liability Partnership Act, 2008 (Ch 5) | 5–7 |
| Companies Act, 2013 (Ch 6) | 13–20 |
| Negotiable Instruments Act, 1881 (Ch 7) | 6–7 |

### 3.3 Paper 3 Quantitative Aptitude (100 MCQs)

| Part / chapter | Questions (range) | May 2025 actual |
|---|---|---|
| A1 Ratio, proportion, indices, logarithms | 5–7 | 6 |
| A2 Equations | 2–4 | 2 |
| A3 Linear inequalities | 2–3 | 2 |
| A4 Mathematics of finance | 10–14 | 14 |
| A5 Permutations and combinations | 4–5 | 4 |
| A6 Sequence and series | 3–5 | 4 |
| A7 Sets, relations, functions, limits and continuity | 4–5 | 4 |
| A8 Differential and integral calculus | 4–5 | 4 |
| **Part A total** | **40** | 40 |
| B1 Number series, coding-decoding, odd man out | 5 | 5 |
| B2 Direction tests | 4–5 | 4 |
| B3 Seating arrangements | 5–6 | 6 |
| B4 Blood relations | 5 | 5 |
| **Part B total** | **20** | 20 |
| C1 Statistical description of data and sampling | 7–9 | 9 |
| C2 Measures of central tendency and dispersion | 9–11 | 10 |
| C3 Probability | 6–8 | 7 |
| C4 Theoretical distributions | 4–6 | 4 |
| C5 Correlation and regression | 5–7 | 5 |
| C6 Index numbers | 5–6 | 5 |
| **Part C total** | **40** | 40 |

### 3.4 Paper 4 Business Economics (100 MCQs; estimate from 7 fully parsed model papers, ~11% of items unclassifiable by keyword)

| Chapter | Questions (range) |
|---|---|
| 1 Nature and scope; basic problems and price mechanism | 4–6 |
| 2 Demand and supply (incl. consumer behaviour) | 15–20 |
| 3 Production and cost | 8–10 |
| 4 Price determination in different markets | 9–13 |
| 5 Business cycles | 4–5 |
| 6 Determination of national income | 9–12 |
| 7 Public finance | 12–16 |
| 8 Money market | 9–12 |
| 9 International trade | 10–13 |
| 10 Indian economy | 3–6 (new chapter; weight rising) |

---

## 4. House rules for the subject (every question must obey these)

### 4.1 Common to all papers

1. Currency is Indian rupees, written `₹` with Indian grouping (`₹ 1,20,000`). Amounts in Accounting are whole
   rupees unless the question is about paise. Percentages to two decimals at most; ratios typed as `3:2`.
2. Financial year ends **31 March** unless the question states otherwise; dates are written `1 April 2026`.
3. Names are realistic Indian names of people, firms (`Meera & Co.`, `Arjun Traders`), clubs and companies
   (`Nilgiri Textiles Ltd.`). No gendered pronouns for people; use the name or "the partner", "the drawer".
4. Every convention the answer depends on is **stated in the question** (method, rate, basis, rounding,
   compounding frequency, whether a year has 365 days, whether elasticity is reported as an absolute value).
5. Wrong options are the exact result of a **named mistake**, with a plain-words `why`. The most important
   mistake is always among the options. Never offer as "wrong" something that an ICAI study material edition or
   a widely used book prints as right under a convention the question did not exclude.
6. Nothing from a later topic of the same course is needed to answer. Cross-paper knowledge is not assumed
   (for example, a Paper 1 question does not need Paper 2 law beyond what Paper 1's own material covers).
7. Numbers are believable: capital in lakhs for a trader, thousands for a club subscription, rates between
   5% and 20% for depreciation, goodwill not exceeding about two years' purchase of profits.

### 4.2 Paper 1 Accounting

- **Treatments follow the Accounting Standards for non-corporate entities as taught at Foundation**: inventory at
  lower of cost and net realisable value, cost by FIFO or weighted average (**LIFO is never an acceptable
  method**; it may appear only as a named mistake); depreciation under straight-line or written-down value
  (sum-of-years'-digits and units-of-production appear only where the question introduces them); change in
  method applied prospectively as a change in estimate; intangibles amortised over useful life.
- Pro-rata depreciation by months from the date of purchase or sale; the question states "depreciation is
  charged for the months in use" or "a full year's depreciation in the year of purchase and none in the year of sale".
- Bills: three days of grace are added for a bill "after date" or "after sight"; none for a bill "on demand".
  If the due date falls on a public holiday the bill is due on the preceding business day; the question states
  any holiday it relies on. Interest on renewal and noting charges are stated explicitly.
- Bank reconciliation: the question states whether the starting figure is a cash-book or pass-book balance and
  whether it is a debit (favourable) or credit (overdraft) balance.
- Rectification: the question states whether errors are found before or after preparing final accounts (so
  that nominal-account corrections go through the Profit and Loss Adjustment Account) and whether a Suspense
  Account exists.
- Final accounts of a sole proprietor use the horizontal (T) form taught at Foundation. Company balance sheets
  use Schedule III Division I format where a format is asked.
- Partnership: in the absence of an agreement, the Indian Partnership Act rules apply (equal sharing, no interest
  on capital, 6% p.a. on a partner's loan, no salary); the question states any agreement that overrides them.
  Goodwill on admission is adjusted through the old partners' capital accounts in the sacrificing ratio; on
  retirement or death through the continuing partners in the gaining ratio. Hidden goodwill is computed from the
  incoming partner's capital only when the question says capital is to be in proportion to the share.
- Company accounts: forfeiture and re-issue follow the "at least the amount unpaid" rule for the re-issue price
  of a share originally issued at par or premium; capital reserve is the balance of forfeited shares account on
  re-issued shares only. Redemption of preference shares requires a Capital Redemption Reserve equal to the
  nominal value redeemed out of profits. The need for a Debenture Redemption Reserve and the 15% investment
  depends on the class of company; the question **states the class** (listed/unlisted, NBFC, HFC, AIFI) rather than
  requiring the student to remember the exemption list.
- GST entries use CGST/SGST for intra-state and IGST for inter-state, with the rate stated.
- True/False questions carry 2 marks, matching the exam weight (1 for the verdict, 1 for the reason). The model answer
  shows both, and the `reason` is one precise sentence. In Phase 1 the app auto-marks the verdict only (a correct
  verdict earns both marks) and always shows the model reason in feedback; a self-marked reason step (verdict 1 +
  reason 1) is planned for the Phase 3 mock papers.

### 4.3 Paper 2 Business Laws

- Sections are quoted as in the Act (`Section 2(h)`). Case law is optional; where used, only well-known
  cases taught in the study material.
- Answer form: **provision → application to facts → conclusion**. Step marks: provision (about 40%), application
  (about 40%), conclusion (about 20%). Self-marked long answers follow this scheme.
- Statutory thresholds (small company, small LLP, one person company limits, Section 138 notice periods, cheque
  validity) live in the facts module with effective dates and are stated in the question where the answer depends
  on them.
- Indian Regulatory Framework questions are recognition-level only (which regulator does what).

### 4.4 Paper 3 Quantitative Aptitude

- Logarithms are base 10 unless written `ln` or `log_e`, except in calculus (Q12 to Q14), where plain `log` means base e, as ICAI prints it, and the question says so. Interest is simple unless "compounded" is stated;
  compounding frequency is stated; a year has 12 months and 365 days unless stated. "Approximately" is paired
  with the rounding required.
- Annuity regular (ordinary) is the default; "annuity due" or "beginning of each period" is stated. Present and
  future value factors are shown in working to 4 decimals.
- Standard deviation is the population form (divide by n) as in the study material; "sample" is stated if used.
  Karl Pearson's coefficient uses the deviation or direct formula; Spearman's with the tie correction when ties exist.
- Index numbers are to base 100; the method (Laspeyres, Paasche, Fisher, simple aggregate, simple average of
  relatives, chain) is stated.
- Logical reasoning: people in a row face north unless stated, so "to the right of" means east; "immediate
  neighbour" means adjacent; circular arrangements facing the centre unless stated.
- Mock papers model negative marking and offer "skip" as a choice; the score report shows net score and
  the cost of guessing.

### 4.5 Paper 4 Business Economics

- Price elasticity of demand is reported as a positive number (absolute value) in line with the study material;
  the question states "ignore the sign" where a numeric answer is expected. Arc versus point method is stated.
- Macro identities use the study material's conventions: `NNP_fc = GNP_mp − depreciation − net indirect taxes`;
  the multiplier `k = 1/(1 − MPC) = 1/MPS`; three- and four-sector models with lump-sum tax unless stated.
- Money supply measures M1 to M4 as defined by the Reserve Bank of India; policy rates and reserve ratios are
  **facts with effective dates** and are given in the question when a computation needs them.
- Indian economy items are confined to the study material's narrative (pre-1950, 1950–1991, 1991 onwards,
  NITI Aayog, recent initiatives). Year-specific statistics are not asked as recall; they appear as given data.

---

## 5. Coverage table: courses → units → topics → concepts, generator families, long questions, cases

Notation. Kinds: MCQ, TF (true/false with reason), NUM (numeric), ENTRY (journal/ledger entry), FORMAT
(prepare a statement or account), SET (several items, one answer each), MATCH, ORDER (steps in order), FILL,
CASE (passage with linked parts), LONG (self-marked model answer). Difficulty: E/M/C. "Gen" is the minimum
number of generator templates (≥30 for numerical topics, ≥15 for theory topics). Weight is the exam-mark or
question range from section 3 used to order the work.

### 5.1 Course A: Paper 1 Accounting (24 topics)

| Id | Topic (syllabus line) | Concepts (5–9) | Generator families (kinds) | Gen | Long questions / cases | Weight |
|---|---|---|---|---|---|---|
| A01 | Meaning and scope of accounting; concepts, principles and conventions (Ch 1 U1–2) | definition and process; objectives; users; book-keeping vs accounting; sub-fields; entity, money measurement, going concern, periodicity, cost, accrual, matching, realisation, dual aspect; consistency, conservatism, materiality, full disclosure; fundamental assumptions; qualitative characteristics | identify the concept from a scenario (MCQ); TF with reason; match concept↔example; fill the term; "which concept is violated" | 15 | LONG: distinguish book-keeping/accounting; limitations of financial statements | 12–16 (with A02) |
| A02 | Capital and revenue; contingent assets and liabilities; accounting policies; measurement and estimates; accounting standards (Ch 1 U3–7) | capital vs revenue expenditure and receipts; deferred revenue expenditure; contingent liability vs provision; contingent asset; selection and change of policy; historical cost, current cost, realisable value, present value; estimates vs policies; purpose of standards and who issues them | classify an expenditure/receipt (MCQ, SET of 6 items); TF; valuation base identification; policy vs estimate | 15 | SET: classify 6 items with reasons (Q1(a) style) | — |
| A03 | Journal entries and the accounting equation, including GST (Ch 2 U1) | account, debit and credit; golden rules vs modern classification; accounting equation; compound entries; opening entry; bad debts and recovery; drawings; GST input/output | pass the entry (ENTRY); effect on equation (NUM/MCQ); classify accounts (MATCH); GST intra/inter-state entries | 30 | SET "Journalise the following" 8–10 transactions | 5–10 (A03–A05) |
| A04 | Ledger and trial balance (Ch 2 U2–3) | posting; balancing; trial balance methods; errors a trial balance detects and does not; suspense account; adjusted trial balance | post and balance an account (FORMAT); build a trial balance from balances (FORMAT with given cells); find the missing balance (NUM) | 30 | FORMAT trial balance (5 marks) | — |
| A05 | Subsidiary books and cash book incl. petty cash (Ch 2 U4–5) | purchases, sales, returns books; trade discount vs cash discount; single/double/triple column cash book; contra entries; petty cash imprest; card sales | which book records it (MCQ); record in cash book and find balance (FORMAT); petty cash reimbursement (NUM); trade vs cash discount effects | 30 | FORMAT three-column cash book | — |
| A06 | Rectification of errors (Ch 2 U6) | types of errors (omission, commission, principle, compensating); effect on trial balance; suspense; one-sided vs two-sided; rectification before/after final accounts; P&L adjustment account; effect on profit | rectifying entry (ENTRY); effect on profit (NUM); does it affect the trial balance (MCQ); suspense balance (NUM) | 30 | SET of 8 errors + suspense account; effect-on-profit statement | 8–12 |
| A07 | Bank reconciliation statement (Ch 3) | cash book vs pass book; timing vs error differences; favourable vs overdraft; start from either book; adjusted cash book then BRS; dishonour, direct credits, bank charges | BRS from cash-book balance (FORMAT); from pass-book overdraft (FORMAT); adjusted cash book (FORMAT); single-item direction (MCQ); find the missing figure (NUM) | 30 | FORMAT 8–10 item BRS (10 marks) | 8–12 |
| A08 | Inventories (Ch 4) | cost components; NRV; lower of cost and NRV item-wise; FIFO; weighted average (periodic/perpetual); inventory record systems; physical vs perpetual; inventory taking around year end; abnormal loss | closing inventory FIFO/WAM (NUM); NRV write-down (NUM/SET); adjust physical count to year-end (NUM); cost components (MCQ) | 30 | FORMAT stores ledger (perpetual) | 4–8 |
| A09 | Depreciation and amortisation (Ch 5) | nature and causes; cost, useful life, residual value; SLM; WDV; pro-rata; disposal profit/loss; change in method (prospective); revision of useful life; revaluation; provision for depreciation account; intangibles and amortisation | annual charge SLM/WDV (NUM); asset account with disposal (FORMAT); provision account (FORMAT); change of method (NUM); amortisation (NUM); TF | 35 | FORMAT machinery account over 3 years with disposal (10 marks) | 4–10 |
| A10 | Bills of exchange and promissory notes (Ch 6) | parties; due date and days of grace; discounting, endorsement, collection; dishonour and noting; renewal with interest; retirement with rebate; insolvency and bad debts; accommodation bills; BR/BP books | due date (NUM); entries in drawer/drawee/endorsee books (ENTRY, SET); renewal interest (NUM); accommodation bill sharing (NUM/ENTRY); TF | 30 | SET journal in two parties' books (10 marks) | 4–10 |
| A11 | Final accounts of non-manufacturing entities (Ch 7 U1) | trading, P&L, balance sheet; closing entries; adjustments: closing stock, outstanding/prepaid, accrued/received in advance, depreciation, bad debts and provisions, interest on capital/drawings, goods withdrawn/distributed, abnormal loss; provisions vs reserves; marshalling | gross profit (NUM); effect of one adjustment (MCQ/ENTRY); closing entries (SET); full statements (FORMAT, given cells for printed figures); find missing capital (NUM) | 35 | FORMAT trading, P&L and balance sheet from trial balance with 6–8 adjustments (15 marks) | 15–20 |
| A12 | Final accounts of manufacturing entities (Ch 7 U2) | manufacturing account purpose; raw material consumed; direct expenses; factory overheads; work-in-progress; cost of production transferred; by-products/scrap | cost of production (NUM); manufacturing account (FORMAT); per-unit cost (NUM) | 30 | FORMAT manufacturing account (5 marks) | 5 |
| A13 | Financial statements of not-for-profit organisations (Ch 8) | receipts and payments vs income and expenditure; subscriptions with arrears/advance; consumable stock (sports material, medicines); donations, legacies, entrance fees, life membership; capital fund; special funds; educational institutions | subscription income (NUM); consumable expense (NUM); treatment of a receipt (MCQ); I&E account (FORMAT); balance sheet extracts (FORMAT) | 30 | FORMAT income and expenditure + balance sheet (10 marks) | 8–12 |
| A14 | Accounts from incomplete records (Ch 9) | single entry; statement of affairs; profit by capital comparison; conversion method; total debtors/creditors accounts; cash/bank summary; gross profit ratio to find missing figure | profit by capital comparison (NUM); missing purchases/sales (NUM via control accounts); cost of goods sold from margin (NUM); full final accounts from incomplete data (FORMAT) | 30 | FORMAT final accounts from incomplete records (10 marks) | 8–12 |
| A15 | Partnership basics and profit appropriation; LLP accounts (Ch 10 U1) | partnership vs LLP; deed clauses and default rules; fixed vs fluctuating capital; interest on capital/drawings (product method, average period); salary and commission; P&L appropriation; guarantee of minimum profit; past adjustments | interest on drawings (NUM); appropriation account (FORMAT); guarantee adjustment (NUM); capital accounts both methods (FORMAT); past adjustment single entry (ENTRY) | 30 | FORMAT appropriation + capital accounts (10 marks) | 15–22 (A15–A19) |
| A16 | Goodwill in partnership (Ch 10 U2) | nature; average profit (simple/weighted); super profit; capitalisation of average and super profit; annuity method; adjustments for abnormal items; sacrificing and gaining ratios; treatment on admission, change in ratio, retirement/death | goodwill by each method (NUM); sacrificing/gaining ratio (NUM ratio); adjustment entry (ENTRY); hidden goodwill (NUM) | 30 | SET: value goodwill three ways and pass entries | — |
| A17 | Admission of a partner (Ch 10 U3) | new ratio; revaluation account; reserves and accumulated losses; goodwill brought in cash or not; capital adjustment to new ratio; hidden goodwill; balance sheet after admission | new ratio (NUM); revaluation profit (NUM); capital adjustment (NUM); full admission (FORMAT) | 30 | FORMAT revaluation, capitals, balance sheet (10 marks) | — |
| A18 | Retirement and death of a partner (Ch 10 U4–5) | gaining ratio; revaluation; goodwill; reserves; amount due and settlement (lump sum, loan with interest, instalments); share of profit till death (time or turnover basis); joint and separate life policies; executor's account | gaining ratio (NUM); profit to date of death (NUM); executor's loan schedule (FORMAT); life policy treatments (ENTRY); full retirement (FORMAT) | 30 | FORMAT retirement/death with balance sheet (10 marks) | — |
| A19 | Dissolution of firms and LLPs incl. piecemeal distribution (Ch 10 U6) | realisation account; partners' loans; insolvency of a partner (capital-ratio rule as taught); piecemeal distribution: maximum loss and proportionate capital (surplus capital) methods; LLP winding up | realisation profit (NUM); settlement of accounts order (ORDER); maximum-loss statement (FORMAT); proportionate capital (FORMAT); insolvency deficiency sharing (NUM) | 30 | FORMAT piecemeal distribution (10 marks) | — |
| A20 | Company accounts: introduction; issue, forfeiture and re-issue of shares (Ch 11 U1–2) | company features and types; share capital classes; issue at par/premium; calls in arrears/advance and interest; over-subscription and pro-rata; forfeiture; re-issue and capital reserve; issue for consideration other than cash; Schedule III presentation | entries for issue (ENTRY/SET); pro-rata excess adjustment (NUM); forfeiture and re-issue entries (ENTRY); capital reserve (NUM); balance sheet notes (FORMAT) | 35 | SET journal for issue with forfeiture and re-issue (10–15 marks) | 10–20 (A20–A24) |
| A21 | Issue of debentures (Ch 11 U3) | features; types; issue at par/premium/discount; terms of redemption (six cases); collateral security; consideration other than cash; discount/loss on issue write-off; interest and TDS | entries for each issue-redemption case (ENTRY); loss on issue (NUM); collateral security (ENTRY); interest (NUM) | 30 | SET of six issue cases | — |
| A22 | Bonus issue and rights issue (Ch 11 U4) | sources for bonus; fully vs partly paid-up bonus; sequence of reserves used; rights issue value; theoretical ex-rights price; value of a right | bonus entries (ENTRY); minimum reserves to use (NUM); ex-rights price and value of right (NUM) | 30 | SET bonus + rights (5–10 marks) | — |
| A23 | Redemption of preference shares (Ch 11 U5) | Section 55 conditions; redemption out of profits, fresh issue, or both; CRR; premium on redemption; partly paid shares; minimum fresh issue | CRR amount (NUM); minimum fresh issue (NUM); entries (ENTRY); balance sheet extract (FORMAT) | 30 | SET redemption with fresh issue (10 marks) | — |
| A24 | Redemption of debentures (Ch 11 U6) | methods (lump sum, instalments, conversion); DRR and DRI requirements by class of company; entries on redemption; conversion into shares | DRR required (NUM, class stated); entries (ENTRY); conversion ratio (NUM) | 30 | SET redemption schedule (5–10 marks) | — |

Case stages (Course A): after A07 (BRS + rectification combined case); after A12 (a trader's year: adjustments
chained into final accounts); after A19 (a partnership's life: admission → retirement → dissolution, three stages);
after A24 (a company's capital story: issue → forfeiture → bonus → redemption).

### 5.2 Course L: Paper 2 Business Laws (20 topics)

| Id | Topic | Concepts | Generator families (kinds) | Gen | Long questions / cases | Weight |
|---|---|---|---|---|---|---|
| L01 | Indian regulatory framework (Ch 1) | law and its sources; law-making process; enforcement; judiciary structure; roles of Ministry of Finance, Ministry of Corporate Affairs, SEBI, RBI, IBBI, Ministry of Law and Justice | which regulator (MCQ, MATCH); court hierarchy (ORDER); TF | 15 | LONG short note | 0–6 |
| L02 | Nature of contracts: offer and acceptance (Ch 2 U1) | agreement vs contract; essentials; types of contracts (validity, formation, performance); offer and invitation to offer; general/specific/cross/counter offers; communication and revocation; acceptance rules | classify the situation (MCQ); valid offer? (CASE short); when is communication complete (NUM date/time, MCQ); TF | 20 | CASE 7 marks with variation limb | 28–36 (L02–L10) |
| L03 | Consideration (Ch 2 U2) | definition; essentials; adequacy; past/present/future; privity and exceptions; "no consideration no contract" exceptions | valid consideration? (MCQ/CASE); exception identification; TF | 15 | CASE 4–7 marks | — |
| L04 | Capacity, free consent, legality and void agreements (Ch 2 U3) | minor's agreements and exceptions; unsound mind; disqualified persons; coercion, undue influence, fraud, misrepresentation, mistake; lawful object; agreements expressly void (restraint of trade/marriage/legal proceedings, uncertainty, wager) | identify the vitiating factor (MCQ); voidable or void (CASE); minor's liability for necessaries (CASE); TF | 25 | CASE 7 marks | — |
| L05 | Performance of contract (Ch 2 U4) | who performs; time and place; reciprocal promises; appropriation of payments; discharge modes; novation, rescission, alteration, remission; tender | appropriation of payment (NUM); discharge mode (MCQ); valid tender? (CASE); ORDER of reciprocal promises | 20 | CASE 6–7 marks | — |
| L06 | Breach and remedies (Ch 2 U5) | anticipatory vs actual breach; damages: ordinary, special, exemplary, nominal; liquidated damages vs penalty (s.74); quantum meruit; specific performance; injunction | compute recoverable damages (NUM); remedy identification (MCQ); CASE | 20 | CASE 7 marks | — |
| L07 | Contingent and quasi contracts (Ch 2 U6) | contingent essentials; enforcement rules; wager vs contingent; quasi-contract types (necessaries, payment by interested person, non-gratuitous act, finder of goods, mistake/coercion) | classify (MCQ); enforceable when? (CASE); finder's rights (CASE) | 15 | CASE 4–6 marks | — |
| L08 | Indemnity and guarantee (Ch 2 U7) | definitions and differences; rights of indemnity holder; nature and extent of surety's liability; continuing guarantee and revocation; discharge of surety; rights of surety | surety's liability amount (NUM); is surety discharged? (CASE); indemnity vs guarantee (MATCH) | 20 | CASE 7 marks | — |
| L09 | Bailment and pledge (Ch 2 U8) | essentials; duties and rights of bailor/bailee; gratuitous bailment; finder of goods; lien (particular/general); pledge essentials; pledge by non-owners; pawnee's rights | who bears the loss (CASE); lien type (MCQ); pledge valid? (CASE) | 20 | CASE 6–7 marks | — |
| L10 | Agency (Ch 2 U9) | creation (express, implied, estoppel, necessity, ratification); sub-agent vs substituted agent; duties and rights of agent; principal's liability; undisclosed principal; termination | agency type (MCQ); liability of principal (CASE); termination valid? (CASE) | 20 | CASE 6–7 marks | — |
| L11 | Sale of goods: formation of the contract (Ch 3 U1) | sale vs agreement to sell; goods types; sale vs hire purchase/bailment; price ascertainment; existing/future/contingent goods; perishing of goods (ss. 7, 8) | classify (MCQ); contract void? (CASE); price (NUM) | 15 | CASE 4–7 marks | 13–20 (L11–L14) |
| L12 | Conditions and warranties (Ch 3 U2) | stipulations; condition vs warranty; when condition becomes warranty; implied conditions (title, description, sample, quality/fitness, merchantability); implied warranties; caveat emptor and exceptions | remedy available (CASE); which implied term (MCQ); caveat emptor exception (CASE) | 20 | CASE 7 marks | — |
| L13 | Transfer of ownership and delivery (Ch 3 U3) | passing of property rules (specific, unascertained, approval); risk follows property; nemo dat and exceptions; rules of delivery; instalment deliveries; acceptance | when does property pass (CASE); who bears risk (CASE); exception to nemo dat (MCQ) | 20 | CASE 7 marks | — |
| L14 | Unpaid seller and auction sale (Ch 3 U4) | who is unpaid; rights against goods (lien, stoppage in transit, resale); rights against buyer; auction rules; s.64A tax changes | right available (CASE); stoppage valid? (CASE); price adjustment for tax change (NUM) | 15 | CASE 4–7 marks | — |
| L15 | Partnership: general nature (Ch 4 U1) | definition and elements; partnership vs co-ownership/HUF/company; types of partnership and partners; partnership at will; particular partnership; tests of partnership | is it a partnership (CASE); partner type (MCQ); TF | 15 | CASE 4–6 marks | 13–20 (L15–L17) |
| L16 | Relations of partners (Ch 4 U2) | mutual rights and duties; partnership property; personal profits; implied authority and restrictions; liability to third parties; holding out; minor admitted to benefits (s.30); incoming/outgoing partner; expulsion; competing business | implied authority? (CASE); minor's position (CASE); liability for acts (MCQ); expulsion valid (CASE) | 20 | CASE 7 marks | — |
| L17 | Registration and dissolution (Ch 4 U3) | registration procedure; effects of non-registration (s.69) and exceptions; dissolution of partnership vs firm; modes (agreement, compulsory, contingencies, notice, court); consequences; settlement of accounts (s.48) | can the firm sue? (CASE); mode of dissolution (MCQ); order of settlement (ORDER) | 15 | CASE 6–7 marks | — |
| L18 | Limited Liability Partnership Act, 2008 (Ch 5) | nature and features; partners and designated partners; incorporation steps; name rules and change of name; small LLP; LLP vs partnership vs company | incorporation steps (ORDER); feature identification (MCQ); comparison (MATCH); CASE on name change/small LLP | 15 | LONG 4–7 marks | 5–7 |
| L19 | Companies Act, 2013 (Ch 6) | company features; corporate veil and lifting; classes (private, public, OPC, small, holding/subsidiary/associate, government, foreign, section 8, dormant, listed); share capital types; incorporation; MOA clauses and alteration; doctrine of ultra vires; AOA; constructive notice; indoor management and exceptions | classify the company (CASE with thresholds given); subsidiary chain (CASE); doctrine applicable (MCQ); MOA clause (MATCH); TF | 25 | CASE 7 marks | 13–20 |
| L20 | Negotiable Instruments Act, 1881 (Ch 7) | meaning and characteristics; promissory note, bill, cheque essentials; classification (bearer/order, inland/foreign, demand/time, ambiguous, inchoate); negotiation and endorsement types; holder vs holder in due course; dishonour of cheque (ss.138–142) timelines; presentment; rules of compensation | classify the instrument (MCQ); endorsement type (MATCH); s.138 timeline (NUM dates/CASE); maturity date (NUM) | 20 | CASE 6–7 marks | 6–7 |

Case stages (Course L): after L10 (a single commercial transaction crossing offer, consideration, guarantee and
agency); after L14 (a goods deal from formation to unpaid seller); after L17 (a firm's life); after L20 (a cheque
dishonour story with company and LLP parties).

### 5.3 Course Q: Paper 3 Quantitative Aptitude (26 topics)

| Id | Topic | Concepts | Generator families (all MCQ with NUM/expression answers unless noted) | Gen | Weight (Qs) |
|---|---|---|---|---|---|
| Q01 | Ratio and proportion | ratio basics and operations; duplicate/triplicate; compounded ratio; continued proportion; third/fourth/mean proportional; componendo-dividendo; partnership profit division by capital × time; mixtures | 30 | 3–4 |
| Q02 | Indices and logarithms | laws of indices; surds; exponential equations; log laws; change of base; characteristic and mantissa; solving log equations | 30 | 2–3 |
| Q03 | Equations | linear in one variable; simultaneous (2 and 3 unknowns); word problems; quadratic: roots, nature, sum/product, forming equations; cubic with one known root | 30 | 2–4 |
| Q04 | Linear inequalities | solution sets on a line; graphing constraints; feasible region vertices; objective function optimisation at vertices; word problems | 30 | 2–3 |
| Q05 | Simple and compound interest; effective rate | SI formula and variants; CI with different compounding; effective vs nominal; doubling/tripling; CI − SI difference; depreciation by reducing balance | 35 | 4–5 |
| Q06 | Annuities, present and future value, sinking funds, perpetuity, NPV | ordinary vs due; FV and PV of annuity; sinking fund; perpetuity (incl. growing); PV of single sum; NPV accept/reject | 35 | 5–7 |
| Q07 | Bonds, EMI, returns and CAGR | bond price from coupons and face; amortised loan EMI; nominal vs effective vs real return; CAGR; reducing-balance depreciation; leasing (ICAI Chapter 4 teaches neither flat-rate EMI nor SLM) | 30 | 2–3 |
| Q08 | Permutations | factorial; nPr; arrangements with repetition; restrictions (together, never together, fixed positions); circular; words from letters; digits/numbers formed | 30 | 2–3 |
| Q09 | Combinations | nCr and identities; selections with conditions; committees; geometry counts (lines, triangles, diagonals); at least/at most | 30 | 2 |
| Q10 | Arithmetic and geometric progressions | nth term and sum (AP, GP); means; inserting means; infinite GP; AM ≥ GM; sums of special series (n, n², n³) | 30 | 3–5 |
| Q11 | Sets, relations and functions | set operations and Venn (2 and 3 sets); cardinality; power set; product set; relation types (reflexive, symmetric, transitive, equivalence); function types; domain and range; composition and inverse | 30 | 3–4 |
| Q12 | Limits and continuity | evaluating limits (algebraic, rationalising, standard forms); continuity at a point; piecewise functions | 30 | 1–2 |
| Q13 | Differential calculus and applications | standard derivatives; chain, product, quotient; implicit, parametric, logarithmic differentiation; second order; marginal cost/revenue; maxima and minima in business | 30 | 2–3 |
| Q14 | Integral calculus and applications | standard integrals; substitution; by parts; partial fractions; definite integrals and properties; total from marginal (ICAI Chapter 8 omits consumer and producer surplus) | 30 | 2 |
| Q15 | Number series, coding-decoding, odd man out | difference/ratio/square/cube/alternating/mixed series; letter and number coding; substitution coding; odd one out by property | 30 | 5 |
| Q16 | Direction tests | turns (clockwise/anticlockwise), net displacement; shortest distance (Pythagoras); shadow/sun rules; final facing | 30 | 4–5 |
| Q17 | Seating arrangements | linear facing north/south; two rows; circular facing centre/outward; attribute puzzles (ICAI Chapter 11 is limited to linear and circular arrangements) | 30 | 5–6 |
| Q18 | Blood relations | relation chains; coded relations; pointing statements; family tree construction | 30 | 5 |
| Q19 | Statistical description of data and sampling | primary/secondary data; tabulation parts; diagrams (bar, pie, line); frequency distribution; histogram, polygon, ogive and reading values from them; sampling vs census; errors; sampling types; sample size counts | 30 | 7–9 |
| Q20 | Measures of central tendency | AM (direct, assumed mean, combined, corrected); median and partition values (grouped, ogive); mode (grouped, empirical relation); GM, HM and relations; weighted mean | 35 | 5 |
| Q21 | Measures of dispersion | range; quartile deviation; mean deviation; SD (direct, shortcut, combined, effect of change of origin and scale); coefficient of variation; relations between measures | 35 | 5 |
| Q22 | Probability | classical and axiomatic; addition and multiplication theorems; conditional; independence; Bayes-style two-stage; odds; expectation and variance of a discrete variable | 35 | 6–8 |
| Q23 | Theoretical distributions | binomial (mean, variance, mode, probabilities); Poisson (mean = variance, fitting); normal (properties, standard normal areas with a given table, points of inflexion, quartiles) | 30 | 4–6 |
| Q24 | Correlation | scatter; Karl Pearson (deviation, direct, change of scale); Spearman's rank (with ties); concurrent deviation; properties and coefficient of determination | 30 | 2–4 |
| Q25 | Regression | two lines; coefficients and properties; finding r from bxy, byx; means at intersection; prediction; identifying which line is which | 30 | 2–3 |
| Q26 | Index numbers | price/quantity relatives; simple aggregate and average of relatives; Laspeyres, Paasche, Fisher, Marshall-Edgeworth; time and factor reversal tests; chain indices; shifting and splicing; deflating; BSE SENSEX/NSE basics (MCQ) | 35 | 5–6 |

### 5.4 Course E: Paper 4 Business Economics (23 topics)

| Id | Topic | Concepts | Generator families (MCQ, TF, MATCH, NUM; diagram-reading where marked) | Gen | Weight (Qs) |
|---|---|---|---|---|---|
| E01 | Nature and scope of business economics (Ch 1 U1) | economics vs business economics; micro vs macro; positive vs normative; nature (science/art, normative, pragmatic); scope; decision areas | 15 | 2–3 |
| E02 | Basic problems and price mechanism (Ch 1 U2) | scarcity and choice; central problems; production possibility curve (diagram); capitalist, socialist, mixed economies; price mechanism | 15 | 2–3 |
| E03 | Demand and elasticity (Ch 2 U1) | determinants; demand function; law and exceptions (Giffen, Veblen, conspicuous necessities); movement vs shift; price elasticity (point, arc, total outlay, geometric); income and cross elasticity; advertisement elasticity | 35 (NUM heavy) | 8–10 |
| E04 | Consumer behaviour (Ch 2 U2) | wants; TU and MU; law of diminishing MU; equi-marginal utility; consumer surplus (NUM); indifference curves: properties, MRS, budget line, equilibrium (diagram) | 30 | 4–5 |
| E05 | Supply and market equilibrium (Ch 2 U3) | determinants; law of supply; movements vs shifts; elasticity of supply (NUM, point and arc); equilibrium price and quantity (NUM from linear functions); effects of shifts; social efficiency | 30 | 4–5 |
| E06 | Theory of production (Ch 3 U1) | factors and their rewards; production function; short vs long run; TP, AP, MP relations (NUM, table reading); law of variable proportions stages; returns to scale; isoquants and producer's equilibrium | 30 | 4–5 |
| E07 | Theory of cost (Ch 3 U2) | cost concepts (explicit/implicit, accounting/economic, opportunity, sunk); short-run TC, TFC, TVC, AC, AVC, AFC, MC relations (NUM from tables); long-run AC envelope; economies and diseconomies | 30 | 4–5 |
| E08 | Markets, revenue concepts and price determination (Ch 4 U1–2) | market meaning and classification; features of each structure; TR, AR, MR and elasticity relation (NUM); equilibrium price; effects of simultaneous shifts | 30 | 3–4 |
| E09 | Perfect competition (Ch 4 U3 part) | features; price taker; firm's short-run equilibrium; shut-down point; long-run equilibrium; supply curve of the firm | 25 | 2–3 |
| E10 | Monopoly (Ch 4 U3 part) | sources; equilibrium (MR = MC, NUM); price discrimination degrees; monopoly vs perfect competition; dead-weight loss | 25 | 2–3 |
| E11 | Monopolistic competition and oligopoly (Ch 4 U3 part) | product differentiation; selling costs; excess capacity; group equilibrium; oligopoly features; kinked demand; collusion and cartels; price leadership; game theory basics (prisoner's dilemma, dominant strategy, Nash) | 25 | 2–3 |
| E12 | Business cycles (Ch 5) | phases; features; causes (internal, external); indicators (leading, lagging, coincident); relevance for business decisions | 15 | 4–5 |
| E13 | National income accounting (Ch 6 U1) | concepts (GDP, GNP, NDP, NNP at MP/FC/basic prices, NI, PI, DI); methods (product/value-added, income, expenditure) with NUM; real vs nominal and deflator; measurement in India; GDP and welfare; limitations | 35 | 5–6 |
| E14 | Keynesian determination of national income (Ch 6 U2) | circular flow; consumption and saving functions (MPC, APC, MPS); investment; two-sector equilibrium (NUM); multiplier (NUM); three-sector with taxes and government; four-sector with trade; leakages and injections | 35 | 4–6 |
| E15 | Fiscal functions and market failure (Ch 7 U1–2) | allocation, redistribution, stabilisation; centre and state finance; market failure causes; public goods, externalities, merit/demerit goods, information failure; Pigouvian taxes and subsidies; price controls | 25 | 6–8 |
| E16 | Budget, public debt and fiscal policy (Ch 7 U3–4) | budget process; revenue vs capital receipts/expenditure; deficits (revenue, fiscal, primary; NUM); public debt management; fiscal policy objectives, types, instruments; automatic stabilisers; crowding out; FRBM | 30 | 6–8 |
| E17 | Demand for money (Ch 8 U1) | functions of money; demand motives; classical (Fisher, Cambridge; NUM); Keynesian liquidity preference; post-Keynesian (Baumol, Tobin, Friedman) | 20 | 3–4 |
| E18 | Money supply and monetary policy (Ch 8 U2–3) | sources; measures M1–M4; determinants; high-powered money and money multiplier (NUM); cryptocurrency and CBDC terms; monetary policy framework, instruments (repo, reverse repo, CRR, SLR, OMO, MSF), MPC and inflation targeting; transmission | 30 | 6–8 |
| E19 | Trade theories and trade policy instruments (Ch 9 U1–2) | mercantilism; absolute and comparative advantage (NUM); Heckscher-Ohlin; new trade theory and intra-industry trade; tariffs (types, effects, NUM); non-tariff measures; export measures | 30 | 4–5 |
| E20 | Trade negotiations (Ch 9 U3) | RTAs taxonomy; GATT; Uruguay Round; WTO structure, principles, agreements; Doha; G20 | 15 | 2 |
| E21 | Exchange rates (Ch 9 U4) | regimes; nominal vs real (NUM); forex market; determination; appreciation/depreciation vs revaluation/devaluation; effects on the domestic economy | 25 | 2–3 |
| E22 | International capital movements (Ch 9 U5) | types of foreign capital; FDI vs FPI; reasons, modes, benefits, problems; FDI in India (routes stated as facts); overseas direct investment | 15 | 2 |
| E23 | Indian economy (Ch 10) | pre-1950 (ancient thought, colonial impact); 1950–1991 (planning, mixed economy, licensing); 1991 reforms (LPG) and after; growth record; NITI Aayog; recent initiatives and current structure | 20 | 3–6 |

---

## 6. Domain engine: what pure code must compute

- **Accounting ledger engine**: double-entry journal, posting, balancing, trial balance; adjustments → trading,
  P&L, balance sheet; manufacturing account; income and expenditure from receipts and payments; control-account
  reconstruction for incomplete records; bank reconciliation differences; rectification effects on profit;
  depreciation schedules (SLM, WDV, pro-rata, disposal, change of method); inventory valuation (FIFO, WAM,
  NRV); bills due-date calendar; partnership appropriation, goodwill methods, admission/retirement/death
  settlement, dissolution and piecemeal distribution; share issue, forfeiture, re-issue, bonus, rights,
  redemption of preference shares and debentures (CRR, DRR by class).
- **Finance maths**: SI/CI, effective rate, annuities (regular/due), PV/FV, sinking fund, perpetuity, NPV, bonds,
  EMI, CAGR, depreciation.
- **Algebra and counting**: ratios, indices/logs, equation solving (exact rational arithmetic), inequalities and
  vertex optimisation, nPr/nCr, progressions, set algebra, function properties, limits and derivatives/integrals
  of polynomial and standard forms (symbolic for the covered classes).
- **Logical reasoning engines**: series generators with verified rules, coding schemes, direction-walk simulator,
  seating-constraint solver (brute force over small permutations), family-tree builder.
- **Statistics**: frequency tables, cumulative distributions and ogive reads, mean/median/mode/partition values,
  dispersion measures, probability with exact fractions, binomial/Poisson/normal (with a fixed Z-table), Pearson,
  Spearman with ties, regression lines, index-number formulas and tests.
- **Economics**: linear demand/supply equilibrium, elasticities (point/arc), TU/MU tables, TP/AP/MP and cost
  schedules, revenue relations, monopoly equilibrium, national income aggregates, Keynesian multipliers and
  equilibrium, deficits, money multiplier, comparative advantage, tariff effects, real exchange rate.
- **Law facts**: a typed table of statutory thresholds, time limits and definitions with effective dates and the
  session they apply to (section 5.6).

### 5.6 Versioned facts module (with effective dates; tested)

Examples of entries: small company thresholds; OPC conversion rules; small LLP thresholds; Section 138 notice
and payment periods; cheque validity; partnership default interest rate on loans (6%); DRR/DRI rules by class
of company; GST rate examples used in questions; RBI policy rates and reserve ratios as illustrative data;
Indian economy milestone dates. Each entry: value, effective date, source organisation, "applies to session".

---

## 7. Order of work (highest exam weight first, breadth before depth)

Phase 1 model topics: **A09 Depreciation and amortisation** (descriptive-paper kinds: NUM, ENTRY, FORMAT, TF,
LONG) and **Q05 Simple and compound interest** (objective-paper kinds with negative-marking timer). Together they
exercise every question kind the four courses need except CASE and the law-style LONG, which Phase 2 adds with L02.

Phase 2 batches (each batch: author → examiner → merge → ship):

| Batch | Topics | Why |
|---|---|---|
| 1 | A11 A15 A17 A18 A07 A06 | Accounting's heaviest slots (final accounts, partnership, Q2 pair) |
| 2 | Q06 Q20 Q21 Q22 Q19 Q26 | QA's heaviest chapters (finance, statistics core) |
| 3 | L02 L04 L06 L08 L19 L12 L13 | Laws' Contract Act core plus Companies and SOGA cases |
| 4 | E03 E15 E16 E13 E14 E18 | Economics' heaviest chapters |
| 5 | A13 A14 A20 A01 A02 A10 A08 | Accounting middle weight |
| 6 | Q01 Q10 Q11 Q15 Q16 Q17 Q18 Q23 Q24 Q25 | QA remaining high-frequency |
| 7 | L16 L17 L10 L09 L05 L03 L11 L14 L15 L18 L20 L01 L07 | Laws remaining |
| 8 | E05 E06 E07 E08 E09 E10 E11 E19 E04 E12 E21 E17 E01 E02 E20 E22 E23 | Economics remaining |
| 9 | A03 A04 A05 A12 A16 A19 A21 A22 A23 A24 Q02 Q03 Q04 Q07 Q08 Q09 Q12 Q13 Q14 | Remaining syllabus lines |

Exit for Phase 2: every row in section 5 has at least a lesson, cards, hand-written questions, generators at each
difficulty, and a ladder; counts recorded in section 8.

---

## 8. Counts per topic (kept current by `content:report`)

| Topic | Concepts | Cards | Hand-written | Generators E/M/C | Levels | Examiner verdict |
|---|---|---|---|---|---|---|
| A09 Depreciation and amortisation | 7 | 14 | 12 | 17 / 14 / 8 (39 templates: 15 numeric, 6 true/false, 5 MCQ, 6 entry, 3 format, 1 set, 3 long) | 11 | sound after corrections (Phase 1) |
| Q05 Simple and compound interest | 7 | 12 | 10 | 14 / 15 / 6 (35 templates, all MCQ) | 10 | sound after corrections (Phase 1) |

---

## 9. Unresolved content decisions (owner or examiner to rule)

1. **Which sitting the first learners target.** January 2027 is 11 weeks away; May 2027 allows full breadth
   before the exam. The order of work above assumes breadth across all four papers; if the first learners sit in
   January 2027, Phase 2 batches 1–4 are the minimum before December.
2. **Negative-marking strategy content.** Whether the mock score report should recommend a personal "attempt
   threshold" (confidence-based skipping). Proposed: yes, as information only.
3. **Elasticity sign convention** in Economics numeric answers: proposed absolute value with the convention stated
   in every question (matches the study material).
4. **Standard deviation denominator**: proposed population form (n) by default, as the study material does.
5. **DRR class statement**: every debenture-redemption question states the company's class rather than testing
   recall of the exemption list. Proposed: yes (Phase 1 house rule).

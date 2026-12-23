# Three levels: the whole CA course in one app

Asked for by the owner on 23 December 2026: use the Intermediate and Final books as reference, extend the app to every paper of all
three exams, and add a path, cross-reference sheets and links, so that the app is a one-stop place for the whole course.

## What was decided

| Question | Decision |
|---|---|
| Which exams | Written for May 2027. Law and standards in force: [law-in-force.md](law-in-force.md). Route, dates and exam pattern: [route-facts.md](route-facts.md) |
| Papers | Intermediate 1, 2, 3A, 3B, 4, 5, 6A, 6B and Final 1 to 6; 247 new topics beside Foundation's 93 |
| Depth | A **guide** per topic: lesson, 15 or more cards, 14 or more questions, two or more case scenarios, two or more long answers with marking steps ([how to write one](../../authoring-guides.md)). Fresh figures where the topic has sums |
| Order of study | [study-path.json](study-path.json): order of topics, prerequisites, and one-idea-three-levels threads |
| Quality | Each topic is written, checked by machine (`scripts/check-guide.ts`), then examined by an independent reader who works every question. Open doubts: [examiner-notes.md](examiner-notes.md) |
| Mocks | Timed mocks stay with the objective Foundation papers. Intermediate and Final practise through case scenarios and long answers |
| Sources | Official books read privately as reference for facts and scope. No text is copied; no book, author or publisher is named |

## Recheck before a later exam

The applicability list for each exam, bank provisioning in U12 (expected credit loss from 1 April 2027), the Corporate Laws (Amendment) Bill, the finance act of the year, GST rates and notifications, and
the exam dates in `src/content/exams.ts` and `src/content/path/route.ts`.

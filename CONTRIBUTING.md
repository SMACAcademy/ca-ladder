# Contributing

Thank you for helping make Foundation Ladder accurate. The most valuable help is reporting and fixing mistakes in the
content, with evidence.

## Report a mistake (no coding needed)

Open an issue with the **Report a mistake** form:
<https://github.com/SMACAcademy/ca-foundation-ladder/issues/new?template=content-error.yml>.
In the app, the "Report a mistake" link under an answered question opens this form with the question's id filled in.

Please give:

- **where:** the paper and topic, and the question id (it looks like `gen:A09.slm-annual:1:42`) or the lesson or card;
- **what is wrong:** quote the text or figure that is wrong;
- **what it should be:** the corrected answer or wording;
- **evidence:** the source that supports it, precisely: the Act and section, the rule or notification and its date, or
  the official study material with chapter, unit and page. "I think" is a start, a citation is what gets it merged.

## Fix it yourself (pull request)

1. Fork the repository and create a branch, for example `fix/A09-slm-rounding`.
2. Install and run the checks:

   ```bash
   npm ci
   npm run check:core
   ```

3. Make the change. Content lives in `src/content/<paper>/<topic>.pack.ts` (lessons, cards, hand-written questions) and
   `src/generators/<paper>/` (generated questions). The authoring guide is [docs/authoring-questions.md](docs/authoring-questions.md).
   - Changing a released question template: raise its `version`, then run `npm run content:hash`.
   - Every wrong option must be a real, named mistake with its exact value; a question must have one defensible answer.
   - Write in your own words: never copy text, examples or figures from any book or study material.
4. Run `npm run check:core` again, and `npm run test:e2e:static` if you changed a screen.
5. Open a pull request. The template asks for the evidence; fill it in. CI runs every test on your pull request.

A maintainer reviews the evidence and the change. When both hold up, it is merged and released in the next deploy.

## Licences

By contributing you agree that your code is released under the MIT licence ([LICENSE](LICENSE)) and your content under
CC BY-NC-SA 4.0 ([LICENSE-CONTENT.md](LICENSE-CONTENT.md)). Read the [disclaimer](DISCLAIMER.md) too.

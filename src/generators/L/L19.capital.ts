/**
 * L19 share capital (c6): the categories of capital (authorised, issued, subscribed, called-up and
 * paid-up) and the kinds of share capital. Figures are printed in the prompt; verify reads them back
 * and works the answer out again.
 */
import type { CommonError, McqQuestion, TfQuestion } from '@/content/types';
import { rich, table } from '@/content/rich';
import { formatRupees } from '@/engine/math/money';
import type { Template } from '../api';
import { ACT, COMPANIES, bankTf, err, mcqBody, mcqOk, meta, pickTwo, type Body, type TfEntry } from './L19.shared';

const FACE = 10;
const digitsOf = (s: string | undefined) => Number((s ?? '').replace(/[^\d]/g, ''));
const shares = (n: number) => new Intl.NumberFormat('en-IN').format(n);

type Category = 'authorised' | 'issued' | 'subscribed' | 'called-up';
const CATEGORIES: Category[] = ['authorised', 'issued', 'subscribed', 'called-up'];

const MEANING: Record<Category, string> = {
  authorised: 'the most share capital the memorandum allows the company to issue',
  issued: 'the part of the authorised capital offered for subscription',
  subscribed: 'the part of the issued capital that members have taken up',
  'called-up': 'the part of the subscribed capital the company has called for payment',
};

/** The wrong category whose figure is the likeliest slip for each category asked. */
const KEY_SLIP: Record<Category, Category> = { authorised: 'issued', issued: 'subscribed', subscribed: 'called-up', 'called-up': 'subscribed' };

export const mcqCapitalCategoryTemplate: Template<McqQuestion> = {
  ...meta('L19.mcq-capital-category', 'c6', 'mcq', 'easy', 1),
  generate(rng): Body<McqQuestion> | null {
    const [co] = pickTwo(rng, COMPANIES);
    const authorised = rng.pick([500000, 1000000, 2000000, 2500000]);
    const issued = authorised * rng.pick([0.4, 0.5, 0.6, 0.8]);
    const subscribed = issued * rng.pick([0.75, 0.8, 0.9]);
    const call = rng.pick([4, 5, 6, 7, 8]);
    const figures: Record<Category, number> = { authorised: authorised * FACE, issued: issued * FACE, subscribed: subscribed * FACE, 'called-up': subscribed * call };
    if (new Set(Object.values(figures)).size !== 4 || !Number.isInteger(subscribed)) return null;
    const ask = rng.pick(CATEGORIES);
    const errors: CommonError<string>[] = CATEGORIES.filter((c) => c !== ask).map((c) =>
      err(formatRupees(figures[c]), `Gave the ${c} capital.`, `${formatRupees(figures[c])} is the ${c} capital: ${MEANING[c]}.`, c === KEY_SLIP[ask] ? true : undefined),
    );
    return mcqBody(rng, {
      prompt: rich(`The facts about the share capital of ${co} Limited are given below. All shares are equity shares of ${formatRupees(FACE)} each; ${formatRupees(call)} per share has been called so far, and every call made has been paid. What is the ${ask} capital of ${co} Limited?`, [
        table(
          ['Particulars', 'Number of shares'],
          [
            ['Shares the memorandum allows', shares(authorised)],
            ['Shares offered to the public', shares(issued)],
            ['Shares applied for and allotted', shares(subscribed)],
          ],
        ),
      ]),
      conventions: [ACT],
      hints: ['Authorised, issued, subscribed, called-up: each is a part of the one before it.', 'Called-up capital is the amount called per share times the shares subscribed.'],
      working: [{ title: 'Find the figure', text: ask === 'called-up' ? `${shares(subscribed)} x ${formatRupees(call)} = ${formatRupees(figures[ask])}` : `${shares(ask === 'authorised' ? authorised : ask === 'issued' ? issued : subscribed)} x ${formatRupees(FACE)} = ${formatRupees(figures[ask])}` }],
      explanation: `The ${ask} capital is ${MEANING[ask]}: ${formatRupees(figures[ask])}.`,
      correct: formatRupees(figures[ask]),
      errors,
    });
  },
  verify(q) {
    const ask = /What is the (authorised|issued|subscribed|called-up) capital/.exec(q.prompt.text)?.[1];
    const call = digitsOf(/; (₹ [\d,]+) per share has been called/.exec(q.prompt.text)?.[1]);
    const rows = q.prompt.tables?.[0]?.rows ?? [];
    const n = rows.map((r) => digitsOf(r[1]));
    const [a, i, s] = n;
    if (ask === undefined || a === undefined || i === undefined || s === undefined || !(a >= i && i >= s)) return false;
    const value = { authorised: a * FACE, issued: i * FACE, subscribed: s * FACE, 'called-up': s * call }[ask];
    return value !== undefined && mcqOk(q, formatRupees(value));
  },
};

export const mcqPaidUpCapitalTemplate: Template<McqQuestion> = {
  ...meta('L19.mcq-paid-up-capital', 'c6', 'mcq', 'medium', 1),
  generate(rng): Body<McqQuestion> | null {
    const [co] = pickTwo(rng, COMPANIES);
    const subscribed = rng.step(100000, 800000, 50000);
    const premium = rng.pick([0, 2, 3, 5]);
    const called = rng.pick([6, 7, 8, 10]);
    const lastCall = rng.pick([2, 3]);
    const defaulted = rng.step(1000, 9000, 500);
    const calledUp = subscribed * called;
    const paidUp = calledUp - defaulted * lastCall;
    const errors: CommonError<string>[] = [
      err(formatRupees(calledUp), 'Ignored the calls in arrear.', 'Paid-up capital counts only the amount actually received on the shares; the unpaid call must be left out.', true),
      err(formatRupees(subscribed * (called - lastCall)), 'Treated the last call as unpaid on every share.', `Only the holders of ${shares(defaulted)} shares failed to pay the last call.`),
      err(formatRupees(subscribed * FACE), 'Gave the subscribed capital.', 'Subscribed capital is the face value of the shares taken up, whether called or not.'),
    ];
    if (premium > 0) {
      errors.push(err(formatRupees(paidUp + subscribed * premium), 'Added the securities premium.', 'Section 2(64) leaves out of paid-up capital any amount received other than as paid-up on the shares, such as premium.'));
    }
    const premiumCell = premium === 0 ? 'None' : `${formatRupees(premium)} per share, received in full on application`;
    return mcqBody(rng, {
      prompt: rich(`The facts about the equity shares of ${co} Limited are given below. What is its paid-up share capital?`, [
        table(
          ['Particulars', 'Details'],
          [
            ['Shares subscribed and allotted', `${shares(subscribed)} shares of ${formatRupees(FACE)} each`],
            ['Securities premium', premiumCell],
            ['Amount called per share, excluding premium', formatRupees(called)],
            ['Calls not paid', `Holders of ${shares(defaulted)} shares have not paid the last call of ${formatRupees(lastCall)} per share`],
          ],
        ),
      ]),
      conventions: [ACT, 'Every other amount called has been received in full.'],
      hints: ['Start from the called-up capital: amount called per share times the shares subscribed.', 'Take out what has not been received, and leave out any premium.'],
      working: [{ title: 'Paid-up capital', text: `${shares(subscribed)} x ${formatRupees(called)} - ${shares(defaulted)} x ${formatRupees(lastCall)} = ${formatRupees(paidUp)}` }],
      explanation: `Paid-up capital is the amount received as paid-up on the shares issued: called-up capital ${formatRupees(calledUp)} less calls in arrear ${formatRupees(defaulted * lastCall)} = ${formatRupees(paidUp)}; premium is not part of it.`,
      correct: formatRupees(paidUp),
      errors,
    });
  },
  verify(q) {
    const rows = q.prompt.tables?.[0]?.rows ?? [];
    const subscribed = digitsOf(/^([\d,]+) shares/.exec(rows[0]?.[1] ?? '')?.[1]);
    const called = digitsOf(rows[2]?.[1]);
    const m = /Holders of ([\d,]+) shares have not paid the last call of (₹ [\d,]+)/.exec(rows[3]?.[1] ?? '');
    if (m === null || !(subscribed > 0) || !(called > 0)) return false;
    const unpaidPerShare = digitsOf(m[2]);
    // Received = what each paying share has paid plus what each defaulting share has paid.
    const defaulted = digitsOf(m[1]);
    const received = (subscribed - defaulted) * called + defaulted * (called - unpaidPerShare);
    return mcqOk(q, formatRupees(received));
  },
};

const CAPITAL_STATEMENTS: TfEntry[] = [
  {
    id: 'preference',
    text: 'Preference shares carry a preferential right to dividend at a fixed amount or rate and to repayment of capital in a winding up.',
    answer: true,
    reason: 'Section 43 describes preference share capital as carrying both preferential rights: to a fixed dividend and to repayment of capital in a winding up.',
    mistake: 'Thought preference shares carry only a preference in dividend.',
    why: 'Both preferences, dividend and return of capital, define preference shares.',
  },
  {
    id: 'equity-preference',
    text: 'Equity share capital is share capital that carries a preferential right to dividend.',
    answer: false,
    reason: 'Section 43 defines equity share capital as all share capital that is not preference share capital.',
    mistake: 'Mixed up equity and preference shares.',
    why: 'The preferential right belongs to preference shares; equity shares carry none.',
  },
  {
    id: 'differential',
    text: 'A company may issue equity shares with differential rights as to dividend, voting or otherwise, in accordance with the rules.',
    answer: true,
    reason: 'Section 43 recognises equity share capital with voting rights and equity share capital with differential rights as to dividend, voting or otherwise, as the rules allow.',
    mistake: 'Thought every equity share must carry identical rights.',
    why: 'The Act permits equity shares with differential rights under the rules.',
  },
  {
    id: 'premium-paid-up',
    text: 'The paid-up share capital of {co} Limited includes the securities premium it has received on its shares.',
    answer: false,
    reason: 'Section 2(64) counts only the amount received as paid-up on the shares, and leaves out any other amount such as premium.',
    mistake: 'Added premium to paid-up capital.',
    why: 'Premium is a separate reserve, not paid-up share capital.',
  },
  {
    id: 'authorised',
    text: 'Authorised capital is the most share capital a company is authorised by its memorandum to issue.',
    answer: true,
    reason: 'Section 2(8) defines authorised or nominal capital as the capital authorised by the memorandum to be the maximum amount of share capital.',
    mistake: 'Confused authorised capital with issued capital.',
    why: 'Authorised capital is a ceiling; issued capital is what is actually offered.',
  },
  {
    id: 'beyond-authorised',
    text: 'The board of {co} Limited may issue shares beyond its authorised capital without first altering the memorandum.',
    answer: false,
    reason: 'Shares cannot be issued beyond the authorised capital; the company must first increase it by altering its memorandum in general meeting under Section 61.',
    mistake: 'Thought the board can exceed the authorised capital.',
    why: 'Authorised capital is a limit that only the members can raise.',
  },
  {
    id: 'called-up',
    text: 'Called-up capital is the part of the subscribed capital that the company has called for payment.',
    answer: true,
    reason: 'Section 2(15) defines called-up capital as the part of the capital that has been called for payment.',
    mistake: 'Confused called-up capital with paid-up capital.',
    why: 'Called-up is what has been asked for; paid-up is what has been received.',
  },
  {
    id: 'subscribed-more',
    text: 'The subscribed capital of {co} Limited can be more than its issued capital.',
    answer: false,
    reason: 'Subscribed capital is the part of the issued capital that members have taken up, so it can never exceed the issued capital.',
    mistake: 'Took applications received as subscribed capital.',
    why: 'Shares can be allotted only out of those issued; excess applications are refused or scaled down.',
  },
];

const CAPITAL_VERDICTS: Record<string, boolean> = {
  preference: true,
  'equity-preference': false,
  differential: true,
  'premium-paid-up': false,
  authorised: true,
  'beyond-authorised': false,
  'called-up': true,
  'subscribed-more': false,
};

export const tfShareCapitalTemplate: Template<TfQuestion> = bankTf({
  id: 'L19.tf-share-capital',
  conceptId: 'c6',
  difficulty: 'easy',
  entries: CAPITAL_STATEMENTS,
  key: CAPITAL_VERDICTS,
  hints: ['Authorised, issued, subscribed, called-up and paid-up capital each sit inside the one before.', 'Share capital is of two kinds: equity and preference.'],
});

export const capitalTemplates: Template[] = [mcqCapitalCategoryTemplate, mcqPaidUpCapitalTemplate, tfShareCapitalTemplate];

/**
 * E20 the WTO: its bodies (c5), non-discrimination (c6), and predictability, fair competition and
 * development (c7). The bound-rate template uses invented rates for an unnamed country, never a real
 * commitment. No membership or trade-share figure appears: those change, and the facts module holds
 * none.
 */
import type { McqQuestion } from '@/content/types';
import type { Template } from '../api';
import { categoryTemplate, fixedMcqTemplate, termTemplate } from './E01.shared';
import type { Category, FixedMcq, Term } from './E01.shared';
import { answerText, err, mcqMeta, own, textMcq, withRetries, type McqBody } from './E20.shared';

export const MINISTERIAL = 'Ministerial Conference';
export const GENERAL = 'General Council';
export const DSB = 'Dispute Settlement Body';
export const TPRB = 'Trade Policy Review Body';
export const GOODS = 'Goods Council';
export const SERVICES = 'Services Council';
export const TRIPS_C = 'TRIPS Council';
export const SECRETARIAT = 'Secretariat';

// ---------------------------------------------------------------- c5 easy: the bodies by name

/**
 * The Dispute Settlement Body and the Trade Policy Review Body are the General Council under other
 * names, so each would be a second defensible answer beside it here. They are tested by scene only,
 * where the General Council is barred as an option.
 */
export const BODY_TERMS: Term[] = [
  { term: MINISTERIAL, definition: 'The top decision-making body, which meets at least once every two years and can decide all matters under any multilateral trade agreement.', confused: GENERAL },
  { term: GENERAL, definition: 'The body at the next level down, which meets several times a year at the Geneva headquarters and also sits to review trade policies and to settle disputes.', confused: MINISTERIAL },
  { term: GOODS, definition: 'The council that oversees the agreements on trade in goods and reports to the General Council.', confused: SERVICES },
  { term: SERVICES, definition: 'The council that oversees the agreement on trade in services and reports to the General Council.', confused: GOODS },
  { term: TRIPS_C, definition: 'The council that oversees the agreement on intellectual property and reports to the General Council.', confused: SERVICES },
  { term: SECRETARIAT, definition: 'The staff in Geneva, headed by a Director General, who support the WTO’s activities.', confused: GENERAL },
];

export const bodyTermTemplate = own(
  termTemplate({
    name: 'wto-body-by-name',
    conceptId: 'c5',
    difficulty: 'easy',
    terms: BODY_TERMS,
    noun: 'WTO body',
    version: 2,
    hint: 'Three tiers: the Ministerial Conference, then the General Council, then the three councils for goods, services and intellectual property.',
  }),
);

// ---------------------------------------------------------------- c5 medium: which body handles this

export const BODY_SCENES: Category[] = [
  {
    name: MINISTERIAL,
    meaning: 'The top decision-making body, meeting at least once every two years.',
    confused: GENERAL,
    scenes: ['Trade ministers of all members gather at their two-yearly meeting and take a decision on a matter under a multilateral agreement.'],
  },
  {
    name: GENERAL,
    meaning: 'The next tier, meeting several times a year at the Geneva headquarters.',
    confused: MINISTERIAL,
    scenes: ['Between meetings of ministers, members’ representatives meet in Geneva, as they do several times a year, to carry on the regular work of the organisation. The three specialised councils report to this body.'],
  },
  {
    name: DSB,
    meaning: 'The General Council meeting to deal with trade disputes.',
    confused: TPRB,
    scenes: ['Country K says that Country L’s new import rule breaks a WTO agreement and takes the complaint to the WTO for a ruling.'],
    alsoFits: [GENERAL],
  },
  {
    name: TPRB,
    meaning: 'The General Council meeting to examine members’ trade policies.',
    confused: DSB,
    scenes: ['In a routine exercise, with no complaint from anyone, members examine one member’s trade policies and practices.'],
    alsoFits: [GENERAL],
  },
  {
    name: GOODS,
    meaning: 'The council that oversees the agreements on trade in goods.',
    confused: SERVICES,
    scenes: ['Committees on agriculture and on market access for merchandise report on how the agreements in their area are being carried out.'],
  },
  {
    name: SERVICES,
    meaning: 'The council that oversees the agreement on trade in services.',
    confused: TRIPS_C,
    scenes: ['A specialised council meets to check how commitments on banking and telecommunications are being carried out.'],
  },
  {
    name: TRIPS_C,
    meaning: 'The council that oversees the agreement on intellectual property.',
    confused: GOODS,
    scenes: ['A specialised council meets to check how rules on patents and copyright are being carried out.'],
  },
  {
    name: SECRETARIAT,
    meaning: 'The staff in Geneva, headed by the Director General.',
    confused: GENERAL,
    scenes: ['WTO staff in Geneva, under the Director General, run a training programme on trade policy for officials of developing countries.'],
  },
];

export const bodySceneTemplate = own(
  categoryTemplate({
    name: 'wto-body-from-scene',
    conceptId: 'c5',
    difficulty: 'medium',
    categories: BODY_SCENES,
    version: 2,
    ask: 'Which WTO body is at work here?',
    hint: 'Ask whether the scene shows a decision by ministers, regular business, a dispute, a policy review, one specialised area, or the staff.',
  }),
);

// ---------------------------------------------------------------- c6 medium: breach or not

export const BREACH_MFN = 'A breach of most-favoured-nation treatment';
export const BREACH_NT = 'A breach of national treatment';
export const OK_DUTY = 'No breach: an ordinary customs duty at the border';
export const OK_FTA = 'No breach: a permitted free-trade agreement';

export const TREATMENT_SCENES: Category[] = [
  {
    name: BREACH_MFN,
    meaning: 'A favour given to one member must be given to all, unless an exception applies.',
    confused: OK_FTA,
    scenes: [
      'Country R cuts its duty on bicycles from Country S and keeps a higher duty on the same bicycles from every other WTO member. No trade agreement or special scheme is involved.',
      'Country T opens its market in a good to one WTO member only, because of friendly relations, under no agreement or exception.',
    ],
  },
  {
    name: BREACH_NT,
    meaning: 'Once inside the market, imported and local items must be treated equally.',
    confused: OK_DUTY,
    scenes: [
      'After clearing customs, imported soap pays a higher sales tax than the same soap made locally.',
      'Foreign trademarks must go through a costlier registration than local trademarks, in the same market.',
    ],
  },
  {
    name: OK_DUTY,
    meaning: 'A customs duty is charged before the good enters the market, so national treatment is not touched.',
    confused: BREACH_NT,
    scenes: [
      'Country U charges all WTO members the same customs duty on pens, within its bound rate. Pens made in Country U pay no such duty. Inside the market, both pay the same sales tax.',
      'Local cement makers pay no customs duty, while imported cement pays one at the port, at the same rate for all members and within the bound rate. After that, the two are taxed alike.',
    ],
  },
  {
    name: OK_FTA,
    meaning: 'Countries may trade duty-free within a group, under strict conditions, while charging others more.',
    confused: BREACH_MFN,
    scenes: ['Members of a free-trade area that meets the WTO’s conditions trade duty-free with one another, and charge all other members the ordinary duty.'],
  },
];

export const treatmentSceneTemplate = own(
  categoryTemplate({
    name: 'mfn-or-national-treatment',
    conceptId: 'c6',
    difficulty: 'medium',
    categories: TREATMENT_SCENES,
    ask: 'How does the WTO’s principle of trade without discrimination apply here?',
    hint: 'Foreign against foreign is most-favoured-nation treatment. Foreign against local, after entry, is national treatment.',
  }),
);

// ---------------------------------------------------------------- c6 complex: reasoning on non-discrimination

export const TREATMENT_CASES: FixedMcq[] = [
  {
    prompt: 'An exporter complains that Country V charges customs duty on imported tiles while local tiles pay none, and calls this a violation of national treatment. Is the complaint sound?',
    correct: 'No: national treatment applies only after the good has entered the market.',
    wrong: [
      err('Yes: imported goods may never bear a charge that local goods do not bear.', 'Applied national treatment at the border.', 'A customs duty is not a violation, even if local goods pay nothing like it.', true),
      err('Yes: national treatment bans all customs duties.', 'Thought that WTO members must drop all tariffs.', 'Tariffs are allowed under the system.'),
      err('Yes: the duty breaks the rule that all goods must be taxed at one world rate.', 'Invented a world rate of tax.', 'No such rule exists; countries set duties within their bindings.'),
    ],
    working: 'National treatment takes effect once a product, service or item of intellectual property has entered the market.',
    explanation: 'Charging a customs duty on an import is not a violation of national treatment.',
  },
  {
    prompt: 'Members of a customs union charge outsiders a common tariff but trade freely among themselves. How does this stand with most-favoured-nation treatment?',
    correct: 'It discriminates against outsiders, and such arrangements are allowed as exceptions only under strict conditions.',
    wrong: [
      err('It is the purest form of most-favoured-nation treatment.', 'Saw the common tariff and missed the favour within the union.', 'Members get better terms than outsiders, and that is the opposite of equal treatment.', true),
      err('It is forbidden without exception.', 'Forgot the exceptions.', 'The agreements allow trade groups, under strict conditions.'),
      err('It has nothing to do with most-favoured-nation treatment, which covers services alone.', 'Narrowed the principle.', 'The principle appears first of all in the GATT, on goods.'),
    ],
    working: 'A better rate for some partners is what the principle normally forbids, which is why an exception is needed.',
    explanation: 'Trade groups are a permitted exception to most-favoured-nation treatment.',
  },
  {
    prompt: 'Which of these is an exception that WTO rules allow to most-favoured-nation treatment?',
    correct: 'Raising barriers against products considered to be traded unfairly from a specific country.',
    wrong: [
      err('Lowering a duty for one partner because it is a large buyer.', 'Took a plain favour for an exception.', 'A favour to one partner must go to all members.', true),
      err('Charging more on goods from a poor member than on those from a rich one, as a matter of general policy.', 'Reversed the allowance for developing countries.', 'Special access runs in favour of developing countries, not against them.'),
      err('Giving a strong trading partner a lower duty in return for political support.', 'Took a political favour for an exception.', 'Strength or weakness of a partner gives no exception.'),
    ],
    working: 'Exceptions cover trade groups, special access for developing countries, and action against unfair trade from specific countries.',
    explanation: 'Action against goods traded unfairly from specific countries is allowed under strict conditions.',
  },
  {
    prompt: 'In which of the WTO’s three main areas of trade is most-favoured-nation treatment found?',
    correct: 'In all three: goods, services and intellectual property, handled slightly differently in each.',
    wrong: [
      err('In goods alone, as it appears in the GATT.', 'Stopped at the first article of the GATT.', 'It is also a priority in the GATS and the TRIPS agreement.', true),
      err('In services alone, as it appears in the GATS.', 'Named one agreement only.', 'It is the first article of the GATT, and it also appears in TRIPS.'),
      err('In intellectual property alone, as it appears in the TRIPS agreement.', 'Named one agreement only.', 'It also appears in the GATT and the GATS.'),
    ],
    working: 'The GATT, the GATS and the TRIPS agreement each contain the principle.',
    explanation: 'Most-favoured-nation treatment runs through all three main agreements.',
  },
  {
    prompt: 'Which of these does the principle of national treatment reach?',
    correct: 'Goods, services, and trademarks, copyrights and patents, once they are in the market.',
    wrong: [
      err('Imported goods alone, and only at the moment of crossing the border.', 'Applied the principle at the border.', 'It applies after entry, and it reaches services and intellectual property too.', true),
      err('Exported goods, compared with goods sold at home.', 'Applied the principle to exports.', 'It compares imported items with local ones in the domestic market.'),
      err('Tariffs charged on one foreign supplier compared with another.', 'Described most-favoured-nation treatment.', 'Foreign against foreign is most-favoured-nation treatment.'),
    ],
    working: 'The principle is found in all three main agreements and compares foreign with local.',
    explanation: 'National treatment gives others the same treatment as one’s own nationals, once they have entered the market.',
  },
];

export const treatmentReasoningTemplate: Template<McqQuestion> = own(
  fixedMcqTemplate({
    name: 'non-discrimination-reasoning',
    conceptId: 'c6',
    difficulty: 'complex',
    items: TREATMENT_CASES,
    hint: 'Say who is being compared with whom, and at what point: at the border or inside the market.',
  }),
);

// ---------------------------------------------------------------- c7 easy: the principles by name

export const PRINCIPLE_TERMS: Term[] = [
  { term: 'Binding', definition: 'A commitment that sets a ceiling on a customs tariff, which can be changed only after negotiating with trading partners.', confused: 'Transparency' },
  { term: 'Transparency', definition: 'Making trade rules clear and public, by disclosing policies and notifying them to the WTO.', confused: 'Binding' },
  { term: 'Progressive liberalisation', definition: 'Bringing in changes gradually, through negotiation, with developing countries usually given longer.', confused: 'Fair competition' },
  { term: 'Fair competition', definition: 'Rules aimed at open and undistorted trade, including rules on dumping and subsidies.', confused: 'Progressive liberalisation' },
  { term: 'Encouraging development', definition: 'Flexibility, transition periods and special concessions for developing and least-developed countries.', confused: 'Progressive liberalisation' },
];

export const principleTermTemplate = own(
  termTemplate({
    name: 'wto-principle-by-name',
    conceptId: 'c7',
    difficulty: 'easy',
    terms: PRINCIPLE_TERMS,
    noun: 'WTO principle',
    hint: 'Ask what the principle is for: a ceiling, openness of rules, gradual change, a fair contest, or help for poorer members.',
  }),
);

// ---------------------------------------------------------------- c7 complex: is the rise within the binding?

const COUNTRIES = ['Country F', 'Country G', 'Country H', 'Country J'] as const;
const GOODS_TAXED = ['tyres', 'paper', 'tiles', 'glassware', 'cutlery', 'footwear'] as const;
const CONVENTION = 'The rates are invented for this question. The product is covered by the country’s binding, the country is a WTO member, and no trade remedy or other exception applies.';

/**
 * A country charges an applied rate below its bound rate and proposes a higher one. Within the ceiling
 * it needs no negotiation; above it, negotiation comes first. Every wrong option reaches the opposite
 * conclusion, for a named slip.
 */
export const boundCeilingTemplate: Template<McqQuestion> = {
  ...mcqMeta('bound-rate-ceiling', 'c7', 'complex', 2),
  generate: withRetries((rng): McqBody | null => {
    const who = rng.pick(COUNTRIES);
    const good = rng.pick(GOODS_TAXED);
    const bound = rng.pick([30, 35, 40, 45, 50, 55, 60]);
    const applied = bound - rng.pick([10, 15, 20, 25]);
    const within = rng.bool();
    const rise = within ? rng.pick([5, bound - applied]) : bound - applied + rng.pick([5, 10, 15]);
    const proposed = applied + rise;
    const prompt = `${who} has bound its tariff on ${good} at ${bound}% and now charges ${applied}%. It wishes to charge ${proposed}%. May it do so without first negotiating with its trading partners?`;
    const correct = within ? `Yes: ${proposed}% is within the ceiling of ${bound}%.` : `No: ${proposed}% is above the ceiling of ${bound}%, so it must negotiate first and may have to compensate its partners.`;
    const errors = within
      ? [
          err(`No: the ${applied}% now charged is the ceiling.`, 'Took the applied rate for the ceiling.', `The ceiling is the bound rate of ${bound}%; a country may charge less than that and later move up to it.`, true),
          proposed === bound
            ? err(`No: the ceiling of ${bound}% may not be reached, only approached.`, 'Thought that a rate equal to the ceiling breaks it.', 'A ceiling is the most that may be charged, so a rate equal to it is allowed.')
            : err(`No: the only rate it may charge is exactly ${bound}%.`, 'Thought the bound rate is the rate that must be charged.', 'A bound rate is a ceiling, and countries often charge less.'),
          err('No: every rise in a tariff needs negotiation with its partners.', 'Applied the rule for changing a binding to a rise within it.', 'Negotiation is needed to change the binding, not to move below it.'),
        ]
      : [
          err(`Yes: a bound rate is a floor, so any rate above ${bound}% is allowed.`, 'Read the bound rate as a lower limit.', 'A bound rate is the upper limit on the tariff.', true),
          err(`Yes: only the ${applied}% now charged matters, and it is below the ceiling.`, 'Looked at the present rate and not the proposed one.', `The test is on the ${proposed}% proposed, which is above the ceiling.`),
          err('Yes: a binding is a statement of intention and does not limit a member.', 'Took a binding for a mere intention.', 'A binding can be changed only after negotiating, which may mean compensating partners.'),
        ];
    return textMcq(rng, {
      prompt: { text: prompt },
      conventions: [CONVENTION],
      hints: ['Compare the proposed rate with the bound rate, not with the rate now charged.'],
      working: [{ title: 'Compare', text: `Proposed ${proposed}% against bound ${bound}%: ${within ? 'not above the ceiling' : 'above the ceiling'}.` }],
      explanation: within ? `A country may charge any rate up to its bound rate, so a move from ${applied}% to ${proposed}% needs no negotiation.` : `Going above the bound rate of ${bound}% means changing the binding, which takes negotiation and may mean compensation.`,
      correct,
      errors,
    });
  }),
  verify(q) {
    const m = /at (\d+)% and now charges (\d+)%\. It wishes to charge (\d+)%/.exec(q.prompt.text);
    if (!m) return false;
    const [bound, applied, proposed] = [Number(m[1]), Number(m[2]), Number(m[3])];
    if (!(applied < bound && proposed > applied)) return false;
    const lead = proposed <= bound ? 'Yes:' : 'No:';
    return answerText(q).startsWith(lead) && q.options.filter((o) => o.text.startsWith(lead)).length === 1;
  },
};

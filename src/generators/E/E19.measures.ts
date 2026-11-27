/**
 * E19 non-tariff measures (c8) and export-related measures (c9). The scenes show one measure each;
 * where a scene could fairly be put under a second heading, that heading is barred from its options.
 * The quota-rent question compares a quota with a tariff by working the rent out from a table.
 */
import { rich, table } from '@/content/rich';
import type { McqQuestion } from '@/content/types';
import type { Template } from '../api';
import { categoryTemplate, fixedMcqTemplate, pickTemplate, termTemplate } from './E01.shared';
import type { Category, FixedMcq, Sided, Term } from './E01.shared';
import { answerText, count, err, mcqMeta, own, readNumber, rupees, rupeesIn, textMcq, withRetries, type McqBody } from './E19.shared';

// ---------------------------------------------------------------- c8 easy: technical or non-technical

export const TECHNICAL = 'Technical';
export const NON_TECHNICAL = 'Non-technical';

export const NTM_ITEMS: Sided[] = [
  { text: 'A ban on imports of shrimp from farms hit by a disease outbreak', side: TECHNICAL, why: 'It protects animal and human health, which makes it a sanitary and phytosanitary measure.', mistake: 'Took a health rule for a trade quantity limit.', trap: true },
  { text: 'A limit on pesticide traces in imported tea', side: TECHNICAL, why: 'It sets a safety property of the product.', mistake: 'Took a product safety limit for a non-technical rule.' },
  { text: 'A rule that imported air conditioners must carry an energy rating label', side: TECHNICAL, why: 'Labelling requirements define a characteristic of the product.', mistake: 'Took a labelling rule for a customs formality.', trap: true },
  { text: 'A compulsory safety test for imported helmets before sale', side: TECHNICAL, why: 'Testing whether a product conforms to a standard is a technical measure.', mistake: 'Took a conformity test for an administrative delay.' },
  { text: 'A required shape and size for imported gas cylinders', side: TECHNICAL, why: 'It specifies the physical characteristics of the product.', mistake: 'Took a product specification for a trade rule.' },
  { text: 'A ceiling of 8,000 tonnes a year on imported almonds', side: NON_TECHNICAL, why: 'It limits quantity, which is a hard measure, whatever the quality of the almonds.', mistake: 'Took a quantity limit for a product standard.' },
  { text: 'A minimum price below which imported ceramic tiles may not enter', side: NON_TECHNICAL, why: 'It is a price control measure, not a property of the product.', mistake: 'Took a price rule for a product standard.' },
  { text: 'A rule that importers pay part of the price months before the goods arrive', side: NON_TECHNICAL, why: 'It is a financial measure that raises the cost of importing.', mistake: 'Took a payment term for a technical standard.' },
  { text: 'A rule that a state agency alone may import urea', side: NON_TECHNICAL, why: 'It gives one operator a special privilege, which is a measure affecting competition.', mistake: 'Took a privilege for a technical rule.' },
  { text: 'A rule that car makers must buy a set share of parts locally', side: NON_TECHNICAL, why: 'It is a trade-related investment measure, a local content rule, which says nothing about how the part must perform.', mistake: 'Took a local content rule for a technical specification.', trap: true },
];

export const ntmSideTemplate = own(
  pickTemplate({
    name: 'technical-or-non-technical',
    conceptId: 'c8',
    difficulty: 'easy',
    asks: { [TECHNICAL]: 'Which of these is a technical measure?', [NON_TECHNICAL]: 'Which of these is a non-technical measure?' },
    leads: [(c) => `${c.who} is sorting non-tariff measures for a trade policy note.`, () => 'Non-tariff measures may be technical or non-technical.', (c) => `An import house in ${c.town} lists four rules it must follow.`],
    items: NTM_ITEMS,
    hints: ['Technical measures concern the product itself: its characteristics, its safety and how it is made. Non-technical measures concern the conditions of trade: quantity, price, payment and who may trade.'],
  }),
);

// ---------------------------------------------------------------- c8 medium: name the measure

export const NTM_KINDS: Category[] = [
  {
    name: 'Sanitary and phytosanitary measure',
    meaning: 'A measure protecting human, animal or plant life from additives, pests, contaminants, toxins or disease-causing organisms.',
    confused: 'Technical barrier to trade',
    scenes: ['A country stops imports of mangoes from an area where a fruit fly pest has been found.', 'An importing country sets a maximum level of a toxin allowed in groundnuts, to protect the health of its people.'],
  },
  {
    name: 'Technical barrier to trade',
    meaning: 'A mandatory standard or technical regulation on a product’s size, shape, design, labelling, performance or production method, with its conformity tests.',
    confused: 'Sanitary and phytosanitary measure',
    scenes: ['Imported mobile phone chargers must meet a set design standard and carry a mark of conformity after testing.', 'All imported toys must show the age group and the materials on the packet in a stated format.'],
  },
  {
    name: 'Import quota',
    meaning: 'A direct limit on the physical amount of a good that may enter in a given period.',
    confused: 'Non-automatic licensing',
    scenes: ['A country allows only 12,000 tonnes of palm kernels to enter this year, whatever their source.', 'Of the 6,000 tonnes of dates allowed in this year, 4,000 tonnes must come from one named country and the rest from another.'],
  },
  {
    name: 'Non-automatic licensing',
    meaning: 'Imports are allowed only on a licence granted at the discretion of the authorities, which limits the quantity that comes in.',
    confused: 'Import quota',
    scenes: ['Imports of a kind of silk are allowed only if an officer grants a licence, and the officer has full discretion to refuse.'],
  },
  {
    name: 'Price control measure',
    meaning: 'A step, also called a para-tariff measure, that controls or influences import prices to support the domestic price.',
    confused: 'Measure affecting competition',
    scenes: ['Imported aluminium foil may not enter at below a stated minimum import price.'],
  },
  {
    name: 'Financial measure',
    meaning: 'A measure that raises import costs by regulating access to, and the cost of, foreign exchange, or the terms of payment.',
    confused: 'Administrative procedure',
    scenes: ['Importers of paper must deposit a third of the invoice value six months before the goods arrive.', 'Foreign exchange is refused for imports of certain consumer goods.'],
  },
  {
    name: 'Measure affecting competition',
    meaning: 'A measure giving exclusive or special rights to one or a few operators, such as a canalising agency.',
    confused: 'Government procurement policy',
    scenes: ['One state-owned agency is given the sole right to import pulses into the country.'],
  },
  {
    name: 'Government procurement policy',
    meaning: 'A rule that all or a set share of government purchases must come from domestic firms, even at higher prices.',
    confused: 'Measure affecting competition',
    scenes: ['A state hospital must buy from local makers of medical beds, even though a foreign tender is cheaper.'],
  },
  {
    name: 'Trade-related investment measure',
    meaning: 'A rule such as a local content requirement, which needs a set fraction of a final good to be produced at home.',
    confused: 'Rules of origin',
    scenes: ['A foreign-owned scooter plant must use at least 30% locally made parts.', 'A firm may import inputs only up to 60% of what it earned from exports the year before.'],
  },
  {
    name: 'Distribution restriction',
    meaning: 'A limit on how imported goods are distributed in the importing country, by place or by the type of agent.',
    confused: 'Restriction on post-sales services',
    scenes: ['Imported tractors may be sold only by dealers who hold a special certificate.', 'Imported medicines may be resold only in the state capitals, through licensed agents.'],
    alsoFits: ['Technical barrier to trade'],
  },
  {
    name: 'Restriction on post-sales services',
    meaning: 'A limit that stops exporters from servicing their goods in the importing country, keeping the work for local firms.',
    confused: 'Distribution restriction',
    scenes: ['A foreign maker of lifts may sell them but may not repair them; only local firms may do that work.'],
  },
  {
    name: 'Administrative procedure',
    meaning: 'Costly and slow formalities needed for imports, which raise transaction costs and discourage imports.',
    confused: 'Rules of origin',
    scenes: ['Importers must file eleven forms in three offices, and clearance usually takes many weeks.'],
  },
  {
    name: 'Rules of origin',
    meaning: 'The criteria by which an importing country decides the national source of a product.',
    confused: 'Administrative procedure',
    scenes: ['To decide which duty applies, the customs office must settle in which country a laptop assembled from foreign parts was really made.'],
  },
  {
    name: 'Embargo',
    meaning: 'A total ban by a government on trade in some or all goods with a particular country or region.',
    confused: 'Import quota',
    scenes: ['For political reasons, a government bans all trade with a neighbouring country for an indefinite period.'],
  },
];

export const ntmKindTemplate = own(
  categoryTemplate({
    name: 'name-the-measure',
    conceptId: 'c8',
    difficulty: 'medium',
    categories: NTM_KINDS,
    ask: 'Which non-tariff measure is this?',
    hint: 'Ask what the rule acts on: the product, the quantity, the price, the payment, who may trade, or the procedure.',
  }),
);

// ---------------------------------------------------------------- c8 complex: quota rent

const QUOTA_GOODS = ['cashew nuts', 'raw silk', 'pepper', 'dates'] as const;

const quotaLine = (who: string, amount: number) => `${rupees(amount)} to ${who}, and nothing to the ${who === 'the licence holders' ? 'government' : 'licence holders'}`;

export const quotaRentTemplate: Template<McqQuestion> = {
  ...mcqMeta('quota-rent', 'c8', 'complex'),
  generate: withRetries((rng): McqBody | null => {
    const good = rng.pick(QUOTA_GOODS);
    const world = rng.step(200, 600, 50);
    const gap = rng.step(40, 150, 10);
    const quota = rng.step(2000, 9000, 500);
    const home = world + gap;
    const rent = gap * quota;
    return textMcq(rng, {
      prompt: rich(`A country sets an import quota on ${good}, enforced by licences that are given free of charge. The table shows the position. How is the gain on the imports shared between the licence holders and the government?`, [
        table(
          ['Item', 'Figure'],
          [
            ['World price per kg', rupees(world)],
            ['Home price per kg with the quota', rupees(home)],
            ['Quota', `${count(quota)} kg`],
          ],
        ),
      ]),
      conventions: ['The licence holders buy the full quota at the world price and resell it at the home price.'],
      hints: ['A quota collects no duty. Whoever holds a licence buys cheap and sells dear.'],
      working: [
        { title: 'Margin per kg', text: `${rupees(home)} − ${rupees(world)} = ${rupees(gap)}` },
        { title: 'Quota rent', text: `${rupees(gap)} × ${count(quota)} = ${rupees(rent)}` },
      ],
      explanation: `With a quota the government receives no revenue. The ${rupees(rent)} is a quota rent earned by the licence holders.`,
      correct: quotaLine('the licence holders', rent),
      errors: [
        err(quotaLine('the government', rent), 'Treated the quota like a tariff.', 'A tariff brings revenue to the government; a free quota gives the margin to the licence holders.', true),
        err(quotaLine('the licence holders', home * quota), 'Used the full home price as the gain.', 'The licence holders must pay the world price, so only the margin is their gain.'),
        err(quotaLine('the licence holders', world * quota), 'Used the world price as the gain.', 'The world price is what the licence holders pay; the gain is the margin above it.'),
      ],
    });
  }),
  verify(q) {
    const rows = q.prompt.tables?.[0]?.rows ?? [];
    const [world, home, quota] = rows.map((r) => readNumber(r[1]));
    if (world === undefined || home === undefined || quota === undefined) return false;
    const answer = answerText(q);
    const [amount] = rupeesIn(answer);
    return answer.includes('to the licence holders, and nothing') && amount === home * quota - world * quota;
  },
};

// ---------------------------------------------------------------- c8 complex: reasoning on non-tariff measures

export const NTM_CASES: FixedMcq[] = [
  {
    prompt: 'Which statement correctly relates non-tariff measures (NTMs) to non-tariff barriers (NTBs)?',
    correct: 'NTBs are the subset of NTMs that have a protectionist or discriminatory intent.',
    wrong: [
      err('The two terms mean exactly the same thing.', 'Thought every NTM is a barrier.', 'NTMs are the broader set, and some of them even facilitate trade.', true),
      err('NTMs are the subset of NTBs that are protectionist.', 'Turned the relationship round.', 'NTMs are the wider set; NTBs lie within it.'),
      err('NTBs are tariffs, and NTMs are all other measures.', 'Took a barrier for a tariff.', 'A non-tariff barrier is, by its name and meaning, not a tariff.'),
    ],
    working: 'NTMs cover all such measures; those used to favour domestic suppliers are NTBs.',
    explanation: 'Every NTB is an NTM, but not every NTM is an NTB. The same measure may serve several purposes, so the two can be hard to tell apart.',
  },
  {
    prompt: 'A country sets strict new residue limits for imported spices. Exporters in a developing country must change how they grow and test them. What is the most likely effect on those exporters?',
    correct: 'Their compliance costs rise, and they may lose competitiveness, even though the rule may be allowed under WTO agreements.',
    wrong: [
      err('Nothing changes, because such standards are not obstacles to trade.', 'Thought standards cannot restrict trade.', 'Standards can act as obstacles, since altering products and processes costs money.', true),
      err('The rule is unlawful under the WTO in every case.', 'Thought all such standards are banned.', 'WTO agreements allow these measures in certain circumstances.'),
      err('They gain a higher price, because the rule is a kind of tariff.', 'Took a standard for a tariff.', 'This is a non-tariff measure and collects no duty.'),
    ],
    working: 'Meeting different standards in each export market raises costs, and may be impossible for some exporters.',
    explanation: 'SPS and TBT measures may have sound aims, but they can raise costs for exporters and work as obstacles to imports.',
  },
  {
    prompt: 'A government must choose between a tariff and an import quota on steel coils. Both cut imports by the same amount and raise the home price by the same amount. How do the two differ?',
    correct: 'The tariff gives the government revenue, while the quota gives a rent to licence holders.',
    wrong: [
      err('The quota gives the government revenue, while the tariff gives a rent to importers.', 'Swapped the two.', 'With a quota the government receives no revenue; the licence holders earn the rent.', true),
      err('Home consumers gain under the quota and lose under the tariff.', 'Thought a quota helps consumers.', 'Consumers lose under both, because the home price rises under both.'),
      err('Home producers gain under the tariff and lose under the quota.', 'Thought a quota hurts home producers.', 'Producers gain under both, from the higher home price.'),
    ],
    working: 'The welfare effects are similar: consumers lose and producers gain. The difference lies in who gets the margin.',
    explanation: 'A tariff and a quota can have the same price effect, but only the tariff brings revenue to the government.',
  },
  {
    prompt: 'A quota on imported wire is set at 90,000 tonnes a year, and free-trade imports would be 70,000 tonnes a year. What is the effect of the quota?',
    correct: 'Little or none, because it is a non-binding quota.',
    wrong: [
      err('Imports fall to 70,000 tonnes because of the quota.', 'Thought any quota cuts imports.', 'Imports are 70,000 tonnes under free trade anyway, so the quota changes nothing.', true),
      err('Imports must rise to 90,000 tonnes.', 'Took a ceiling for a target.', 'A quota is an upper limit, not a required level of imports.'),
      err('The home price rises by the gap between the two figures.', 'Treated the quota as binding.', 'A quota raises the home price only when it is set below the free-trade level.'),
    ],
    working: 'The quota is above the free-trade level, so it does not bind.',
    explanation: 'A binding quota is set below the free-trade level of imports; one set at or above that level has little effect.',
  },
  {
    prompt: 'A country uses an import quota on one good and a minimum import price on another. In which group of non-technical measures do these two fall?',
    correct: 'Hard measures',
    wrong: [
      err('Threat measures', 'Took a price or quantity control for a threat measure.', 'Threat measures are such things as anti-dumping action and safeguards.', true),
      err('Other measures', 'Used the group for everything else.', 'Other measures are such things as trade-related finance and investment rules.'),
      err('Technical measures', 'Left the non-technical heading.', 'Technical measures concern the properties of the product, and the question is about non-technical groups.'),
    ],
    working: 'Price and quantity controls are the hard measures among non-technical measures.',
    explanation: 'Non-technical measures are grouped as hard (price and quantity controls), threat (such as anti-dumping and safeguards) and other (such as trade-related finance and investment measures).',
  },
  {
    prompt: 'A customs office takes months to clear goods because of red tape, and the same rules apply to every importer. Who gains from this kind of measure?',
    correct: 'Domestic import-competing industries',
    wrong: [
      err('Foreign exporters, because their goods stay in store longer.', 'Thought delay helps exporters.', 'Delay raises their transaction costs and discourages their sales.', true),
      err('Home consumers, because they have time to choose.', 'Thought delay helps buyers.', 'Costly procedures reduce imports and raise costs, which consumers do not gain from.'),
      err('Importers, because they delay payment of duty.', 'Thought the delay lowers importers’ costs.', 'These procedures add to importers’ costs and frustrate them.'),
    ],
    working: 'Slow and costly procedures discourage imports, which reduces competition for home firms.',
    explanation: 'Administrative procedures raise transaction costs and discourage imports, so domestic import-competing firms gain.',
  },
];

export const ntmReasoningTemplate = own(
  fixedMcqTemplate({
    name: 'ntm-reasoning',
    conceptId: 'c8',
    difficulty: 'complex',
    items: NTM_CASES,
    hint: 'Ask what the measure changes, and who gains or loses from it.',
  }),
);

// ---------------------------------------------------------------- c9 easy: export measures by name

export const EXPORT_TERMS: Term[] = [
  { term: 'Export ban', definition: 'A prohibition by the exporting country on sending a good abroad, as in a shortage at home.', confused: 'Export tax' },
  { term: 'Export tax', definition: 'A duty, specific or ad valorem, collected by a country on goods leaving it.', confused: 'Export subsidy' },
  { term: 'Export subsidy', definition: 'Financial support from the government, such as a grant, a loan or a price support, that encourages firms to sell abroad.', confused: 'Export tax' },
  { term: 'Voluntary export restraint', definition: 'An informal quota under which the exporting country itself limits the quantity it sends out, after negotiation with the importing country.', confused: 'Export ban' },
  { term: 'Duty drawback', definition: 'A compensating measure for exporters that returns duties paid on what goes into exported goods.', confused: 'Export subsidy' },
];

export const exportTermTemplate = own(
  termTemplate({
    name: 'export-measure',
    conceptId: 'c9',
    difficulty: 'easy',
    terms: EXPORT_TERMS,
    noun: 'export-related measure',
    hint: 'Ask whether the measure stops exports, taxes them, supports them or limits them by agreement.',
  }),
);

// ---------------------------------------------------------------- c9 medium: scenes

export const EXPORT_MEASURES: Category[] = [
  {
    name: 'Ban on exports',
    meaning: 'The exporting country forbids exports of a good, often to keep it available at home in a shortage.',
    confused: 'Voluntary export restraint',
    scenes: ['After a poor harvest, a government forbids all sales of rice abroad until further notice, to keep it available for its own people.', 'During a shortage of edible oil at home, a country stops all exports of it.'],
  },
  {
    name: 'Export tax',
    meaning: 'A tax on goods leaving the country, which reduces exports and leaves more for the home market.',
    confused: 'Export subsidy',
    scenes: ['A country charges 10% on the value of raw hides leaving its ports, and more hides then stay in the home market.', 'A government collects ₹ 500 on every tonne of iron ore shipped abroad.'],
  },
  {
    name: 'Export subsidy',
    meaning: 'Government financial support directed at encouraging firms to sell abroad.',
    confused: 'Export tax',
    scenes: ['A government gives cheap loans to textile mills on condition that they sell their output abroad.', 'Exporters of engineering goods get a cash grant on every rupee of foreign sales.'],
  },
  {
    name: 'Voluntary export restraint',
    meaning: 'The exporting country limits its own exports under an informal arrangement, usually to appease the importing country and avoid retaliation.',
    confused: 'Ban on exports',
    scenes: ['Under pressure from a large buyer country, a car-exporting country agrees to limit its car shipments to that country for three years, to avoid a threatened trade restriction.', 'After talks with an importing country, a country agrees to hold its steel shipments there to a set quantity, fearing retaliation otherwise.'],
  },
];

export const exportSceneTemplate = own(
  categoryTemplate({
    name: 'export-measure-scene',
    conceptId: 'c9',
    difficulty: 'medium',
    categories: EXPORT_MEASURES,
    ask: 'Which export-related measure is this?',
    hint: 'Ask who acts, and how: is the exporting country stopping, taxing, supporting or limiting by agreement?',
  }),
);

// ---------------------------------------------------------------- c9 complex: reasoning

export const EXPORT_CASES: FixedMcq[] = [
  {
    prompt: 'A country that supplies much of the world’s onions bans their export during a shortage. What happens to the price of onions in the rest of the world?',
    correct: 'It tends to rise, as the international supply is reduced.',
    wrong: [
      err('It tends to fall, as the ban makes onions cheaper in the exporting country.', 'Thought the home price effect carries over to the world market.', 'The exporting country’s home supply rises, but the supply to the rest of the world falls.', true),
      err('It stays the same, as a ban affects only one country.', 'Thought the ban has no outside effect.', 'Export restrictions have an important effect on international markets.'),
      err('It falls to zero, as no one can trade onions.', 'Thought a ban ends all trade.', 'Other producers can still sell; the supply falls but does not vanish.'),
    ],
    working: 'Less supply reaches the world market, so the international price is pushed up.',
    explanation: 'By reducing international supply, export restrictions tend to raise international prices.',
  },
  {
    prompt: 'A country puts an export tax on sugar. What happens to sugar exports and to the home market?',
    correct: 'Exports fall, home supply rises, the home price falls and home consumption rises.',
    wrong: [
      err('Exports rise, home supply falls, the home price rises and home consumption falls.', 'Treated the tax like a subsidy.', 'An export tax discourages exports, so more stays at home.', true),
      err('Exports fall, home supply falls, and the home price rises.', 'Thought exports and home supply fall together.', 'What is not exported stays in the home market, so home supply rises.'),
      err('Exports stay the same, and only the government’s revenue changes.', 'Thought the tax has no effect on quantity.', 'The tax raises the price of the good abroad and reduces exports.'),
    ],
    working: 'The tax makes selling abroad less attractive, so sugar stays at home and its home price falls.',
    explanation: 'An export tax reduces exports and adds to domestic supply, which lowers the domestic price and raises domestic consumption.',
  },
  {
    prompt: 'Why might an exporting country agree to a voluntary export restraint, when it could go on selling more abroad?',
    correct: 'To appease the importing country and avoid harsher retaliatory trade restraints.',
    wrong: [
      err('Because the importing government has passed a law forcing it to do so.', 'Thought the restraint is imposed by law.', 'It is informal and is administered by the exporting country after negotiation.', true),
      err('Because home demand needs the goods during a shortage.', 'Took it for an export ban.', 'A shortage leads to an export ban; a restraint comes from political pressure abroad.'),
      err('Because it earns tariff revenue on each unit.', 'Took it for a tariff.', 'A restraint limits quantity; it collects no duty.'),
    ],
    working: 'The motive is political: giving a little now to avoid a greater restriction later.',
    explanation: 'VERs come mainly from political considerations, as the exporter tries to avoid a possible retaliatory restriction.',
  },
  {
    prompt: 'A voluntary export restraint limits sales of foreign washing machines in Country T. What happens to buyers in Country T?',
    correct: 'The home price rises and they lose consumer surplus, as they would under a tariff or a quota.',
    wrong: [
      err('They gain, because the restraint is voluntary.', 'Thought voluntary means harmless.', 'Whatever the name, supply is limited and the price rises.', true),
      err('Nothing changes, because the restraint binds only the exporter.', 'Thought only the exporter is affected.', 'Less supply in the market affects buyers there.'),
      err('The price falls, because exporters sell off their stock.', 'Thought a limit on sales lowers the price.', 'A limit on supply raises the price.'),
    ],
    working: 'Fewer imports mean less supply in Country T, so the price there rises.',
    explanation: 'VERs, like tariffs and quotas, raise domestic prices and cause a loss of domestic consumer surplus.',
  },
  {
    prompt: 'A government pays a subsidy to its exporters of a good in which the country has no comparative advantage. What is the economic objection, and what can importing countries do?',
    correct: 'It distorts the allocation of resources, and importing countries may charge a countervailing duty.',
    wrong: [
      err('It causes dumping, so importing countries must ban the goods.', 'Thought the only answer is a ban.', 'The usual response to a subsidy is a countervailing duty, which offsets the benefit.', true),
      err('It raises world prices, so importing countries should pay more.', 'Thought a subsidy raises export prices.', 'A subsidy allows lower export prices.'),
      err('It has no effect, because exporters pay it back through taxes.', 'Thought a subsidy cancels out.', 'A subsidy gives exporters an advantage that free trade would not.'),
    ],
    working: 'The subsidy, not comparative advantage, makes the firm an exporter, and this distorts free-trade allocation.',
    explanation: 'Such a subsidy distorts trade, and a countervailing duty negates the advantage it gives the exporter.',
  },
];

export const exportReasoningTemplate = own(
  fixedMcqTemplate({
    name: 'export-reasoning',
    conceptId: 'c9',
    difficulty: 'complex',
    items: EXPORT_CASES,
    hint: 'Ask what the measure does to supply in each market, and why the exporting country acts as it does.',
  }),
);

/**
 * E20 the WTO agreements (c8): what each is for, which applies to a scene, and reasoning that separates
 * the pairs most often mixed up (SPS and TBT, TRIMs and TRIPS, safeguards and anti-dumping).
 */
import type { McqQuestion } from '@/content/types';
import type { Template } from '../api';
import { categoryTemplate, fixedMcqTemplate, termTemplate } from './E01.shared';
import type { Category, FixedMcq, Term } from './E01.shared';
import { err, own } from './E20.shared';

export const AOA = 'Agreement on Agriculture';
export const SPS = 'Agreement on Sanitary and Phytosanitary Measures';
export const ATC = 'Agreement on Textiles and Clothing';
export const TBT = 'Agreement on Technical Barriers to Trade';
export const TRIMS = 'Agreement on Trade-Related Investment Measures';
export const AD = 'Anti-Dumping Agreement';
export const CV = 'Customs Valuation Agreement';
export const PSI = 'Agreement on Pre-shipment Inspection';
export const ROO = 'Agreement on Rules of Origin';
export const LIC = 'Agreement on Import Licensing Procedures';
export const SCM = 'Agreement on Subsidies and Countervailing Measures';
export const SG = 'Agreement on Safeguards';
export const GATS = 'General Agreement on Trade in Services';
export const TRIPS = 'Agreement on Trade-Related Aspects of Intellectual Property Rights';
export const TPRM = 'Trade Policy Review Mechanism';

// ---------------------------------------------------------------- c8 easy: the agreements by name

export const AGREEMENT_TERMS: Term[] = [
  { term: AOA, definition: 'Binding commitments on market access, domestic support and export subsidies for farm trade.', confused: SCM },
  { term: SPS, definition: 'A framework that stops health rules for people, animals and plants being used as disguised restraints on trade.', confused: TBT },
  { term: ATC, definition: 'The replacement for the Multi-Fibre Arrangement, which brought one sector under GATT disciplines over ten years.', confused: AOA },
  { term: TBT, definition: 'Keeps product standards and tests for meeting them from becoming needless obstacles, through transparency and international standards.', confused: SPS },
  { term: TRIMS, definition: 'Bars conditions on foreign investors, such as local content rules, that are inconsistent with national treatment.', confused: TRIPS },
  { term: AD, definition: 'Tightens how margins of below-cost selling are worked out and investigated, so that duties against it are not misused to protect home industry.', confused: SCM },
  { term: CV, definition: 'Sets consistent rules for the value on which duty is charged, removing arbitrary methods.', confused: PSI },
  { term: PSI, definition: 'Brings transparency to checks of goods, in the exporting country, by a firm acting for the importing country’s customs.', confused: CV },
  { term: ROO, definition: 'Harmonises how the country from which a product comes is decided, for non-preferential trade policy purposes.', confused: CV },
  { term: LIC, definition: 'Simplifies the paperwork for permission to import, so that it does not itself become a barrier.', confused: SG },
  { term: SCM, definition: 'Clarifies what counts as a government grant to producers and the procedure for duties that offset it.', confused: AD },
  { term: SG, definition: 'Sets the requirements for emergency limits on imports during a sudden surge.', confused: AD },
  { term: GATS, definition: 'General obligations on trade in sectors such as banking, plus each member’s commitments sector by sector.', confused: TRIPS },
  { term: TRIPS, definition: 'Requires high levels of protection, with enforcement, for patents, copyright, trademarks and the like.', confused: GATS },
  { term: TPRM, definition: 'Sets the procedure for periodic reviews of members’ trade policies and practices.', confused: SG },
];

export const agreementTermTemplate = own(
  termTemplate({
    name: 'wto-agreement-by-name',
    conceptId: 'c8',
    difficulty: 'easy',
    terms: AGREEMENT_TERMS,
    noun: 'WTO agreement',
    hint: 'Most names say what they cover. Ask what the agreement stops from being misused, or what field of trade it brings under rules.',
  }),
);

// ---------------------------------------------------------------- c8 medium: which agreement applies

export const AGREEMENT_SCENES: Category[] = [
  { name: AOA, meaning: 'Commitments on market access, domestic support and export subsidies for farm trade.', confused: ATC, scenes: ['A member’s support payments to its wheat growers are measured against its commitments.'], alsoFits: [SCM] },
  { name: SPS, meaning: 'Health rules for people, animals and plants must not be disguised restraints on trade.', confused: TBT, scenes: ['A country bans imported poultry citing bird flu, and the exporter says that no evidence of the disease exists.', 'A country sets a limit on a toxin in imported groundnuts to protect human health.'] },
  { name: ATC, meaning: 'Brought textile trade under GATT disciplines, replacing the Multi-Fibre Arrangement.', confused: AOA, scenes: ['Import quotas on shirts and fabrics, long kept outside normal rules, were phased out over ten years.'] },
  { name: TBT, meaning: 'Product standards and conformity tests must not be needless obstacles.', confused: SPS, scenes: ['A country requires that imported refrigerators pass a local energy test that goes well beyond the international standard.', 'An importing country insists on a size and shape of packaging for toys that no international standard calls for.'] },
  { name: TRIMS, meaning: 'Investment conditions inconsistent with national treatment are barred.', confused: TRIPS, scenes: ['A host country tells a foreign car maker to buy a set share of its parts locally.', 'A foreign investor is told to keep its imports in balance with its exports.'] },
  { name: AD, meaning: 'Disciplines on measures against goods sold abroad below cost.', confused: SCM, scenes: ['A home industry alleges that a foreign firm sells tyres here below cost, and an investigation is opened to work out the margin.'] },
  { name: CV, meaning: 'Consistent rules for the value on which duty is charged.', confused: PSI, scenes: ['Customs officers set aside a genuine invoice and fix an arbitrary value for charging duty.'] },
  { name: PSI, meaning: 'Transparency in inspection in the exporting country on behalf of the importer’s customs.', confused: CV, scenes: ['A firm appointed by the importing country checks the quality, quantity and price of goods in the exporting country and issues a certificate.'] },
  { name: ROO, meaning: 'Harmonised rules to decide which country a product comes from.', confused: CV, scenes: ['A bicycle is assembled in one country from parts made in two others, and customs must decide which country it comes from.'] },
  { name: LIC, meaning: 'Simple and fair procedures for import permits.', confused: SG, scenes: ['Traders must complete many forms at several offices before they may import, and the delay itself holds trade back.'] },
  { name: SCM, meaning: 'Disciplines on subsidies and on duties that offset them.', confused: AD, scenes: ['A government grants its steel exporters a cash payment on each tonne, and an importing country plans an offsetting duty.'] },
  { name: SG, meaning: 'Emergency limits on imports during a sudden surge.', confused: AD, scenes: ['Fairly priced imports of solar panels jump suddenly, and the home industry seeks a temporary emergency limit on them.'] },
  { name: GATS, meaning: 'Rules and commitments on trade in services.', confused: TRIPS, scenes: ['A country commits to let foreign insurers operate and then imposes a harsher market access limit than it promised.'] },
  { name: TRIPS, meaning: 'Protection and enforcement of intellectual property.', confused: GATS, scenes: ['A member is asked to enforce the patents and copyrights of foreign holders.'] },
];

export const agreementSceneTemplate = own(
  categoryTemplate({
    name: 'wto-agreement-from-scene',
    conceptId: 'c8',
    difficulty: 'medium',
    categories: AGREEMENT_SCENES,
    version: 2,
    ask: 'Which WTO agreement deals most directly with this?',
    hint: 'Name the subject of the scene first: health, a standard, an investment condition, unfair pricing, a surge, a value, an origin, a service or a patent.',
  }),
);

// ---------------------------------------------------------------- c8 complex: reasoning on the agreements

export const AGREEMENT_CASES: FixedMcq[] = [
  {
    prompt: 'One rule limits pesticide residue on imported mangoes. Another fixes the wording of labels on the boxes. Which agreements do they most directly fall under?',
    correct: 'The residue limit under SPS and the label rule under TBT.',
    wrong: [
      err('The residue limit under TBT and the label rule under SPS.', 'Swapped the two agreements.', 'SPS is about protecting health from toxins and pests; TBT is about product standards such as labels.', true),
      err('Both under the Agreement on Agriculture.', 'Went by the product and not the kind of rule.', 'That agreement is about market access, domestic support and export subsidies.'),
      err('Both under the Anti-Dumping Agreement.', 'Named an agreement on unfair pricing.', 'Neither rule has anything to do with pricing.'),
    ],
    working: 'Ask what the rule is protecting: health points to SPS, and a product standard points to TBT.',
    explanation: 'Health-related limits fall under SPS, and labelling and other product standards under TBT.',
  },
  {
    prompt: 'Imports of a good surge suddenly, though no one is selling below cost and no subsidy is involved. What can the importing country use, and under which agreement?',
    correct: 'An emergency restriction, under the Agreement on Safeguards.',
    wrong: [
      err('An anti-dumping duty, under the Anti-Dumping Agreement.', 'Treated any surge as dumping.', 'No one is selling below cost.', true),
      err('A countervailing duty, under the Agreement on Subsidies and Countervailing Measures.', 'Assumed that a subsidy exists.', 'The question rules out a subsidy.'),
      err('A patent licence, under the TRIPS agreement.', 'Named an agreement on intellectual property.', 'Intellectual property has no bearing on a surge of imports.'),
    ],
    working: 'A surge without unfair pricing calls for a safeguard, not a duty against unfair trade.',
    explanation: 'Safeguards are emergency measures that restrict imports during a sudden surge.',
  },
  {
    prompt: 'How do TRIMs and TRIPS differ in what they cover?',
    correct: 'TRIMs concerns conditions on foreign investors; TRIPS concerns intellectual property.',
    wrong: [
      err('TRIMs concerns intellectual property; TRIPS concerns conditions on foreign investors.', 'Swapped the two agreements.', 'The “I” in TRIMs is investment, and the “IP” in TRIPS is intellectual property.', true),
      err('Both concern trade in services alone.', 'Mixed them up with the GATS.', 'Services fall under the GATS.'),
      err('Both concern subsidies to farmers.', 'Mixed them up with the Agreement on Agriculture.', 'Neither is about farm support.'),
    ],
    working: 'Local content rules fall under TRIMs; patents and copyright fall under TRIPS.',
    explanation: 'TRIMs governs investment measures, and TRIPS governs intellectual property.',
  },
  {
    prompt: 'What sets a plurilateral agreement, such as the one on government procurement, apart from a multilateral one?',
    correct: 'It involves several countries with a common interest, but not all WTO members.',
    wrong: [
      err('It binds every WTO member without exception.', 'Described a multilateral agreement.', 'Multilateral negotiations involve all members; plurilateral ones do not.', true),
      err('It is signed by two countries only.', 'Described a bilateral agreement.', 'A plurilateral agreement involves several countries.'),
      err('It is offered by one importing country on its own.', 'Described a unilateral agreement.', 'A plurilateral agreement is negotiated among several countries.'),
    ],
    working: 'Plurilateral means several, and multilateral means the whole membership.',
    explanation: 'Only those members that sign a plurilateral agreement take part in it.',
  },
  {
    prompt: 'What are the three areas of commitment under the Agreement on Agriculture?',
    correct: 'Market access, domestic support and export subsidies.',
    wrong: [
      err('Market access, import subsidies and export subsidies.', 'Wrote import subsidies for domestic support.', 'The second area is support given to farmers at home.', true),
      err('Productivity, rural development and credit.', 'Listed goals of farm policy at home.', 'These are not the commitments of the agreement.'),
      err('Patents, trademarks and copyrights.', 'Listed the subject matter of TRIPS.', 'Those are forms of intellectual property.'),
    ],
    working: 'Access to markets, support at home, and subsidy on sales abroad.',
    explanation: 'The commitments are on market access, domestic support and export subsidies.',
  },
];

export const agreementReasoningTemplate: Template<McqQuestion> = own(
  fixedMcqTemplate({
    name: 'agreement-reasoning',
    conceptId: 'c8',
    difficulty: 'complex',
    items: AGREEMENT_CASES,
    hint: 'Ask what the rule or measure is really about, whatever the product may be.',
  }),
);

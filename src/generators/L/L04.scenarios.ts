/**
 * L04 fact situations shared by the free-consent, mistake and void-or-voidable templates. Each
 * situation records the factor that affected consent (when the question of free consent arises), the
 * status of the agreement and the ground for that status. {A} is always the party who may complain;
 * {B} is the other party.
 */
import { wrong, type McqCase, type Wrong } from './L04.shared';

export type Factor = 'coercion' | 'undue' | 'fraud' | 'misrep' | 'mistake' | 'none';
export type Status = 'void' | 'voidable' | 'valid';

export interface Scenario {
  key: string;
  facts: string;
  /** Null when the situation is not used for a "which factor" question. */
  factor: Factor | null;
  status: Status;
  /** The provision applied to the facts, in one sentence that ends with a full stop. */
  ground: string;
  /** The key slip for the factor question: the factor most often confused with the right one. */
  factorSlip?: { factor: Factor; mistake: string; why: string };
}

export const FACTOR_LABEL: Record<Factor, string> = {
  coercion: 'Coercion',
  undue: 'Undue influence',
  fraud: 'Fraud',
  misrep: 'Misrepresentation',
  mistake: 'Mistake of fact',
  none: 'None: the consent is free',
};

/** Why a factor does not fit when it is chosen wrongly. */
const FACTOR_WHY_NOT: Record<Factor, string> = {
  coercion: 'Coercion needs a threat to commit an act forbidden by the criminal law, or the unlawful detaining of property; nothing of that kind happened here.',
  undue: 'Undue influence needs one party in a position to dominate the will of the other who uses that position to gain an unfair advantage; no such position was used here.',
  fraud: 'Fraud needs an intention to deceive, such as a statement known to be false, active concealment or a promise made with no intention of keeping it; there is none here.',
  misrep: 'Misrepresentation needs a false statement of fact made by someone who believes it to be true; that is not what happened here.',
  mistake: 'A mistake of fact needs both parties to be wrong about a fact essential to the agreement; that is not the case here.',
  none: 'One of the factors named in Section 14 caused the consent here, so it was not free.',
};

const FACTOR_MISTAKE: Record<Factor, string> = {
  coercion: 'Called it coercion.',
  undue: 'Called it undue influence.',
  fraud: 'Called it fraud.',
  misrep: 'Called it misrepresentation.',
  mistake: 'Called it a mistake of fact.',
  none: 'Held that the consent was free.',
};

// ---------------------------------------------------------------- the situations

export const SCENARIOS: Scenario[] = [
  // Coercion
  {
    key: 'co-godown',
    facts: '{B} threatens to set fire to the godown of {A} unless {A} agrees to sell a shop to {B} for {X}. {A} signs the agreement.',
    factor: 'coercion',
    status: 'voidable',
    ground: 'The consent of {A} was caused by a threat to commit a crime, which is coercion under Section 15, so the agreement is voidable at the option of {A} under Section 19.',
    factorSlip: { factor: 'undue', mistake: 'Called a threat undue influence.', why: 'There is no relation of dominance between {A} and {B}; the consent came from a threat to commit a crime, which is coercion.' },
  },
  {
    key: 'co-goods',
    facts: '{A} has paid the agreed storage charges, but {B}, the warehouse keeper, refuses to release the goods of {A} unless {A} agrees to pay a further {Y}. {A} agrees in order to get the goods back.',
    factor: 'coercion',
    status: 'voidable',
    ground: 'Unlawfully detaining property of {A} to obtain an agreement is coercion under Section 15, so the agreement is voidable at the option of {A} under Section 19.',
    factorSlip: { factor: 'undue', mistake: 'Called the holding back of goods undue influence.', why: 'Unlawfully detaining, or threatening to detain, property to make a person agree is coercion under Section 15.' },
  },
  {
    key: 'co-stranger',
    facts: '{C} threatens to beat up the brother of {A} unless {A} agrees to sell a car to {B} for {X}. {B} knows nothing of the threat. {A} signs the agreement.',
    factor: 'coercion',
    status: 'voidable',
    ground: 'Coercion may be used by any person, even one who is not a party, against any person, so the agreement is voidable at the option of {A} under Section 19.',
    factorSlip: { factor: 'none', mistake: 'Held the consent free because the other party made no threat.', why: 'Coercion may be used by any person, even one who is not a party to the agreement, and the threat may be against any person.' },
  },
  // Undue influence
  {
    key: 'ui-guide',
    facts: '{B}, a spiritual guide to whom {A} is deeply devoted, persuades {A} to sell a house to {B} for {X}, about a third of its market value, as an act that will bring {A} spiritual merit.',
    factor: 'undue',
    status: 'voidable',
    ground: 'A spiritual guide is in a position to dominate the will of a devoted follower and used it for an unfair bargain, which is undue influence under Section 16, so the agreement is voidable at the option of {A} under Section 19A.',
    factorSlip: { factor: 'coercion', mistake: 'Called spiritual pressure coercion.', why: 'No crime was threatened; {B} used a position of dominance over {A} to gain an unfair advantage, which is undue influence.' },
  },
  {
    key: 'ui-doctor',
    facts: '{B}, a doctor treating {A} for a serious illness, persuades {A} during the treatment to sell a plot of land to {B} for {X}, well below its market value.',
    factor: 'undue',
    status: 'voidable',
    ground: 'A doctor stands in a relation of trust with a patient under treatment and used it for an unfair bargain, which is undue influence under Section 16, so the agreement is voidable at the option of {A} under Section 19A.',
    factorSlip: { factor: 'coercion', mistake: 'Called a doctor’s persuasion coercion.', why: 'No crime was threatened and no property was detained; {B} used the trust of a patient, which is undue influence.' },
  },
  {
    key: 'ui-elder',
    facts: '{A}, aged 84 and weak after a long illness, depends on {B}, a relative, for daily care. {B} gets {A} to sign an agreement selling a farm to {B} for {X}, about half its value.',
    factor: 'undue',
    status: 'voidable',
    ground: 'The mental capacity of {A} was affected by age and illness, so {B} was in a position to dominate the will of {A} and used it for an unfair bargain, which is undue influence under Section 16; the agreement is voidable at the option of {A} under Section 19A.',
    factorSlip: { factor: 'coercion', mistake: 'Called the pressure on a dependent person coercion.', why: 'No crime was threatened; {B} used the dependence of {A}, a position of dominance, which is undue influence.' },
  },
  // Fraud
  {
    key: 'fr-car',
    facts: '{B} sells a used car to {A} for {X}, stating that the car has never been in an accident, though {B} knows it was badly damaged in one last year.',
    factor: 'fraud',
    status: 'voidable',
    ground: '{B} stated as a fact something {B} knew to be false, to induce {A} to buy, which is fraud under Section 17, so the contract is voidable at the option of {A} under Section 19.',
    factorSlip: { factor: 'misrep', mistake: 'Called a knowingly false statement misrepresentation.', why: '{B} knew the statement was false, so it was made to deceive: that is fraud, not misrepresentation.' },
  },
  {
    key: 'fr-cracks',
    facts: '{B} paints over deep cracks in the walls of a house to hide them from buyers, and then sells the house to {A} for {X}.',
    factor: 'fraud',
    status: 'voidable',
    ground: 'Active concealment of a fact by one who knows it is fraud under Section 17, so the contract is voidable at the option of {A} under Section 19.',
    factorSlip: { factor: 'none', mistake: 'Treated hiding the cracks as mere silence.', why: 'Actively concealing a fact is fraud under Section 17, even though nothing was said.' },
  },
  {
    key: 'fr-nopay',
    facts: '{B} buys goods worth {X} from {A} on credit, intending from the start never to pay for them.',
    factor: 'fraud',
    status: 'voidable',
    ground: 'A promise made without any intention of performing it is fraud under Section 17, so the contract is voidable at the option of {A} under Section 19.',
    factorSlip: { factor: 'misrep', mistake: 'Called a dishonest promise misrepresentation.', why: 'A promise made with no intention of keeping it is fraud under Section 17, because it is meant to deceive.' },
  },
  {
    key: 'fr-speech',
    facts: '{A} tells {B}: "Unless you tell me otherwise, I shall take it that the gearbox of the tractor is sound." {B}, knowing the gearbox is faulty, says nothing, and {A} buys the tractor for {X}.',
    factor: 'fraud',
    status: 'voidable',
    ground: 'Silence that is, in the circumstances, equivalent to speech is fraud under the Explanation to Section 17, so the contract is voidable at the option of {A} under Section 19.',
    factorSlip: { factor: 'none', mistake: 'Treated the silence as mere silence.', why: '{A} made it clear that silence would be read as an assurance, so the silence of {B} was equivalent to speech, which is fraud.' },
  },
  // Misrepresentation
  {
    key: 'mr-machine',
    facts: '{B} tells {A} that a packing machine turns out 500 packets an hour, honestly relying on an old brochure. It actually turns out 350. {A} buys the machine for {X}.',
    factor: 'misrep',
    status: 'voidable',
    ground: '{B} made a false statement of fact while believing it to be true, which is misrepresentation under Section 18, so the contract is voidable at the option of {A} under Section 19.',
    factorSlip: { factor: 'fraud', mistake: 'Called an honest false statement fraud.', why: '{B} believed the statement and had no intention to deceive, so it is misrepresentation, not fraud.' },
  },
  {
    key: 'mr-land',
    facts: '{B}, selling land to {A} for {X}, states that the land is free of any charge, honestly believing so without checking the records. In fact a bank holds a mortgage on it.',
    factor: 'misrep',
    status: 'voidable',
    ground: 'A positive assertion, not warranted by the information of the person making it, of something untrue though believed true is misrepresentation under Section 18, so the contract is voidable at the option of {A} under Section 19.',
    factorSlip: { factor: 'fraud', mistake: 'Called a careless but honest statement fraud.', why: '{B} believed the statement, so there was no intention to deceive; an honest but unwarranted assertion is misrepresentation.' },
  },
  // Consent free
  {
    key: 'no-silence',
    facts: '{B} sells a used tractor to {A} for {X}. {B} knows the gearbox is weak but says nothing about it; {A} asks no question about the gearbox, and {B} is neither a relative nor an adviser of {A}.',
    factor: 'none',
    status: 'valid',
    ground: 'Mere silence about a fact is not fraud unless there is a duty to speak or the silence is equivalent to speech (Explanation to Section 17); neither applies, so the contract is valid.',
    factorSlip: { factor: 'fraud', mistake: 'Treated mere silence as fraud.', why: 'Mere silence is not fraud unless there is a duty to speak or the silence is equivalent to speech; neither applies here.' },
  },
  {
    key: 'no-opinion',
    facts: '{B}, selling a painting to {A} for {X}, says, "In my opinion this painting will double in value within five years." {B} honestly holds that view. It does not double in value.',
    factor: 'none',
    status: 'valid',
    ground: 'An honest statement of opinion is not a statement of fact, so there is neither fraud nor misrepresentation and the contract is valid.',
    factorSlip: { factor: 'misrep', mistake: 'Treated an opinion as a statement of fact.', why: 'An honest opinion about the future is not a representation of fact, so it cannot be a misrepresentation.' },
  },
  // Mistake
  {
    key: 'mi-tea',
    facts: '{A} agrees to buy from {B}, for {X}, a consignment of tea that both believe is lying in a warehouse at {T}. Unknown to both, the tea had been destroyed by fire the day before.',
    factor: 'mistake',
    status: 'void',
    ground: 'Both parties were mistaken about the existence of the subject matter, a fact essential to the agreement, so the agreement is void under Section 20.',
    factorSlip: { factor: 'misrep', mistake: 'Called a shared mistake misrepresentation.', why: '{B} made no false statement to {A}; both parties simply shared a wrong belief about an essential fact.' },
  },
  {
    key: 'mi-house',
    facts: '{A} agrees to buy the house of {B} at {T} for {X}. Unknown to both, the house had been completely destroyed by a flood the night before.',
    factor: 'mistake',
    status: 'void',
    ground: 'Both parties were mistaken about the existence of the subject matter, a fact essential to the agreement, so the agreement is void under Section 20.',
    factorSlip: { factor: 'fraud', mistake: 'Blamed the seller for the loss of the house.', why: '{B} did not know of the flood and deceived no one; both parties shared a wrong belief about an essential fact.' },
  },
  {
    key: 'mi-ring',
    facts: '{A} buys a ring from {B} for {Y}, believing it to be solid gold. {B} never said it was gold and did not know of the belief of {A}; the ring is gold-plated.',
    factor: null,
    status: 'valid',
    ground: 'Only {A} was mistaken, and a contract is not voidable merely because one party was under a mistake as to a matter of fact (Section 22), so the contract is valid.',
  },
  {
    key: 'mi-law',
    facts: '{A} agrees to accept half of a claim of {X} from {B} in full settlement, both wrongly believing that the claim is already time-barred under the Indian law of limitation.',
    factor: null,
    status: 'valid',
    ground: 'A mistake as to a law in force in India does not make a contract voidable (Section 21), so the settlement is valid.',
  },
  {
    key: 'mi-value',
    facts: '{A} buys a painting from {B} for {X}, both believing that is roughly its worth. An expert later values it at about a quarter of that.',
    factor: null,
    status: 'valid',
    ground: 'An erroneous opinion about the value of the subject matter is not a mistake as to a matter of fact (Explanation to Section 20), so the contract is valid.',
  },
  {
    key: 'mi-foreign',
    facts: '{A} agrees to sell machines to {B} for {X}, for delivery in Singapore. Both wrongly believe that a law of Singapore lets such machines in without an import licence, a point essential to the deal.',
    factor: null,
    status: 'void',
    ground: 'A mistake as to a law not in force in India has the same effect as a mistake of fact (Section 21), and both parties were mistaken about a point essential to the agreement, so it is void under Section 20.',
  },
  // Capacity and legality (status questions only)
  {
    key: 'cap-minor',
    facts: '{A}, aged 16, borrows {Y} from {B} and signs a promissory note for it.',
    factor: null,
    status: 'void',
    ground: '{A} is a minor and not competent to contract (Section 11), so the agreement is void from the start.',
  },
  {
    key: 'cap-delirium',
    facts: '{A}, delirious from a high fever, signs an agreement to buy the car of {B} for {X}.',
    factor: null,
    status: 'void',
    ground: 'While delirious {A} could not understand the agreement or judge its effect, so {A} was not of sound mind (Section 12) and the agreement is void.',
  },
  {
    key: 'leg-gambling',
    facts: '{B} lets a house to {A} at a rent of {Y} a month, knowing that {A} will use it to run an illegal gambling den.',
    factor: null,
    status: 'void',
    ground: 'The object of the agreement is unlawful (Section 23), so the agreement is void.',
  },
  {
    key: 'leg-wager',
    facts: '{A} and {B} agree that {A} will pay {B} {Y} if it rains in {T} on 1 July, and {B} will pay {A} the same amount if it does not.',
    factor: null,
    status: 'void',
    ground: 'Neither party has any interest in the rain except winning or losing the bet, so it is a wagering agreement, which Section 30 declares void.',
  },
];

export const byKey = (key: string): Scenario => {
  const s = SCENARIOS.find((x) => x.key === key);
  if (!s) throw new Error(`no scenario ${key}`);
  return s;
};

// ---------------------------------------------------------------- factor questions

export const FACTOR_ASK = 'Which factor affects the consent of {A}?';

/** A "which factor" case: the right factor, the key slip, and every other factor as a plain slip. */
export function factorCase(s: Scenario): McqCase {
  if (s.factor === null || s.factorSlip === undefined) throw new Error(`${s.key} has no factor question`);
  const actual = s.factor;
  const slip = s.factorSlip;
  const wrongs: Wrong[] = (Object.keys(FACTOR_LABEL) as Factor[])
    .filter((f) => f !== actual)
    .map((f) => (f === slip.factor ? wrong(FACTOR_LABEL[f], slip.mistake, slip.why, true) : wrong(FACTOR_LABEL[f], FACTOR_MISTAKE[f], FACTOR_WHY_NOT[f])));
  return { facts: s.facts, correct: FACTOR_LABEL[actual], wrongs, explain: s.ground };
}

// ---------------------------------------------------------------- status questions

export const STATUS_ASK = 'What is the status of the agreement?';

export const STATUS_LABEL = {
  void: 'Void',
  voidableA: 'Voidable at the option of {A}',
  voidableB: 'Voidable at the option of {B}',
  valid: 'Valid',
} as const;

const statusOf = (s: Status) => (s === 'voidable' ? STATUS_LABEL.voidableA : STATUS_LABEL[s]);

/** A status case: the three other statuses as slips, the most common confusion as the key. */
export function statusCase(s: Scenario): McqCase {
  const g = s.ground;
  let wrongs: Wrong[];
  if (s.status === 'void') {
    wrongs = [
      wrong(STATUS_LABEL.voidableA, 'Called a void agreement voidable.', `${g} A voidable contract needs a defect of consent; this is a defect that makes the agreement void.`, true),
      wrong(STATUS_LABEL.voidableB, 'Let a party choose to avoid a void agreement.', `${g} No party has a choice: the agreement has no legal effect at all.`),
      wrong(STATUS_LABEL.valid, 'Missed the defect.', g),
    ];
  } else if (s.status === 'voidable') {
    wrongs = [
      wrong(STATUS_LABEL.void, 'Treated a defect of consent as making the agreement void.', `${g} Consent that is not free makes the contract voidable, not void.`, true),
      wrong(STATUS_LABEL.voidableB, 'Gave the choice to the wrong party.', `${g} Only the party whose consent was not free, {A}, may avoid it.`),
      wrong(STATUS_LABEL.valid, 'Ignored the defect of consent.', g),
    ];
  } else {
    wrongs = [
      wrong(STATUS_LABEL.voidableA, 'Treated it as a defect of consent.', g, true),
      wrong(STATUS_LABEL.void, 'Treated it as a defect that makes the agreement void.', g),
      wrong(STATUS_LABEL.voidableB, 'Gave a party a choice to avoid a valid contract.', g),
    ];
  }
  return { facts: s.facts, correct: statusOf(s.status), wrongs, explain: g };
}

export const statusText = (s: Status) => statusOf(s);

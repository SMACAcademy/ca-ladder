/**
 * L08 theory templates: true/false with reason over statement banks, and multiple choice over scenario
 * banks (indemnity or guarantee, the differences, specific or continuing, validity of a guarantee and
 * discharge of the surety). Every wrong option reaches a different conclusion from the right one.
 */
import type { CommonError } from '@/content/types';
import type { Template } from '../api';
import { err, scenarioMcqTemplate, tfBankTemplate, type McqScenario, type Parties, type TfStatement } from './L08.shared';

const t = (statement: string, reason: string, mistake: string, why: string): TfStatement => ({ statement, answer: true, reason, mistake, why });
const f = (statement: string, reason: string, mistake: string, why: string): TfStatement => ({ statement, answer: false, reason, mistake, why });

// ---------------------------------------------------------------- c1: definitions

export const DEFINITION_BANK: TfStatement[] = [
  t(
    'A contract of indemnity has two parties, while a contract of guarantee has three.',
    'Under Section 124 the only parties are the indemnifier and the indemnity holder, while under Section 126 there are the surety, the principal debtor and the creditor.',
    'Counted the person whose conduct causes the loss as a party to the indemnity.',
    'The person who causes the loss is not a party to the contract of indemnity.',
  ),
  t(
    'In a contract of guarantee the liability of the surety is secondary: it arises only when the principal debtor defaults.',
    'Under Section 126 the surety promises to perform or discharge the liability of a third person in case of that person’s default, so the principal debtor is liable first.',
    'Took the surety’s liability as primary.',
    'The principal debtor is primarily liable; the surety answers only for the debtor’s default.',
  ),
  t(
    'A contract of guarantee involves three contracts: between the creditor and the principal debtor, between the creditor and the surety, and an implied one between the principal debtor and the surety.',
    'Section 126 links three parties, so there is the main contract, the surety’s promise to the creditor and the principal debtor’s implied promise to indemnify the surety.',
    'Treated a guarantee as a single contract.',
    'Besides the surety’s promise to the creditor there is the main debt and the debtor’s implied promise to the surety.',
  ),
  t(
    'The person who gives a guarantee is the surety, and the person in respect of whose default it is given is the principal debtor.',
    'Section 126 names the giver of the guarantee the surety, the person whose default is covered the principal debtor, and the person to whom it is given the creditor.',
    'Mixed up the names of the parties to a guarantee.',
    'The surety gives the guarantee; the principal debtor is the one whose liability is secured.',
  ),
  t(
    'A promise to make good a loss that may be caused by the conduct of the promisor can be a contract of indemnity.',
    'Section 124 covers loss caused by the conduct of the promisor or by the conduct of any other person.',
    'Thought an indemnity covers only loss caused by someone other than the promisor.',
    'The definition in Section 124 expressly includes loss from the promisor’s own conduct.',
  ),
  f(
    'A contract of guarantee is enforceable only if it is in writing.',
    'Section 126 states that a guarantee may be either oral or written.',
    'Assumed a guarantee must be written to be valid.',
    'The Act allows an oral guarantee; writing only makes it easier to prove.',
  ),
  f(
    'A contract of indemnity involves three contracts, one between each pair of parties.',
    'A contract of indemnity under Section 124 is a single contract between the indemnifier and the indemnity holder.',
    'Carried the three-contract structure of a guarantee over to an indemnity.',
    'An indemnity has only two parties and one contract between them.',
  ),
  f(
    'The person to whom a guarantee is given is called the surety.',
    'Under Section 126 the person to whom the guarantee is given is the creditor; the surety is the person who gives it.',
    'Called the creditor the surety.',
    'The surety is the one who gives the guarantee, not the one who receives it.',
  ),
  f(
    'In a contract of indemnity the indemnifier is liable only if a third person fails to pay a debt owed to the indemnity holder.',
    'Under Section 124 the indemnifier promises to save the indemnity holder from loss; no debt of a third person need exist, and the indemnifier’s liability is primary.',
    'Described a guarantee and called it an indemnity.',
    'Answering for another person’s debt on default is the mark of a guarantee, not of an indemnity.',
  ),
  f(
    'The liability of an indemnifier is secondary, like that of a surety.',
    'The indemnifier’s liability is primary and independent, because no principal debtor stands in front of the indemnifier as in Section 126.',
    'Treated the indemnifier as answering for someone else’s liability.',
    'The indemnifier’s promise is the only promise to the indemnity holder, so the liability is primary.',
  ),
];

export const tfDefinitionsTemplate = tfBankTemplate({
  id: 'L08.tf-definitions',
  conceptId: 'c1',
  difficulty: 'easy',
  bank: DEFINITION_BANK,
  hints: ['Count the parties and ask whose liability is primary.', 'Section 124 defines indemnity; Section 126 defines guarantee.'],
});

// ---------------------------------------------------------------- c2: rights of the indemnity holder

export const INDEMNITY_HOLDER_BANK: TfStatement[] = [
  t(
    'An indemnity holder who is sued in a matter covered by the promise of indemnity may recover from the indemnifier all damages the indemnity holder is compelled to pay in that suit.',
    'Section 125 gives the indemnity holder the right to recover all damages compelled to be paid in any suit in respect of a matter to which the promise applies.',
    'Thought damages are recoverable only if the indemnifier approved the defence.',
    'The condition about orders and prudence attaches to costs and compromises, not to damages awarded in the suit.',
  ),
  t(
    'An indemnity holder who defends a suit prudently and without disobeying the indemnifier’s orders may recover the costs of the defence.',
    'Section 125 allows costs where the indemnity holder did not contravene the indemnifier’s orders and acted as a prudent person would without any indemnity.',
    'Thought costs of a suit are never recoverable.',
    'Section 125 expressly allows costs when the defence was prudent and not against orders.',
  ),
  t(
    'A sum paid under a prudent compromise of a suit, not contrary to the indemnifier’s orders, may be recovered from the indemnifier.',
    'Section 125 allows sums paid under a compromise that was not contrary to the indemnifier’s orders and was prudent, or that the indemnifier authorised.',
    'Thought only damages fixed by a court are recoverable.',
    'A prudent settlement is recoverable just like damages awarded after trial.',
  ),
  t(
    'The indemnifier’s liability arises once the indemnity holder’s liability has become absolute and certain, even before the indemnity holder has paid anything.',
    'An indemnity is meant to save the indemnity holder from loss, so once the liability is absolute and certain the indemnifier must meet it.',
    'Thought the indemnity holder must first pay and then claim.',
    'Waiting for actual payment would defeat a promise to save the indemnity holder from loss.',
  ),
  f(
    'An indemnity holder may recover the costs of defending a suit even after defending it against the express orders of the indemnifier.',
    'Section 125 allows costs only where the indemnity holder did not contravene the indemnifier’s orders and acted prudently, or where the indemnifier authorised the defence.',
    'Ignored the condition attached to costs.',
    'Costs incurred in disobeying the indemnifier’s orders fall outside Section 125.',
  ),
  f(
    'An indemnity holder can recover from the indemnifier a loss that falls outside the matter covered by the promise of indemnity.',
    'Section 125 rights extend only to suits in respect of a matter to which the promise of indemnity applies.',
    'Read the promise of indemnity as a promise against every loss.',
    'The indemnifier answers only for the matter the promise covers.',
  ),
  f(
    'An indemnity holder who settles a suit against the express orders of the indemnifier may still recover the settlement sum.',
    'Section 125 allows a compromise sum only if the compromise was not contrary to the indemnifier’s orders and was prudent, or was authorised by the indemnifier.',
    'Treated a compromise sum like damages awarded by a court.',
    'Only damages are recoverable without conditions; a compromise against orders is not.',
  ),
  f(
    'An indemnity holder can never recover a sum paid under a compromise; only damages ordered by a court are recoverable.',
    'Section 125 expressly allows sums paid under a prudent compromise that was not contrary to the indemnifier’s orders, or was authorised.',
    'Overlooked the compromise limb of Section 125.',
    'Section 125 lists damages, costs and compromise sums as recoverable, each on its own terms.',
  ),
];

export const tfIndemnityHolderTemplate = tfBankTemplate({
  id: 'L08.tf-indemnity-holder',
  conceptId: 'c2',
  difficulty: 'medium',
  bank: INDEMNITY_HOLDER_BANK,
  hints: ['Section 125 lists three things the indemnity holder may recover.', 'Damages are recoverable outright; costs and compromises carry conditions.'],
});

// ---------------------------------------------------------------- c3: nature and extent of surety's liability

export const SURETY_LIABILITY_BANK: TfStatement[] = [
  t(
    'Unless the contract provides otherwise, the liability of the surety is co-extensive with that of the principal debtor.',
    'Section 128 makes the surety liable to the same extent as the principal debtor, unless the contract provides otherwise.',
    'Thought the surety is liable for less than the debtor by default.',
    'Without a limit in the contract the surety answers for the whole of the debtor’s liability.',
  ),
  t(
    'A surety may limit the guarantee to a fixed sum, and is then liable only up to that sum.',
    'Section 128 applies "unless it is otherwise provided by the contract", so a limit agreed in the guarantee caps the surety’s liability.',
    'Thought a surety is always liable for the whole debt.',
    'The contract can cut the surety’s liability down to an agreed limit.',
  ),
  t(
    'Anything done, or any promise made, for the benefit of the principal debtor may be sufficient consideration to the surety for giving a guarantee.',
    'Section 127 accepts a benefit to the principal debtor, such as a loan or goods on credit, as consideration for the surety’s promise.',
    'Thought the surety must personally receive consideration.',
    'Section 127 is satisfied by a benefit to the principal debtor.',
  ),
  t(
    'A guarantee obtained by the creditor’s misrepresentation about a material part of the transaction is invalid.',
    'Section 142 makes invalid a guarantee obtained by misrepresentation made by the creditor, or with the creditor’s knowledge and assent, about a material part of the transaction.',
    'Thought a signed guarantee binds whatever led to the signing.',
    'Section 142 protects a surety misled about a material part of the transaction.',
  ),
  t(
    'A creditor may sue the surety on the debtor’s default without first suing the principal debtor.',
    'Because Section 128 makes the surety’s liability co-extensive with the debtor’s, it arises on the debtor’s default and the creditor need not first exhaust remedies against the debtor.',
    'Thought the creditor must first proceed against the principal debtor.',
    'Nothing in the Act requires the creditor to sue the principal debtor first.',
  ),
  f(
    'A surety who guarantees a loan without any limit is liable only for the principal amount and not for the interest the debtor owes on it.',
    'Under Section 128 the surety’s liability is co-extensive with the debtor’s, so it covers the interest the debtor owes as well as the principal.',
    'Limited the surety’s liability to the amount lent.',
    'Co-extensive liability covers whatever the debtor owes on the guaranteed debt, interest included.',
  ),
  f(
    'A guarantee is void unless the surety personally receives some consideration from the creditor.',
    'Section 127 accepts anything done or promised for the benefit of the principal debtor as sufficient consideration for the surety.',
    'Looked for consideration flowing to the surety.',
    'The benefit to the principal debtor supports the surety’s promise.',
  ),
  f(
    'A creditor’s silence about a material circumstance can never make a guarantee invalid, because silence is not misrepresentation.',
    'Section 143 makes invalid a guarantee obtained by the creditor keeping silence about a material circumstance.',
    'Treated concealment as harmless silence.',
    'Section 143 deals with guarantees obtained by concealment of material circumstances.',
  ),
  f(
    'The creditor can recover from the surety more than the principal debtor owes on the guaranteed debt.',
    'Section 128 makes the surety’s liability co-extensive with the principal debtor’s, so it cannot exceed what the principal debtor owes on that debt.',
    'Thought a surety can be liable beyond the debt.',
    'The surety secures the debtor’s liability and so cannot owe more than that liability.',
  ),
  f(
    'A surety who signs on the agreed condition that the creditor will not act until a named co-surety also signs is bound even if that person never signs.',
    'Under Section 144 the guarantee is not valid if the named co-surety does not join.',
    'Ignored the condition on which the guarantee was given.',
    'Section 144 makes the joining of the co-surety a condition of validity.',
  ),
];

export const tfSuretyLiabilityTemplate = tfBankTemplate({
  id: 'L08.tf-surety-liability',
  conceptId: 'c3',
  difficulty: 'easy',
  bank: SURETY_LIABILITY_BANK,
  hints: ['Section 128 sets the extent of the surety’s liability.', 'Sections 142 to 144 say when a guarantee is invalid.'],
});

// ---------------------------------------------------------------- c4: continuing guarantee

export const CONTINUING_BANK: TfStatement[] = [
  t(
    'A guarantee that extends to a series of transactions is a continuing guarantee.',
    'Section 129 defines a continuing guarantee as one which extends to a series of transactions.',
    'Thought every guarantee covers just one debt.',
    'Section 129 recognises guarantees that cover a series of transactions.',
  ),
  t(
    'A continuing guarantee may be revoked by the surety at any time, as to future transactions, by notice to the creditor.',
    'Section 130 lets the surety revoke a continuing guarantee as to future transactions by notice to the creditor.',
    'Thought a continuing guarantee binds until its period ends.',
    'Section 130 allows revocation by notice at any time for transactions not yet entered into.',
  ),
  t(
    'In the absence of a contract to the contrary, the death of the surety revokes a continuing guarantee as to future transactions.',
    'Section 131 makes the surety’s death operate as a revocation for transactions after the death, unless the contract says otherwise.',
    'Thought death has no effect on a continuing guarantee.',
    'Section 131 treats the surety’s death as revoking the guarantee for the future.',
  ),
  t(
    'A specific guarantee cannot be revoked once the debt it covers has been incurred.',
    'A specific guarantee covers one debt, so once that debt is incurred there is no future transaction left for a revocation to act on.',
    'Applied the notice rule for continuing guarantees to a specific one.',
    'Section 130 speaks only of continuing guarantees and future transactions.',
  ),
  f(
    'When a surety revokes a continuing guarantee by notice, the surety is freed from liability for transactions entered into before the notice.',
    'Under Section 130 revocation operates only as to future transactions; liability for earlier transactions remains.',
    'Treated revocation as cancelling past liability.',
    'Revocation acts only on transactions after the notice.',
  ),
  f(
    'The death of the surety ends the liability of the surety’s estate even for transactions entered into before the death.',
    'Section 131 revokes a continuing guarantee only as to future transactions, so the estate remains liable for earlier ones.',
    'Treated death as wiping out the guarantee entirely.',
    'Only transactions after the death fall outside the guarantee.',
  ),
  f(
    'A guarantee for a single loan repaid in monthly instalments is a continuing guarantee because several payments are involved.',
    'It is a specific guarantee: it secures one debt, and repayment in instalments does not make it a series of transactions under Section 129.',
    'Mistook instalments for a series of transactions.',
    'Instalments are parts of one debt, not separate transactions.',
  ),
  f(
    'A continuing guarantee with a fixed upper limit becomes a specific guarantee.',
    'The limit only caps the surety’s liability; the guarantee still extends to a series of transactions under Section 129.',
    'Took the limit to fix a single debt.',
    'Whether a guarantee is continuing depends on the series of transactions, not on a ceiling amount.',
  ),
];

export const tfContinuingTemplate = tfBankTemplate({
  id: 'L08.tf-continuing',
  conceptId: 'c4',
  difficulty: 'medium',
  bank: CONTINUING_BANK,
  hints: ['Section 129 defines a continuing guarantee.', 'Revocation under Sections 130 and 131 acts only on future transactions.'],
});

// ---------------------------------------------------------------- c5: discharge of surety

export const DISCHARGE_BANK: TfStatement[] = [
  t(
    'A variance in the terms of the contract between the creditor and the principal debtor, made without the surety’s consent, discharges the surety as to transactions after the variance.',
    'Section 133 discharges the surety as to transactions subsequent to a variance made without the surety’s consent.',
    'Thought only a change in the amount of the debt affects the surety.',
    'Any variance in the terms without consent discharges the surety under Section 133.',
  ),
  t(
    'A contract between the creditor and the principal debtor by which the principal debtor is released discharges the surety.',
    'Section 134 discharges the surety by any contract between the creditor and the principal debtor by which the principal debtor is released.',
    'Thought the surety remains liable after the debtor is released.',
    'The surety’s liability is secondary, so it falls away when the principal debtor is released.',
  ),
  t(
    'A contract between the creditor and the principal debtor to give the principal debtor time discharges the surety, unless the surety assents.',
    'Section 135 discharges the surety where the creditor contracts with the principal debtor to give time, unless the surety assents.',
    'Thought giving time can only help the surety.',
    'Section 135 protects the surety from a binding extension agreed without consent.',
  ),
  t(
    'If the creditor does an act inconsistent with the surety’s rights and the surety’s eventual remedy against the principal debtor is impaired, the surety is discharged.',
    'Section 139 discharges the surety where the creditor’s act or omission, inconsistent with the surety’s rights, impairs the surety’s eventual remedy against the principal debtor.',
    'Thought the creditor owes no duty to the surety.',
    'Section 139 discharges the surety when the creditor’s conduct damages the surety’s remedy.',
  ),
  f(
    'A contract between the creditor and a third person to give the principal debtor time discharges the surety.',
    'Under Section 136 the surety is not discharged where the contract to give time is made with a third person and not with the principal debtor.',
    'Applied Section 135 to an agreement with a third person.',
    'Section 135 needs a contract with the principal debtor; Section 136 covers third persons.',
  ),
  f(
    'Mere forbearance by the creditor to sue the principal debtor discharges the surety.',
    'Under Section 137 mere forbearance to sue, or to enforce any other remedy, does not discharge the surety unless the guarantee provides otherwise.',
    'Treated delay in suing as giving time.',
    'Only a contract to give time discharges the surety; forbearance alone does not.',
  ),
  f(
    'Where there are co-sureties, the release of one of them by the creditor discharges the others.',
    'Under Section 138 the release of one co-surety does not discharge the others.',
    'Treated the co-sureties as one guarantee that falls together.',
    'Section 138 keeps the other co-sureties bound.',
  ),
  f(
    'A surety remains bound after the creditor and the principal debtor raise the rate of interest without the surety’s consent, because the debt guaranteed is the same.',
    'Under Section 133 any variance in the terms of the contract without the surety’s consent discharges the surety as to later transactions.',
    'Thought a change in the rate of interest is not a variance.',
    'A higher rate changes the terms the surety agreed to secure.',
  ),
];

export const tfDischargeTemplate = tfBankTemplate({
  id: 'L08.tf-discharge',
  conceptId: 'c5',
  difficulty: 'medium',
  bank: DISCHARGE_BANK,
  hints: ['Sections 133 to 139 list the ways a surety is or is not discharged.', 'Ask who made the agreement, and whether the surety consented.'],
});

// ---------------------------------------------------------------- c6: rights of surety

export const RIGHTS_BANK: TfStatement[] = [
  t(
    'A surety who pays the guaranteed debt is invested with all the rights the creditor had against the principal debtor.',
    'Section 140 gives a surety who pays all that is due the creditor’s rights against the principal debtor.',
    'Thought the surety has only a personal claim for money.',
    'Section 140 puts the paying surety in the creditor’s place.',
  ),
  t(
    'A surety is entitled to the benefit of every security the creditor holds against the principal debtor when the guarantee is given, whether or not the surety knows of it.',
    'Section 141 gives the surety the benefit of every such security, whether the surety knows of it or not.',
    'Thought the surety must know of a security to claim it.',
    'Section 141 applies whether or not the surety knows of the security.',
  ),
  t(
    'If the creditor loses a security, or parts with it without the surety’s consent, the surety is discharged to the extent of the value of that security.',
    'Section 141 discharges the surety to the extent of the value of the security lost or parted with.',
    'Thought the surety is either wholly bound or wholly free.',
    'The discharge under Section 141 is measured by the value of the security.',
  ),
  t(
    'A surety can recover from the principal debtor whatever the surety has rightfully paid under the guarantee.',
    'Section 145 implies a promise by the principal debtor to indemnify the surety for sums rightfully paid.',
    'Thought the surety needs an express promise from the debtor.',
    'The promise to indemnify the surety is implied by Section 145.',
  ),
  f(
    'A surety who pays the guaranteed debt can recover it from the principal debtor only if the principal debtor expressly promised to repay the surety.',
    'Section 145 implies a promise by the principal debtor to indemnify the surety, so no express promise is needed.',
    'Looked for an express promise from the debtor.',
    'Section 145 supplies the promise by law.',
  ),
  f(
    'A surety can claim the benefit of a security held by the creditor only if the surety knew of it when giving the guarantee.',
    'Section 141 gives the surety the benefit of every security held when the guarantee is given, whether or not the surety knows of it.',
    'Added a condition of knowledge that the Act does not contain.',
    'Section 141 expressly ignores the surety’s knowledge.',
  ),
  f(
    'If the creditor parts with a security without the surety’s consent, the surety is discharged from the whole guarantee however small the security.',
    'Section 141 discharges the surety only to the extent of the value of the security parted with.',
    'Treated the loss of a security as a total discharge.',
    'The discharge is limited to the value of the security.',
  ),
  f(
    'A surety who defends a suit by the creditor without any reasonable ground can recover the costs of that defence from the principal debtor.',
    'Section 145 lets the surety recover only sums rightfully paid; costs of a defence without reasonable ground are not rightfully paid.',
    'Treated every payment by the surety as recoverable.',
    'Section 145 excludes sums paid wrongfully.',
  ),
];

export const tfRightsTemplate = tfBankTemplate({
  id: 'L08.tf-rights-of-surety',
  conceptId: 'c6',
  difficulty: 'medium',
  bank: RIGHTS_BANK,
  hints: ['Section 140: rights against the principal debtor; Section 141: rights to securities.', 'Section 145: the implied promise to indemnify the surety.'],
});

// ---------------------------------------------------------------- c7: co-sureties

export const CO_SURETY_BANK: TfStatement[] = [
  t(
    'Co-sureties for the same debt are liable to contribute equally, unless there is a contract to the contrary.',
    'Section 146 makes co-sureties liable, as between themselves, to pay an equal share of the whole debt or of the part unpaid by the principal debtor.',
    'Thought each co-surety bears what the creditor happens to collect from that surety.',
    'Section 146 shares the burden equally between co-sureties.',
  ),
  t(
    'Co-sureties bound in different sums pay equally as far as the limits of their respective obligations permit.',
    'Section 147 makes co-sureties bound in different sums pay equally, subject to the limit of each one’s obligation.',
    'Thought the shares follow the ratio of the limits.',
    'Section 147 keeps equal shares and uses the limits only as caps.',
  ),
  t(
    'The release of one co-surety by the creditor does not discharge the other co-sureties.',
    'Under Section 138 the other co-sureties remain bound when one is released.',
    'Thought the release of one co-surety frees all.',
    'Section 138 keeps the others bound.',
  ),
  t(
    'A co-surety who pays more than an equal share of the guaranteed debt may recover the excess from the other co-sureties.',
    'Section 146 fixes equal contribution between co-sureties, so one who pays more than an equal share may call on the others for the excess.',
    'Thought a co-surety who pays has a claim only against the principal debtor.',
    'The right of contribution under Section 146 runs between the co-sureties.',
  ),
  f(
    'Co-sureties who give guarantees by separate contracts, without knowing of each other, need not contribute to each other’s payments.',
    'Section 146 applies whether the co-sureties are bound jointly or severally, under one contract or different contracts, and whether or not they know of each other.',
    'Thought contribution needs a joint contract.',
    'Section 146 covers separate contracts and co-sureties unaware of each other.',
  ),
  f(
    'Co-sureties bound in different sums always share the loss in the ratio of the sums for which they are bound.',
    'Section 147 makes them pay equally, subject only to the limit of each one’s obligation.',
    'Shared the loss in the ratio of the limits.',
    'Section 147 shares equally and uses each limit only as a ceiling.',
  ),
  f(
    'A co-surety released by the creditor is also freed from liability to contribute to the other co-sureties.',
    'Section 138 provides that the release does not free the released surety from responsibility to the other sureties.',
    'Treated the creditor’s release as binding the other co-sureties.',
    'The creditor cannot give up the rights the other co-sureties hold.',
  ),
  f(
    'Co-sureties for the same debt always share equally, even when each is bound for a different maximum sum.',
    'Section 147 shares equally only as far as each co-surety’s limit permits; a co-surety never pays beyond that limit.',
    'Ignored the limits of the co-sureties.',
    'A co-surety’s limit caps that co-surety’s share under Section 147.',
  ),
];

export const tfCoSuretiesTemplate = tfBankTemplate({
  id: 'L08.tf-co-sureties',
  conceptId: 'c7',
  difficulty: 'easy',
  bank: CO_SURETY_BANK,
  hints: ['Section 146: equal contribution; Section 147: equal shares within each limit.', 'Section 138 deals with the release of a co-surety.'],
});

// ---------------------------------------------------------------- c1: indemnity or guarantee?

export const IS_INDEMNITY = 'A contract of indemnity: a promise to save the other party from loss, securing no debt of a third person';
export const IS_GUARANTEE = 'A contract of guarantee: a promise to discharge the liability of a third person if that person defaults';

const INDEMNITY_WRONG: CommonError<string>[] = [
  err('A contract of guarantee, because the loss would be caused by a third person', 'Took loss caused by someone else as a guarantee.', 'Section 124 covers loss caused by the promisor or any other person; no third person’s debt is being secured.', true),
  err('A contract of guarantee, because the promisor pays only if a future event happens', 'Took the contingent nature of the promise as a guarantee.', 'An indemnity is also contingent on a loss; what marks a guarantee is a debt of a third person.'),
  err('A contract of guarantee, because the promise is to pay money', 'Treated every promise to pay money as a guarantee.', 'A guarantee secures another person’s liability; paying money to make good a loss is an indemnity.'),
];

const GUARANTEE_WRONG = (written: boolean): CommonError<string>[] => [
  err('A contract of indemnity, because the promisor pays only if a loss is suffered', 'Took the surety’s promise as one to make good a loss.', 'The promise answers for the default of a third person who is primarily liable, which is a guarantee.', true),
  err('A contract of indemnity, because the promise passed only between two people', 'Counted only the people who exchanged the promise.', 'The principal debtor whose liability is secured is the third party to a guarantee.'),
  written
    ? err('No enforceable contract, because the surety receives nothing from the creditor', 'Looked for consideration flowing to the surety.', 'Under Section 127 the benefit given to the principal debtor is consideration for the surety’s promise.')
    : err('No enforceable contract, because a guarantee must be in writing', 'Assumed a guarantee must be written.', 'Section 126 allows a guarantee to be oral or written.'),
];

const indemnity = (facts: (p: Parties) => string, working: string): McqScenario => ({
  facts,
  correct: IS_INDEMNITY,
  wrong: INDEMNITY_WRONG,
  working,
  explanation: `${working} Section 124 defines a contract of indemnity as a promise to save the other party from loss caused by the conduct of the promisor or of any other person.`,
});

const guarantee = (facts: (p: Parties) => string, working: string, written: boolean): McqScenario => ({
  facts,
  correct: IS_GUARANTEE,
  wrong: GUARANTEE_WRONG(written),
  working,
  explanation: `${working} Section 126 defines a contract of guarantee as a promise to perform the promise, or discharge the liability, of a third person in case of that person’s default; it may be oral or written.`,
});

export const KIND_BANK: McqScenario[] = [
  indemnity(
    (p) => `${p.debtor} has lost a fixed deposit receipt issued by ${p.creditor}. Before repaying the deposit without the receipt, ${p.creditor} takes a written promise from ${p.debtor} to make good any loss ${p.creditor} suffers if someone later presents the original receipt.`,
    'Only two parties are involved, and the promise is to make good a possible loss; nobody’s debt is being secured.',
  ),
  indemnity(
    (p) => `${p.debtor} collected rent on behalf of ${p.surety}, and ${p.other} now threatens to sue ${p.debtor}, claiming the rent. ${p.surety} promises ${p.debtor} in writing to make good whatever ${p.debtor} may have to pay as a result of that suit.`,
    'The promise is to save the promisee from loss caused by another person’s conduct; no debt of a third person is guaranteed.',
  ),
  indemnity(
    (p) => `${p.surety} engages ${p.debtor}, an auctioneer, to sell some furniture and promises orally to make good any loss ${p.debtor} may suffer if another person later proves to be the true owner of the furniture.`,
    'The auctioneer is promised protection from loss; no third person owes the auctioneer a debt that is being secured.',
  ),
  indemnity(
    (p) => `${p.surety} sells a used car to ${p.debtor} and promises in writing that, if any person later proves a better claim to the car, ${p.surety} will make good every loss ${p.debtor} suffers as a result.`,
    'The seller promises to protect the buyer from loss; there is no principal debtor whose default is covered.',
  ),
  guarantee(
    (p) => `${p.debtor} wants goods on credit from ${p.supplier}. ${p.surety} writes to ${p.supplier}: “Supply the goods; if ${p.debtor} does not pay for them, I will.”`,
    'The buyer is primarily liable for the price, and the writer answers only on the buyer’s default: three parties.',
    true,
  ),
  guarantee(
    (p) => `${p.creditor} agrees to lend money to ${p.debtor} for a shop only after ${p.surety} says, in the presence of the branch manager, “If ${p.debtor} does not repay, I will.” Nothing is put in writing.`,
    'The borrower is primarily liable to repay, and the promise covers the borrower’s default; an oral guarantee is valid.',
    false,
  ),
  guarantee(
    (p) => `${p.surety} tells ${p.supplier}: “Let ${p.debtor} have goods on credit this season; if ${p.debtor} does not pay, I will.” The promise is never put in writing.`,
    'The buyer owes the price and the promise answers for the buyer’s default; Section 126 allows an oral guarantee.',
    false,
  ),
  guarantee(
    (p) => `${p.surety} signs a letter to ${p.creditor} promising to repay the education loan of ${p.debtor} if ${p.debtor} fails to repay it.`,
    'The student is primarily liable on the loan and the letter answers for the student’s default: a guarantee with three parties.',
    true,
  ),
];

export const mcqKindTemplate: Template = scenarioMcqTemplate({
  id: 'L08.mcq-indemnity-or-guarantee',
  conceptId: 'c1',
  difficulty: 'easy',
  bank: KIND_BANK,
  question: 'What kind of contract is the promise described?',
  hints: ['Is a third person primarily liable for a debt?', 'An indemnity saves from loss; a guarantee answers for another’s default.'],
});

// ---------------------------------------------------------------- c1: differences

const difference = (feature: string, correct: string, wrong: CommonError<string>[], working: string): McqScenario => ({
  facts: () => `Compare a contract of indemnity with a contract of guarantee as to ${feature}.`,
  correct,
  wrong,
  working,
  explanation: working,
});

export const DIFFERENCE_BANK: McqScenario[] = [
  difference(
    'the number of parties',
    'An indemnity has two parties; a guarantee has three',
    [
      err('An indemnity has three parties; a guarantee has two', 'Reversed the two contracts.', 'The indemnifier and the indemnity holder are the only parties to an indemnity; a guarantee adds the principal debtor.', true),
      err('Both have three parties', 'Counted the person who causes the loss as a party to the indemnity.', 'That person is not a party to the contract of indemnity.'),
      err('Both have two parties', 'Counted only the surety and the creditor.', 'The principal debtor is a party to a guarantee.'),
    ],
    'Section 124 involves the indemnifier and the indemnity holder; Section 126 involves the surety, the principal debtor and the creditor.',
  ),
  difference(
    'the nature of the promisor’s liability',
    'The indemnifier’s liability is primary; the surety’s liability is secondary',
    [
      err('The indemnifier’s liability is secondary; the surety’s liability is primary', 'Reversed the two contracts.', 'The surety answers only on the principal debtor’s default, so the surety’s liability is the secondary one.', true),
      err('Both are primarily liable', 'Overlooked the principal debtor who stands in front of the surety.', 'The surety is liable only if the principal debtor defaults.'),
      err('Both are secondarily liable', 'Thought the indemnifier also answers for someone else’s liability.', 'No one stands in front of the indemnifier; the indemnifier’s liability is primary.'),
    ],
    'The indemnifier alone promises to make good the loss, so the liability is primary; the surety answers only for the principal debtor’s default, so the liability is secondary.',
  ),
  difference(
    'the number of contracts',
    'An indemnity is one contract; a guarantee involves three contracts',
    [
      err('An indemnity involves three contracts; a guarantee is one contract', 'Reversed the two contracts.', 'A guarantee links the main debt, the surety’s promise and the debtor’s implied promise to the surety.', true),
      err('Each is a single contract', 'Saw only the surety’s promise to the creditor.', 'A guarantee also involves the main debt and the debtor’s implied promise to indemnify the surety.'),
      err('Each involves three contracts', 'Carried the structure of a guarantee over to an indemnity.', 'An indemnity has only two parties and one contract.'),
    ],
    'An indemnity is a single contract between the indemnifier and the indemnity holder; a guarantee involves the creditor–debtor contract, the surety–creditor contract and the debtor’s implied promise to the surety.',
  ),
  difference(
    'the rights of the promisor after paying',
    'A surety who pays steps into the creditor’s shoes against the principal debtor; an indemnifier who pays cannot sue third parties in the indemnifier’s own name without an assignment',
    [
      err('An indemnifier who pays steps into the indemnity holder’s shoes against third parties; a surety who pays has no claim against anyone', 'Reversed the two contracts.', 'Section 140 gives the paying surety the creditor’s rights; an indemnifier has no such statutory right.', true),
      err('Neither can claim against anyone after paying', 'Overlooked the surety’s rights under Sections 140 and 145.', 'A surety who pays may proceed against the principal debtor.'),
      err('Both automatically take over every right of the person they paid', 'Gave the indemnifier the surety’s right of subrogation.', 'An indemnifier can sue a third party in the indemnifier’s own name only if the rights are assigned.'),
    ],
    'Under Section 140 the paying surety is invested with the creditor’s rights against the principal debtor; an indemnifier has no privity with a third person and can sue only on an assignment.',
  ),
  difference(
    'the form of the contract',
    'Both may be made orally or in writing',
    [
      err('A guarantee must be in writing; an indemnity may be oral', 'Assumed a guarantee must be written.', 'Section 126 says a guarantee may be oral or written.', true),
      err('Both must be in writing', 'Assumed contracts about another’s loss or debt must be written.', 'Neither Section 124 nor Section 126 requires writing.'),
      err('An indemnity must be in writing; a guarantee may be oral', 'Imposed a form on indemnities that the Act does not.', 'An indemnity may be oral or written like any other contract.'),
    ],
    'Section 126 states that a guarantee may be oral or written, and the Act prescribes no form for an indemnity.',
  ),
  difference(
    'the purpose of the contract',
    'An indemnity protects against loss; a guarantee secures a third person’s promise or liability',
    [
      err('An indemnity secures a third person’s liability; a guarantee protects against loss', 'Reversed the two contracts.', 'Securing a third person’s liability on default is what Section 126 describes.', true),
      err('Both only protect against loss', 'Missed the third person’s debt behind a guarantee.', 'A guarantee secures the liability of the principal debtor.'),
      err('Both only secure a third person’s debt', 'Missed that an indemnity needs no third person’s debt.', 'An indemnity protects against loss from the conduct of the promisor or anyone else.'),
    ],
    'Section 124 is about saving the indemnity holder from loss; Section 126 is about securing the performance or liability of a third person on default.',
  ),
];

export const mcqDifferencesTemplate: Template = scenarioMcqTemplate({
  id: 'L08.mcq-differences',
  conceptId: 'c1',
  difficulty: 'medium',
  bank: DIFFERENCE_BANK,
  question: 'Which statement is correct?',
  hints: ['Picture the people involved in each contract.', 'Whose liability comes first in a guarantee?'],
});

// ---------------------------------------------------------------- c4: specific or continuing?

export const IS_CONTINUING = 'A continuing guarantee, because it extends to a series of transactions';
export const IS_SPECIFIC = 'A specific guarantee, because it covers a single debt';

const continuing = (facts: (p: Parties) => string, wrong: CommonError<string>[], working: string): McqScenario => ({
  facts,
  correct: IS_CONTINUING,
  wrong,
  working,
  explanation: `${working} Section 129 calls a guarantee which extends to a series of transactions a continuing guarantee.`,
});

const specific = (facts: (p: Parties) => string, wrong: CommonError<string>[], working: string): McqScenario => ({
  facts,
  correct: IS_SPECIFIC,
  wrong,
  working,
  explanation: `${working} A specific guarantee covers one debt or transaction and ends when that debt is discharged.`,
});

const LIMIT_SLIP = err('A specific guarantee, because it has a fixed upper limit', 'Took the ceiling amount as a single debt.', 'A limit caps the surety’s liability but the guarantee still covers a series of transactions.', true);
const ONE_CREDITOR = err('A specific guarantee, because there is only one creditor', 'Looked at the number of creditors.', 'What matters is the number of transactions covered, not the number of creditors.');
const SIGNED_ONCE = err('A specific guarantee, because the surety signed only once', 'Looked at the number of signatures.', 'One signature can cover a whole series of transactions.');
const INSTALMENT_SLIP = err('A continuing guarantee, because the loan is repaid in instalments', 'Mistook instalments for a series of transactions.', 'Instalments are parts of one debt.', true);
const YEARS_SLIP = err('A continuing guarantee, because it runs for several years', 'Took a long repayment period as a series of transactions.', 'A single debt stays a single debt however long it takes to repay.');
const REVOKE_SLIP = err('A continuing guarantee, because the surety may revoke it at any time', 'Reasoned backwards from a right of revocation the surety does not have.', 'Revocation by notice under Section 130 is available only for a continuing guarantee, which this is not.');

export const CONTINUING_KIND_BANK: McqScenario[] = [
  continuing(
    (p) => `${p.surety} guarantees payment for steel that ${p.supplier} may supply to ${p.debtor} from time to time over the next year, up to a limit of ₹ 5,00,000.`,
    [LIMIT_SLIP, ONE_CREDITOR, SIGNED_ONCE],
    'The guarantee covers every supply made over the year, not one sale; the limit only caps the surety’s liability.',
  ),
  continuing(
    (p) => `${p.surety} guarantees all sums that ${p.debtor} may owe ${p.creditor} on a cash-credit account, up to ₹ 3,00,000, as the account is drawn and repaid.`,
    [LIMIT_SLIP, ONE_CREDITOR, SIGNED_ONCE],
    'A cash-credit account is drawn and repaid again and again, so the guarantee covers a series of transactions.',
  ),
  continuing(
    (p) => `${p.surety} guarantees payment for the rice that ${p.supplier} will supply to ${p.debtor} each month during the coming year, with no limit on the amount.`,
    [
      err('A specific guarantee, because it lasts for a fixed period of one year', 'Took a fixed period as a single debt.', 'Within the year there are many supplies, each a separate transaction.', true),
      ONE_CREDITOR,
      SIGNED_ONCE,
    ],
    'Each monthly supply is a separate transaction, and the guarantee covers them all.',
  ),
  continuing(
    (p) => `${p.creditor} employs ${p.debtor} as a cashier. ${p.surety} guarantees the honest handling by ${p.debtor} of all cash received in that post.`,
    [
      err('A specific guarantee, because it covers one employment', 'Took one job as one transaction.', 'The cashier handles cash again and again, and the guarantee covers each handling.', true),
      ONE_CREDITOR,
      SIGNED_ONCE,
    ],
    'The guarantee extends to every sum the cashier handles, which is a series of transactions.',
  ),
  specific(
    (p) => `${p.creditor} lends ₹ 4,80,000 to ${p.debtor}, repayable in 24 equal monthly instalments, and ${p.surety} guarantees repayment of that loan.`,
    [INSTALMENT_SLIP, YEARS_SLIP, REVOKE_SLIP],
    'There is one loan; the instalments are parts of that one debt.',
  ),
  specific(
    (p) => `${p.surety} guarantees payment of the price of one consignment of paper that ${p.supplier} sells to ${p.debtor}, payable in three months.`,
    [
      err('A continuing guarantee, because the price is paid later', 'Took credit terms as a series of transactions.', 'A single sale on credit is one transaction.', true),
      YEARS_SLIP,
      REVOKE_SLIP,
    ],
    'The guarantee covers one sale and its price, a single debt.',
  ),
  specific(
    (p) => `${p.creditor} lends ₹ 9,00,000 to ${p.debtor} for five years to buy a delivery van, and ${p.surety} guarantees repayment of that loan.`,
    [
      err('A continuing guarantee, because it runs for several years', 'Took a long repayment period as a series of transactions.', 'A single loan stays one debt however long it runs.', true),
      err('A continuing guarantee, because interest falls due every year', 'Took each interest payment as a separate transaction.', 'Interest is part of the one loan guaranteed.'),
      REVOKE_SLIP,
    ],
    'There is one loan for one purpose; the guarantee secures that single debt.',
  ),
];

export const mcqContinuingKindTemplate: Template = scenarioMcqTemplate({
  id: 'L08.mcq-specific-or-continuing',
  conceptId: 'c4',
  difficulty: 'easy',
  bank: CONTINUING_KIND_BANK,
  question: 'What kind of guarantee is this?',
  hints: ['Count the transactions covered, not the payments or the signatures.', 'Section 129 defines a continuing guarantee.'],
});

// ---------------------------------------------------------------- c3: is the guarantee binding?

export const VALIDITY_BANK: McqScenario[] = [
  {
    facts: (p) => `${p.creditor} finds that its cashier, ${p.debtor}, has misappropriated cash. It keeps ${p.debtor} in service and asks ${p.surety} to guarantee ${p.debtor}’s honesty in future, without mentioning the misappropriation. ${p.debtor} later misappropriates again.`,
    correct: 'Not bound: the guarantee was obtained by concealing a material circumstance',
    wrong: [
      err('Bound: silence is not misrepresentation', 'Treated concealment as harmless silence.', 'Section 143 makes invalid a guarantee obtained by keeping silence about a material circumstance.', true),
      err('Bound: the surety could have asked about the cashier’s past', 'Put the burden of discovery on the surety.', 'Section 143 looks at what the creditor concealed, not at what the surety might have asked.'),
      err('Bound: the guarantee covers only future conduct, so the past did not need telling', 'Thought only the future matters.', 'Past dishonesty is plainly material to a guarantee of future honesty.'),
    ],
    working: 'Section 143: a guarantee obtained by the creditor keeping silence about a material circumstance is invalid. The earlier misappropriation was material and was concealed.',
    explanation: 'The creditor concealed the cashier’s earlier misappropriation, a material circumstance, so under Section 143 the guarantee is invalid and the surety is not bound.',
  },
  {
    facts: (p) => `To persuade ${p.surety} to guarantee a loan to ${p.debtor}, ${p.creditor} states that the loan will be secured by a mortgage of ${p.debtor}’s shop. No mortgage is ever taken, and ${p.debtor} defaults.`,
    correct: 'Not bound: the guarantee was obtained by misrepresentation about a material part of the transaction',
    wrong: [
      err('Bound: the surety should have checked the mortgage', 'Put the burden of checking on the surety.', 'Section 142 invalidates a guarantee obtained by the creditor’s misrepresentation about a material part of the transaction.', true),
      err('Bound: the surety’s liability is co-extensive with the debtor’s, and the debtor is still liable', 'Applied Section 128 before asking whether the guarantee was valid.', 'Co-extensive liability assumes a valid guarantee; this one is invalid under Section 142.'),
      err('Bound: the guarantee was signed freely', 'Took free signing as the end of the matter.', 'A guarantee signed on the strength of a misrepresentation is invalid under Section 142.'),
    ],
    working: 'Section 142: a guarantee obtained by misrepresentation by the creditor concerning a material part of the transaction is invalid. The promised mortgage was a material part.',
    explanation: 'The creditor misrepresented that the loan would be secured, a material part of the transaction, so under Section 142 the guarantee is invalid.',
  },
  {
    facts: (p) => `${p.surety} signs a guarantee of ${p.creditor}’s loan to ${p.debtor} on the agreed condition that ${p.creditor} will not act on it until ${p.other} also signs as co-surety. ${p.other} never signs, and ${p.debtor} defaults.`,
    correct: 'Not bound: the condition that the co-surety would join was not met',
    wrong: [
      err('Bound: the guarantee was signed, so the condition does not matter', 'Ignored the condition on which the guarantee was given.', 'Section 144 makes the guarantee invalid if the named co-surety does not join.', true),
      err('Bound, but only for half the debt', 'Split the debt with the intended co-surety.', 'Section 144 makes the guarantee invalid altogether; it is not reduced.'),
      err('Bound: the surety can claim contribution from the intended co-surety', 'Treated the intended co-surety as a co-surety.', 'A person who never signs is not a co-surety, and Section 144 invalidates the guarantee.'),
    ],
    working: 'Section 144: where a guarantee is given on the contract that the creditor shall not act on it until another person joins as co-surety, it is not valid if that person does not join.',
    explanation: 'The intended co-surety never joined, so under Section 144 the guarantee is not valid.',
  },
  {
    facts: (p) => `${p.supplier} agrees to sell goods on credit to ${p.debtor} only if ${p.surety} guarantees payment. ${p.surety} gives the guarantee and ${p.supplier} delivers the goods. ${p.debtor} does not pay.`,
    correct: 'Bound: the credit given to the principal debtor is consideration for the guarantee',
    wrong: [
      err('Not bound: the surety received nothing in return', 'Looked for consideration flowing to the surety.', 'Section 127: anything done for the benefit of the principal debtor is sufficient consideration to the surety.', true),
      err('Not bound: the creditor must first sue the principal debtor', 'Thought the creditor must exhaust remedies against the debtor.', 'The surety’s liability is co-extensive and arises on default.'),
      err('Not bound: no debt existed when the guarantee was given', 'Thought only an existing debt can be guaranteed.', 'A guarantee may secure a debt that is yet to arise.'),
    ],
    working: 'Section 127: anything done, or any promise made, for the benefit of the principal debtor may be sufficient consideration to the surety. Selling on credit to the buyer is such a thing.',
    explanation: 'The goods were supplied on credit because of the guarantee, which is consideration under Section 127, so the surety is bound.',
  },
  {
    facts: (p) => `${p.debtor} already owes ${p.supplier} for goods delivered last month. Some weeks later, without ${p.supplier} doing or promising anything further for ${p.debtor}, ${p.surety} signs a guarantee of that debt. ${p.debtor} does not pay.`,
    correct: 'Not bound: nothing was done or promised for the principal debtor in return for the guarantee',
    wrong: [
      err('Bound: a guarantee needs no consideration', 'Forgot that a guarantee is a contract.', 'Section 127 shows that a guarantee needs consideration, which can be a benefit to the principal debtor.', true),
      err('Bound: the earlier delivery of goods is consideration for the guarantee', 'Used a benefit given before, and apart from, the guarantee.', 'The delivery was not made in return for the guarantee, so it cannot support it.'),
      err('Bound: the guarantee is in writing and signed', 'Took writing as a substitute for consideration.', 'Writing does not supply the missing consideration for a guarantee.'),
    ],
    working: 'Section 127 needs something done or promised for the principal debtor in return for the guarantee. Here the supplier did nothing further after the guarantee.',
    explanation: 'The debt already existed and the supplier gave nothing new for the guarantee, so there is no consideration under Section 127 and the guarantee is void.',
  },
];

export const mcqValidityTemplate: Template = scenarioMcqTemplate({
  id: 'L08.mcq-guarantee-binding',
  conceptId: 'c3',
  difficulty: 'medium',
  bank: VALIDITY_BANK,
  question: 'Is the surety bound by the guarantee?',
  hints: ['Sections 142 to 144 say when a guarantee is invalid.', 'Section 127 deals with consideration for a guarantee.'],
});

// ---------------------------------------------------------------- c5: is the surety discharged?

const NO_CONSENT_SLIP = err('Discharged: the surety did not consent', 'Thought any step taken without the surety’s consent discharges the surety.', 'Only the acts listed in Sections 133 to 135, 139 and 141 discharge the surety; this is not one of them.');
const DELAY_SLIP = err('Discharged: any delay by the creditor prejudices the surety', 'Treated every delay as a discharge.', 'A delay or arrangement that does not bind the creditor to the principal debtor leaves the surety liable.');

/** Three wrong options for a not-discharged scenario: the key slip and two more that fit its facts. */
const NOT_DISCHARGED_WRONG = (key: CommonError<string>, others: CommonError<string>[] = [NO_CONSENT_SLIP, DELAY_SLIP]): CommonError<string>[] => [key, ...others];

const DISCHARGED_WRONG = (key: CommonError<string>): CommonError<string>[] => [
  key,
  err('Not discharged: the surety is liable until the debt is paid', 'Treated the surety’s liability as fixed whatever the creditor does.', 'Sections 133 to 139 list acts of the creditor that end the surety’s liability.'),
  err('Not discharged: only a release of the principal debtor discharges a surety', 'Knew only Section 134.', 'Variance, giving time and impairing the surety’s remedy also discharge the surety.'),
];

export const DISCHARGED_BANK: McqScenario[] = [
  {
    facts: (p) => `${p.creditor} lent money to ${p.debtor} on the guarantee of ${p.surety}. When ${p.debtor} defaulted, ${p.creditor} and ${p.debtor} agreed in writing to extend the time for repayment by six months. ${p.surety} was not told.`,
    correct: 'Discharged: the creditor contracted with the principal debtor to give time without the surety’s consent',
    wrong: DISCHARGED_WRONG(err('Not discharged: the debt itself is unchanged', 'Looked only at the amount of the debt.', 'Section 135 discharges the surety when the creditor contracts with the principal debtor to give time, unless the surety assents.', true)),
    working: 'Section 135: a contract between the creditor and the principal debtor to give time discharges the surety unless the surety assents.',
    explanation: 'The extension was a binding contract with the principal debtor made without the surety’s assent, so Section 135 discharges the surety.',
  },
  {
    facts: (p) => `${p.creditor} lent money to ${p.debtor} on the guarantee of ${p.surety}. When ${p.debtor} defaulted, ${p.creditor} agreed with ${p.other}, a friend of ${p.debtor}, to give ${p.debtor} three more months. ${p.surety} was not told.`,
    correct: 'Not discharged: the agreement to give time was made with a third person, not the principal debtor',
    wrong: NOT_DISCHARGED_WRONG(err('Discharged: the creditor agreed to give the principal debtor time', 'Applied Section 135 to an agreement with a third person.', 'Section 136 keeps the surety liable where the agreement to give time is made with a third person.', true)),
    working: 'Section 136: where a contract to give time to the principal debtor is made by the creditor with a third person, and not with the principal debtor, the surety is not discharged.',
    explanation: 'The agreement was with a friend of the debtor, a third person, so under Section 136 the surety remains liable.',
  },
  {
    facts: (p) => `${p.debtor} defaulted on a loan from ${p.creditor} guaranteed by ${p.surety}. For two years ${p.creditor} did not sue ${p.debtor}, though it could have done so at any time, and made no agreement with anyone about the delay.`,
    correct: 'Not discharged: mere forbearance to sue does not discharge the surety',
    wrong: NOT_DISCHARGED_WRONG(err('Discharged: the creditor delayed suing the principal debtor', 'Treated forbearance as giving time.', 'Section 137 says mere forbearance to sue does not discharge the surety.', true)),
    working: 'Section 137: mere forbearance by the creditor to sue the principal debtor or to enforce any other remedy does not discharge the surety, unless the guarantee provides otherwise.',
    explanation: 'There was only forbearance, with no contract to give time, so under Section 137 the surety remains liable.',
  },
  {
    facts: (p) => `${p.surety} guaranteed a loan by ${p.creditor} to ${p.debtor} at 10% interest a year. Later ${p.creditor} and ${p.debtor} agreed to raise the rate to 13% a year, without ${p.surety}’s consent. ${p.debtor} then defaulted.`,
    correct: 'Discharged: the terms were varied without the surety’s consent',
    wrong: DISCHARGED_WRONG(err('Not discharged: a change in the rate of interest is not a change in the debt', 'Thought only a change in the principal is a variance.', 'Section 133 discharges the surety on any variance in the terms made without consent.', true)),
    working: 'Section 133: any variance, made without the surety’s consent, in the terms of the contract between the principal debtor and the creditor discharges the surety as to transactions after the variance. The guarantee covers this one loan, whose terms were changed, so the surety is discharged from it.',
    explanation: 'Raising the rate of interest varied the terms of the guaranteed loan without the surety’s consent, so Section 133 discharges the surety.',
  },
  {
    facts: (p) => `${p.debtor} owed ${p.creditor} ₹ 6,00,000 under a loan guaranteed by ${p.surety}. ${p.creditor} agreed with ${p.debtor} to accept ₹ 4,00,000 in full settlement and released ${p.debtor} from the rest. ${p.creditor} now claims the balance from ${p.surety}.`,
    correct: 'Discharged: the creditor released the principal debtor',
    wrong: [
      err('Not discharged: the creditor released only the principal debtor, not the surety', 'Treated the surety’s liability as independent of the debtor’s.', 'Section 134 discharges the surety by any contract between the creditor and the principal debtor by which the principal debtor is released.', true),
      err('Not discharged: the surety is liable until the debt is paid', 'Treated the surety’s liability as fixed whatever the creditor does.', 'Once the principal debtor is released there is no debt left for the surety to answer for.'),
      err('Not discharged: a surety is freed only by paying the debt', 'Thought payment is the only way a surety is freed.', 'Sections 133 to 139 list acts of the creditor that end the surety’s liability, release of the principal debtor among them.'),
    ],
    working: 'Section 134: the surety is discharged by any contract between the creditor and the principal debtor by which the principal debtor is released.',
    explanation: 'The settlement released the principal debtor from the balance, so under Section 134 the surety is discharged from it.',
  },
  {
    facts: (p) => `${p.surety} and ${p.other} were co-sureties for ${p.debtor}’s loan from ${p.creditor}. ${p.creditor} released ${p.other} from the guarantee. ${p.debtor} then defaulted, and ${p.creditor} sues ${p.surety}.`,
    correct: 'Not discharged: releasing one co-surety does not discharge the others',
    wrong: NOT_DISCHARGED_WRONG(err('Discharged: the release of a co-surety releases all co-sureties', 'Treated the co-sureties as falling together.', 'Section 138 says the release of one co-surety does not discharge the others.', true), [
      NO_CONSENT_SLIP,
      err('Discharged: releasing the co-surety impaired the surety’s right to contribution', 'Applied Section 139 to the release of a co-surety.', 'Under Section 138 the released co-surety stays answerable to the other co-sureties for contribution, so the surety’s remedy is not impaired.'),
    ]),
    working: 'Section 138: where there are co-sureties, a release by the creditor of one of them does not discharge the others.',
    explanation: 'Only the other co-surety was released, so under Section 138 the surety sued remains liable.',
  },
  {
    facts: (p) => `${p.creditor} lent money to ${p.debtor} on the guarantee of ${p.surety}. Before the due date, ${p.creditor} and ${p.debtor} agreed to extend the repayment date, and ${p.surety} gave written consent to the extension. ${p.debtor} then defaulted.`,
    correct: 'Not discharged: the surety consented to the extension',
    wrong: NOT_DISCHARGED_WRONG(err('Discharged: the creditor contracted with the principal debtor to give time', 'Ignored the surety’s assent.', 'Section 135 does not discharge a surety who assents to the extension.', true), [
      err('Discharged: the surety’s consent counts only if it is written into the guarantee itself', 'Thought assent must be given in the original guarantee.', 'Section 135 asks only whether the surety assents to the contract to give time, and a later written consent is assent.'),
      DELAY_SLIP,
    ]),
    working: 'Section 135 discharges the surety only where the surety has not assented to the contract to give time.',
    explanation: 'The surety consented to the extension in writing, so the surety remains liable.',
  },
  {
    facts: (p) => `${p.creditor} engaged ${p.debtor} to build a warehouse, paying in stages, and promised ${p.surety}, who guaranteed completion, to hold back one-fifth of each payment until the work was finished. ${p.creditor} paid ${p.debtor} in full before completion, and ${p.debtor} abandoned the work.`,
    correct: 'Discharged: the creditor’s act impaired the surety’s eventual remedy',
    wrong: DISCHARGED_WRONG(err('Not discharged: the promise to hold back payments did not concern the surety', 'Overlooked the duty the creditor owed the surety.', 'Section 139 discharges the surety where the creditor’s act inconsistent with the surety’s rights impairs the surety’s eventual remedy.', true)),
    working: 'Section 139: if the creditor does an act inconsistent with the rights of the surety, or omits a duty owed to the surety, and the surety’s eventual remedy against the principal debtor is impaired, the surety is discharged.',
    explanation: 'The held-back fifth would have been available to the surety; paying it out impaired the surety’s remedy, so Section 139 discharges the surety.',
  },
];

export const mcqDischargedTemplate: Template = scenarioMcqTemplate({
  id: 'L08.mcq-surety-discharged',
  conceptId: 'c5',
  difficulty: 'medium',
  version: 2,
  bank: DISCHARGED_BANK,
  question: 'Is the surety discharged?',
  hints: ['Who made the agreement: the principal debtor or a third person?', 'Did the surety consent?'],
});

export const theoryTemplates: Template[] = [
  tfDefinitionsTemplate,
  tfIndemnityHolderTemplate,
  tfSuretyLiabilityTemplate,
  tfContinuingTemplate,
  tfDischargeTemplate,
  tfRightsTemplate,
  tfCoSuretiesTemplate,
  mcqKindTemplate,
  mcqDifferencesTemplate,
  mcqContinuingKindTemplate,
  mcqValidityTemplate,
  mcqDischargedTemplate,
];

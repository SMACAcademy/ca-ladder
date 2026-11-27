/**
 * A04 Ledger and trial balance: question templates. The templates live in helper files so each stays
 * readable; only this file is picked up by the catalogue (it matches the generator-file pattern).
 */
import type { Template } from '../api';
import { ledgerTemplates } from './A04.ledger';
import { theoryTemplates } from './A04.theory';
import { trialTemplates } from './A04.trial';

export const templates: Template[] = [...ledgerTemplates, ...trialTemplates, ...theoryTemplates];

/**
 * L10 Agency: question templates.
 * The templates live in helper files so each stays readable; only this file is picked up by the
 * catalogue (it matches the generator-file pattern).
 */
import type { Template } from '../api';
import { amountTemplates } from './L10.amounts';
import { caseTemplates } from './L10.cases';
import { scenarioTemplates } from './L10.scenarios';
import { statementTemplates } from './L10.statements';

export const templates: Template[] = [...statementTemplates, ...scenarioTemplates, ...amountTemplates, ...caseTemplates];

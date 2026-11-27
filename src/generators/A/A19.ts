/**
 * A19 Dissolution of firms and LLPs including piecemeal distribution: question templates.
 * The templates live in helper files so each stays readable; only this file is picked up by the
 * catalogue (it matches the generator-file pattern).
 */
import type { Template } from '../api';
import { dissolutionTemplates } from './A19.dissolution';
import { insolvencyTemplates } from './A19.insolvency';
import { piecemealTemplates } from './A19.piecemeal';

export const templates: Template[] = [...dissolutionTemplates, ...insolvencyTemplates, ...piecemealTemplates];

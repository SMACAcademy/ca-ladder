import type { Template } from '../api';
import { adjustmentTemplates } from './A16.adjustment';
import { theoryTemplates } from './A16.theory';
import { valuationTemplates } from './A16.valuation';

/** Every template of A16 Goodwill in partnership. */
export const templates: Template[] = [...valuationTemplates, ...adjustmentTemplates, ...theoryTemplates];

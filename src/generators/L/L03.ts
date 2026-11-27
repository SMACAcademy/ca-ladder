/**
 * L03 Consideration: question templates.
 * The templates live in helper files so each stays readable; only this file is picked up by the
 * catalogue (it matches the generator-file pattern).
 */
import type { Template } from '../api';
import { basicsTemplates } from './L03.basics';
import { exceptionTemplates } from './L03.exceptions';
import { privityTemplates } from './L03.privity';

export const templates: Template[] = [...basicsTemplates, ...privityTemplates, ...exceptionTemplates];

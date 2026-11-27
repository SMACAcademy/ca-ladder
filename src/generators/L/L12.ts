/**
 * L12 Conditions and warranties (Sale of Goods Act, 1930): question templates. The templates live in
 * helper files grouped by concept; only this file is picked up by the catalogue (it matches the
 * generator-file pattern).
 */
import type { Template } from '../api';
import { caveatTemplates } from './L12.caveat';
import { impliedTemplates } from './L12.implied';
import { termsTemplates } from './L12.terms';

export const templates: Template[] = [...termsTemplates, ...impliedTemplates, ...caveatTemplates];

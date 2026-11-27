/**
 * A03 Journal entries and the accounting equation, including GST: question templates. The templates
 * live in helper files; only this file is picked up by the catalogue.
 */
import type { Template } from '../api';
import { basicsTemplates } from './A03.basics';
import { entryTemplates } from './A03.entries';
import { equationTemplates } from './A03.equation';
import { gstTemplates } from './A03.gst';

export const templates: Template[] = [...basicsTemplates, ...equationTemplates, ...entryTemplates, ...gstTemplates];

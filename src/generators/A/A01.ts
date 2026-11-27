/**
 * A01 Meaning and scope of accounting; concepts, principles and conventions: question templates.
 * The templates live in helper files grouped by concept; only this file is picked up by the
 * catalogue (it matches the generator-file pattern).
 */
import type { Template } from '../api';
import { basicsTemplates } from './A01.basics';
import { conceptsTemplates } from './A01.concepts';
import { conventionsTemplates } from './A01.conventions';

export const templates: Template[] = [...basicsTemplates, ...conceptsTemplates, ...conventionsTemplates];

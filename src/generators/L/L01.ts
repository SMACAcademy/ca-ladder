/**
 * L01 Indian regulatory framework: question templates.
 * The templates live in helper files so each stays readable; only this file is picked up by the
 * catalogue (it matches the generator-file pattern).
 */
import type { Template } from '../api';
import { bodyTemplates } from './L01.bodies';
import { courtTemplates } from './L01.courts';
import { lawTemplates } from './L01.law';

export const templates: Template[] = [...lawTemplates, ...courtTemplates, ...bodyTemplates];

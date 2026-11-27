/**
 * A05 Subsidiary books and cash book including petty cash: question templates.
 * The templates live in helper files so each stays readable; only this file is picked up by the
 * catalogue.
 */
import type { Template } from '../api';
import { bookTemplates } from './A05.books';
import { cashTemplates } from './A05.cash';
import { pettyTemplates } from './A05.petty';

export const templates: Template[] = [...bookTemplates, ...cashTemplates, ...pettyTemplates];

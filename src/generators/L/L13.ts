/**
 * L13 Transfer of ownership and delivery: question templates.
 * The templates live in helper files so each stays readable; only this file is picked up by the
 * catalogue (it matches the generator-file pattern).
 */
import type { Template } from '../api';
import { deliveryTemplates } from './L13.delivery';
import { propertyTemplates } from './L13.property';
import { riskTemplates } from './L13.risk';
import { titleTemplates } from './L13.title';

export const templates: Template[] = [...propertyTemplates, ...riskTemplates, ...titleTemplates, ...deliveryTemplates];

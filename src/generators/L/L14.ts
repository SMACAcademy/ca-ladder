/**
 * L14 Unpaid seller and auction sale: question templates.
 * The templates live in helper files so each stays readable; only this file is picked up by the
 * catalogue (it matches the generator-file pattern).
 */
import type { Template } from '../api';
import { auctionTemplates } from './L14.auction';
import { buyerTemplates } from './L14.buyer';
import { resaleTemplates } from './L14.resale';
import { sellerTemplates } from './L14.seller';
import { taxTemplates } from './L14.tax';
import { transitTemplates } from './L14.transit';

export const templates: Template[] = [...sellerTemplates, ...transitTemplates, ...resaleTemplates, ...buyerTemplates, ...auctionTemplates, ...taxTemplates];

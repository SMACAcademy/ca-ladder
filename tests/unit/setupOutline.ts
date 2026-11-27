import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import type { Outline } from '@/content/types';
import { setOutline } from '@/ui/outline';

// Screens load the outline over the network; unit tests start with the generated one already in place.
setOutline(JSON.parse(readFileSync(fileURLToPath(new URL('../../src/generated/outline.json', import.meta.url)), 'utf8')) as Outline);

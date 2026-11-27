import type { Server } from 'node:http';

/** Content types by extension; anything else is sent as bytes. */
export const CONTENT_TYPES: Record<string, string>;

/** An HTTP server for the static export in `dir` (a folder URL ending in "/" gets its index.html), under `prefix` ('' or '/name'). */
export function createStaticServer(dir: string, prefix?: string): Server;

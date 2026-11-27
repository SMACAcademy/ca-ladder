import type { NextConfig } from 'next';

// The sub-path the site is served under: '' locally and in tests, '/<repository>' on GitHub Pages.
const basePath = process.env.NEXT_PUBLIC_BASE_PATH ?? '';
if (!/^(\/[a-z0-9-]+)?$/.test(basePath)) throw new Error(`NEXT_PUBLIC_BASE_PATH must be '' or '/name', not "${basePath}"`);

const nextConfig: NextConfig = {
  output: 'export',
  trailingSlash: true,
  images: { unoptimized: true },
  ...(basePath ? { basePath } : {}),
  // Always inlined (as '' when unset) so test-only code is dropped from production builds.
  env: { NEXT_PUBLIC_TEST_MODE: process.env.NEXT_PUBLIC_TEST_MODE ?? '', NEXT_PUBLIC_BASE_PATH: basePath },
};

export default nextConfig;

import { defineConfig, globalIgnores } from 'eslint/config';
import nextVitals from 'eslint-config-next/core-web-vitals';
import nextTs from 'eslint-config-next/typescript';

/**
 * Import-direction layering, enforced with `no-restricted-imports`.
 *
 * Each restricted directory lists the layers it may NOT import. A layer is
 * blocked both through the `@/` alias (`@/<layer>/...`, which maps to
 * `src/<layer>/...`) and through relative paths that climb to a sibling layer
 * (`../**\/<layer>/...`). Allowed layers are simply absent from the list.
 *
 * Only `src/storage/**` may import `dexie`.
 */
const LAYERS = [
  'engine',
  'content',
  'generators',
  'generated',
  'learning',
  'play',
  'storage',
  'ui',
  'test',
  'sw',
];

const DEXIE = {
  paths: [
    {
      name: 'dexie',
      message: 'Only src/storage/** may import dexie. Go through the storage API.',
    },
  ],
  patterns: [
    {
      group: ['dexie/**', 'dexie-*'],
      message: 'Only src/storage/** may import dexie. Go through the storage API.',
    },
  ],
};

/**
 * Build the rule options for a directory.
 * @param {string} dir        label used in messages
 * @param {string[]} forbid   layers this directory may not import
 * @param {{ allowDexie?: boolean, exceptions?: string[] }} [opts]
 *   exceptions: sub-paths of a forbidden layer that stay importable,
 *   written as `storage/types`.
 */
function layering(dir, forbid, { allowDexie = false, exceptions = [] } = {}) {
  const excepted = new Set(exceptions.map((e) => e.split('/')[0]));
  const group = [];
  const paths = [];
  for (const layer of forbid) {
    const alias = `@/${layer}`;
    const rel = `../**/${layer}`;
    if (excepted.has(layer)) {
      // gitignore semantics cannot re-include a file under an excluded
      // directory, so ban the directory's contents rather than the directory.
      group.push(`${alias}/*`, `${alias}/*/**`, `${rel}/*`, `${rel}/*/**`);
      paths.push({ name: alias, message: `${dir} may only import ${exceptions.join(', ')} from this layer.` });
    } else {
      group.push(alias, `${alias}/**`, rel, `${rel}/**`);
    }
  }
  // Re-include allowed sub-paths (negation must come after the bans).
  for (const path of exceptions) {
    group.push(`!@/${path}`, `!../**/${path}`);
  }
  const patterns = [
    {
      group,
      message: `${dir} may not import from this layer. See the import direction rules in the project plan.`,
    },
  ];
  if (!allowDexie) {
    patterns.push(...DEXIE.patterns);
    paths.push(...DEXIE.paths);
  }
  return {
    'no-restricted-imports': ['error', { paths, patterns }],
  };
}

const all = (...layers) => LAYERS.filter((l) => !layers.includes(l));

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  globalIgnores([
    '.next/**',
    'out/**',
    'build/**',
    'coverage/**',
    'playwright-report/**',
    'test-results/**',
    '.work/**',
    'next-env.d.ts',
    // Flat config does not read .gitignore: private and scratch folders are
    // listed here so they are never linted.
    'BookRef/**',
    'prompt/**',
    '.superpowers/**',
    'scratch/**',
    'tmp/**',
    // Other sessions' git worktrees live here.
    '.claude/**',
    // Keypad Coach is a standalone page kept as written (its script was inline until split out);
    // numpad.spec and its in-page self-test cover it.
    'public/numpad/**',
  ]),

  // Everywhere: nothing outside src/storage may import dexie.
  // (app/, src/ui, src/test, scripts/, tests/ are otherwise unrestricted.)
  {
    files: ['**/*.{js,mjs,cjs,ts,tsx,mts}'],
    rules: {
      'no-restricted-imports': [
        'error',
        { paths: DEXIE.paths, patterns: DEXIE.patterns },
      ],
    },
  },

  // src/engine: no other src module at all. The `@/` alias is banned outright;
  // relative imports may only stay inside src/engine.
  {
    files: ['src/engine/**/*.{ts,tsx}'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          paths: DEXIE.paths,
          patterns: [
            {
              group: ['@/*', '@/**'],
              message: 'src/engine may not use the @/ alias. It imports nothing from the rest of src/.',
            },
            {
              group: all('engine').flatMap((l) => [`../**/${l}`, `../**/${l}/**`]),
              message: 'src/engine may not import from any other src module.',
            },
            ...DEXIE.patterns,
          ],
        },
      ],
    },
  },

  // src/generators and src/content: engine, content, generators only.
  {
    files: ['src/generators/**/*.{ts,tsx}', 'src/content/**/*.{ts,tsx}'],
    rules: layering('src/generators and src/content', all('engine', 'content', 'generators')),
  },

  // src/storage: content (types and schema) plus dexie and zod only.
  {
    files: ['src/storage/**/*.{ts,tsx}'],
    rules: layering('src/storage', all('content', 'storage'), { allowDexie: true }),
  },

  // src/learning: engine, generators, content, generated, and storage/types only.
  {
    files: ['src/learning/**/*.{ts,tsx}'],
    rules: layering(
      'src/learning',
      all('engine', 'generators', 'content', 'generated', 'learning'),
      { exceptions: ['storage/types'] },
    ),
  },

  // src/play: the learning set plus src/learning.
  {
    files: ['src/play/**/*.{ts,tsx}'],
    rules: layering(
      'src/play',
      all('engine', 'generators', 'content', 'generated', 'learning', 'play'),
      { exceptions: ['storage/types'] },
    ),
  },

  // The service worker template runs in a worker; the build script fills in __PRECACHE__.
  {
    files: ['src/sw/**/*.js'],
    languageOptions: {
      sourceType: 'script',
      globals: {
        self: 'readonly',
        caches: 'readonly',
        fetch: 'readonly',
        Request: 'readonly',
        Response: 'readonly',
        URL: 'readonly',
        __PRECACHE__: 'readonly',
      },
    },
  },

  // Dynamic import() and require() would bypass the static layering rules, so
  // they are banned outright in every layered directory.
  {
    files: [
      'src/engine/**/*.{ts,tsx}',
      'src/generators/**/*.{ts,tsx}',
      'src/content/**/*.{ts,tsx}',
      'src/storage/**/*.{ts,tsx}',
      'src/learning/**/*.{ts,tsx}',
      'src/play/**/*.{ts,tsx}',
    ],
    rules: {
      'no-restricted-syntax': [
        'error',
        {
          selector: 'ImportExpression',
          message:
            'Dynamic import() bypasses the layering rules. Lazy loading goes through src/generated/catalogue.ts.',
        },
        {
          selector: "CallExpression[callee.name='require']",
          message:
            'require() bypasses the layering rules. Lazy loading goes through src/generated/catalogue.ts.',
        },
      ],
    },
  },
]);

export default eslintConfig;

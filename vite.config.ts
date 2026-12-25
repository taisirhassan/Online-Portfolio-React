import { readFileSync, statSync } from 'node:fs';

import tailwindcss from '@tailwindcss/vite';
import { tanstackRouter } from '@tanstack/router-plugin/vite';
import react from '@vitejs/plugin-react';
import { defineConfig, lazyPlugins, type Plugin } from 'vite-plus';

// `vp preview` serves the production Content-Security-Policy from netlify.toml, so a policy
// that blocks something shows up locally before it ships
const csp = readFileSync(new URL('./netlify.toml', import.meta.url), 'utf8').match(
  /^Content-Security-Policy = "(.+)"$/m,
)?.[1];

const build = new URL('./build/', import.meta.url);

const isFile = (path: string) =>
  statSync(new URL(`.${path}`, build), { throwIfNoEntry: false })?.isFile() ?? false;

/** Makes `vp preview` choose a file for each address the way Netlify does */
const netlifyRouting: Plugin = {
  name: 'netlify-routing',
  configurePreviewServer: (server) => {
    server.middlewares.use((req, res, next) => {
      const { pathname, search } = new URL(req.url ?? '/', 'http://localhost');
      const page = pathname === '/' ? '/index.html' : `${pathname.replace(/\/$/, '')}.html`;
      if (isFile(page)) req.url = page + search;
      else if (!isFile(pathname)) {
        res.statusCode = 404;
        res.setHeader('Content-Type', 'text/html');
        if (csp) res.setHeader('Content-Security-Policy', csp);
        res.end(readFileSync(new URL('404.html', build)));
        return;
      }
      next();
    });
  },
};

export default defineConfig({
  fmt: {
    printWidth: 100,
    singleQuote: true,
    sortImports: true,
    sortTailwindcss: {
      stylesheet: './src/styles/global.css',
      functions: ['cn', 'tv'],
    },
    ignorePatterns: ['build', 'pnpm-lock.yaml', 'src/routeTree.gen.ts'],
  },
  lint: {
    plugins: ['react', 'typescript', 'oxc', 'unicorn', 'import', 'jsx-a11y', 'promise'],
    options: {
      typeAware: true,
      typeCheck: true,
    },
    categories: {
      correctness: 'error',
      suspicious: 'warn',
      perf: 'warn',
    },
    ignorePatterns: ['build', 'src/routeTree.gen.ts'],
    rules: {
      'react/rules-of-hooks': 'error',
      'react/exhaustive-deps': 'warn',
      'react/only-export-components': [
        'warn',
        {
          allowConstantExport: true,
        },
      ],
      'react/react-in-jsx-scope': 'off',
      'typescript/consistent-type-imports': 'error',
      'typescript/no-explicit-any': 'error',
      'typescript/no-floating-promises': 'error',
      'typescript/no-misused-promises': 'error',
      'typescript/await-thenable': 'error',
      'typescript/require-await': 'error',
      'typescript/return-await': 'error',
      'typescript/no-unnecessary-type-assertion': 'error',
      'typescript/no-unnecessary-condition': 'warn',
      'typescript/no-unnecessary-template-expression': 'error',
      'typescript/switch-exhaustiveness-check': 'error',
      'typescript/prefer-nullish-coalescing': 'warn',
      'typescript/prefer-optional-chain': 'warn',
      'typescript/restrict-template-expressions': 'error',
      'typescript/no-base-to-string': 'error',
      'typescript/no-unsafe-argument': 'error',
      'typescript/no-unsafe-assignment': 'error',
      'typescript/no-unsafe-call': 'error',
      'typescript/no-unsafe-member-access': 'error',
      'typescript/no-unsafe-return': 'error',
      'typescript/only-throw-error': 'error',
      'typescript/prefer-promise-reject-errors': 'error',
      'typescript/consistent-return': 'off',
      'import/no-cycle': 'error',
      'import/no-duplicates': 'error',
      'unicorn/prefer-node-protocol': 'error',
      'unicorn/prefer-at': 'warn',
      'unicorn/prefer-string-replace-all': 'warn',
      'unicorn/no-useless-spread': 'warn',
      'import/no-unassigned-import': [
        'warn',
        {
          allow: ['**/*.css', '@fontsource*/**'],
        },
      ],
      'jsx-a11y/prefer-tag-over-role': 'off',
      'vite-plus/prefer-vite-plus-imports': 'error',
    },
    overrides: [
      {
        files: ['src/routes/**'],
        rules: {
          'react/only-export-components': 'off',
        },
      },
      {
        // A test is a list of steps, and each waits for the one before
        files: ['tests/**'],
        rules: {
          'no-await-in-loop': 'off',
        },
      },
    ],
    jsPlugins: [
      {
        name: 'vite-plus',
        specifier: 'vite-plus/oxlint-plugin',
      },
    ],
  },
  // lazyPlugins skips loading plugins for `vp check`/`lint`/`fmt`
  plugins: lazyPlugins(() => [
    // Must run before the React plugin so route generation and code splitting work
    tanstackRouter({ target: 'react', autoCodeSplitting: true }),
    // React Compiler runs natively (oxc-transform-react, a Rust port) in the same pass as JSX,
    // TypeScript stripping and Fast Refresh; no Babel involved. It skips components that break
    // the Rules of React without reporting them; oxlint's rules-of-hooks catches the common case
    react({ compiler: true }),
    tailwindcss(),
    netlifyRouting,
  ]),
  server: {
    port: 3000,
    open: true,
  },
  preview: {
    headers: csp ? { 'Content-Security-Policy': csp } : {},
  },
  build: {
    outDir: 'build',
    // Read and removed by scripts/prerender.ts
    manifest: true,
    // The lazily loaded three.js scene chunk is ~1 MB on its own; that's expected
    chunkSizeWarningLimit: 1500,
  },
});

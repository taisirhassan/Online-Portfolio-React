// Fails if React Compiler skipped (didn't memoize) any component or hook. The native compiler
// (oxc-transform-react, the same one the Vite plugin runs) bails out silently, e.g. on `??=`,
// so this makes a skipped component show up in `pnpm check` instead of only in performance.
import { globSync, readFileSync } from 'node:fs';

import { transformSync } from 'oxc-transform-react';

const skipped: string[] = [];

for (const file of globSync('src/**/*.{ts,tsx}', { exclude: ['src/routeTree.gen.ts'] })) {
  const { code } = transformSync(file, readFileSync(file, 'utf8'), {
    reactCompiler: { target: '19' },
    jsx: { runtime: 'automatic' },
  });

  // Top-level declarations, one chunk each (the codebase declares components as top-level consts)
  for (const chunk of code.split(/^(?=(?:export )?(?:const|function) )/m)) {
    const name = /^(?:export )?(?:const|function) ([A-Z]\w*|use[A-Z]\w*)\b/.exec(chunk)?.[1];
    if (!name) continue;
    const body = chunk.slice(chunk.indexOf(name) + name.length);
    // Only functions that render JSX or call hooks have anything for the compiler to memoize
    const isReactFunction =
      /=>|function/.test(body.slice(0, 200)) && /\b_?jsxs?\(|\buse[A-Z]\w*\(/.test(body);
    if (isReactFunction && !/\b_c\d*\(\d+\)/.test(body)) skipped.push(`${file}: ${name}`);
  }
}

if (skipped.length > 0) {
  console.error(`React Compiler skipped:\n  ${skipped.join('\n  ')}`);
  process.exit(1);
}
console.log('React Compiler memoized every component and hook');

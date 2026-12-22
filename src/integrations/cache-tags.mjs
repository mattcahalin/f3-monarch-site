// Replaces the manual "bump the ?v= tag" step (tools/README.md).
// After each build, every reference like `js/beatdown-generator.js?v=e0a1899d` in the built
// HTML gets its tag set to the first 8 hex digits of the file's MD5, the same value the old
// sed command produced. A file that has not changed keeps the same tag, so phones only
// re-download what actually changed.
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const TAG = /([A-Za-z0-9_./-]+\.[A-Za-z0-9]+)\?v=[0-9a-f]{8}\b/g;

function walk(dir) {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    const p = path.join(dir, e.name);
    return e.isDirectory() ? walk(p) : [p];
  });
}

export default function cacheTags() {
  return {
    name: 'cache-tags',
    hooks: {
      'astro:build:done': ({ dir, logger }) => {
        const root = fileURLToPath(dir);
        const md5 = new Map();
        const hashOf = (rel) => {
          if (!md5.has(rel)) {
            const file = path.join(root, rel);
            md5.set(rel, fs.existsSync(file)
              ? crypto.createHash('md5').update(fs.readFileSync(file)).digest('hex').slice(0, 8)
              : null);
          }
          return md5.get(rel);
        };
        let count = 0;
        for (const file of walk(root).filter((f) => f.endsWith('.html'))) {
          const html = fs.readFileSync(file, 'utf8');
          const out = html.replace(TAG, (m, rel) => {
            const h = hashOf(rel.replace(/^\.?\//, ''));
            if (!h) return m;
            count++;
            return `${rel}?v=${h}`;
          });
          if (out !== html) fs.writeFileSync(file, out);
        }
        logger.info(`cache tags set on ${count} file references`);
      },
    },
  };
}

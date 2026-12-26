// Static files every region serves (shared/public): copied into each region's build, and served by the dev server.
// A region's own public/ file of the same name wins.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = fileURLToPath(new URL('../public/', import.meta.url));
const TYPES = { '.js': 'text/javascript', '.json': 'application/json', '.svg': 'image/svg+xml' };

export default function sharedPublic() {
  return {
    name: 'shared-public',
    hooks: {
      'astro:server:setup': ({ server }) => {
        server.middlewares.use((req, res, next) => {
          const file = path.join(ROOT, decodeURIComponent(req.url.split(/[?#]/)[0]));
          if (!file.startsWith(ROOT) || !fs.existsSync(file) || !fs.statSync(file).isFile()) return next();
          res.setHeader('Content-Type', TYPES[path.extname(file)] || 'application/octet-stream');
          fs.createReadStream(file).pipe(res);
        });
      },
      'astro:build:done': ({ dir }) => fs.cpSync(ROOT, fileURLToPath(dir), { recursive: true, force: false }),
    },
  };
}

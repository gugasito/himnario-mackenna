import { readFileSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, resolve } from 'node:path';
import { spawnSync } from 'node:child_process';

const root = fileURLToPath(new URL('../../', import.meta.url));
const pointer = resolve(root, '.harness2/latest-review.json');
if (!existsSync(pointer)) {
  console.error('Primero ejecuta npm run harness:review para generar un informe completo.');
  process.exit(1);
}
const { report } = JSON.parse(readFileSync(pointer, 'utf8'));
const result = spawnSync(resolve(root, 'node_modules/.bin/playwright'), ['show-report', dirname(report), '--host', '127.0.0.1'], { cwd: root, stdio: 'inherit' });
process.exit(result.status ?? 1);

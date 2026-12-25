// Builds the addon into prebuilds/<target>/native.node.
//   node build.mjs [--rust-target <triple> --node-target <name>]
import { spawnSync } from 'node:child_process';
import { copyFileSync, mkdirSync } from 'node:fs';
import { parseArgs } from 'node:util';

const { values } = parseArgs({
  options: {
    'rust-target': { type: 'string' },
    'node-target': { type: 'string', default: `${process.platform}-${process.arch}` },
  },
});
const cwd = import.meta.dirname ?? new URL('.', import.meta.url).pathname;
const out = `prebuilds/${values['node-target']}`;
const args = ['build', '--locked', '--release', '--message-format=json-render-diagnostics'];
if (values['rust-target']) args.push('--target', values['rust-target']);

const cargo = spawnSync('cargo', args, {
  cwd,
  encoding: 'utf8',
  maxBuffer: 1 << 28,
  stdio: ['ignore', 'pipe', 'inherit'],
});
if (cargo.error) throw cargo.error;
if (cargo.status !== 0) process.exit(cargo.status ?? 1);
const library = cargo.stdout
  .split('\n')
  .filter(Boolean)
  .map((line) => JSON.parse(line))
  .filter((message) => message.reason === 'compiler-artifact' && message.target.name === 'typescript_local_ai_native')
  .flatMap((message) => message.filenames)
  .find((file) => /\.(dylib|so|dll)$/.test(file));
mkdirSync(`${cwd}/${out}`, { recursive: true });
copyFileSync(library, `${cwd}/${out}/native.node`);
console.log(`${out}/native.node`);

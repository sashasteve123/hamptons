// Bundles a preview entry into dist/preview-<name>[-<tag>].html (development only).
//   node tools/preview.mjs room            -> dist/preview-room.html
//   node tools/preview.mjs room shops      -> dist/preview-room-shops.html (so several people can work at once)
import { build } from 'esbuild';
import { writeFileSync } from 'fs';
const name = process.argv[2] || 'people', tag = process.argv[3];
const r = await build({ entryPoints: [`tools/preview/${name}.js`], bundle: true, write: false, format: 'iife', target: 'es2020', loader: { '.json': 'json' } });
const file = `dist/preview-${name}${tag ? '-' + tag : ''}.html`;
writeFileSync(file, `<!doctype html><meta charset=utf-8><body><script>${r.outputFiles[0].text}</script>`);
console.log('built', file);

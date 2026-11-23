// Build a world into a single page plus its people art: node tools/build.mjs hamptons
// Output: dist/<world>/index.html and dist/<world>/art/people/*
import { build } from 'esbuild';
import { mkdirSync, writeFileSync, readdirSync, copyFileSync, readFileSync, existsSync } from 'fs';
const name = process.argv[2] || 'hamptons', out = `dist/${name}`;
mkdirSync(`${out}/art/people`, { recursive: true });
const r = await build({ entryPoints: [`worlds/${name}/main.js`], bundle: true, write: false, format: 'iife', target: 'es2020', minify: process.argv.includes('--min'), loader: { '.json': 'json' }, legalComments: 'none' });
// hand-made portraits (art/portraits/<character id>.png|.jpg|.webp) replace the restyled ones
const pdir = `worlds/${name}/art/portraits`, portraits = existsSync(pdir) ? readdirSync(pdir).filter(f => /\.(png|jpe?g|webp)$/i.test(f)) : [];
if (portraits.length) { mkdirSync(`${out}/art/portraits`, { recursive: true }); for (const f of portraits) copyFileSync(`${pdir}/${f}`, `${out}/art/portraits/${f}`); }
const js = r.outputFiles[0].text.replace(/<\/script/gi, '<\\/script');
const title = { hamptons: 'The Hamptons' }[name] || name;
writeFileSync(`${out}/index.html`, `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>${title}</title>
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,400;0,500;0,600;1,400;1,500&family=Playfair+Display:ital,wght@0,500;0,600;1,500;1,600&display=swap">
<style>html,body{margin:0;height:100%;background:#16121a}#game{position:fixed;inset:0}</style>
</head><body><div id="game"></div><script>window.__PORTRAITS=${JSON.stringify(portraits)}</script><script>${js}</script></body></html>`);
// the same game as an artifact page body (the host adds the doctype, head and body around it)
writeFileSync(`${out}/artifact.html`, `<title>${title}</title>
<meta name="description" content="A free-roam life sim of an East End summer.">
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,400;0,500;0,600;1,400;1,500&family=Playfair+Display:ital,wght@0,500;0,600;1,500;1,600&display=swap">
<style>:root{color-scheme:dark}html,body{height:100%;margin:0;background:#16121a;overflow:hidden;overscroll-behavior:none}#game{position:fixed;inset:0}</style>
<div id="game"></div><script>window.__PORTRAITS=${JSON.stringify(portraits)}</script><script>${js}</script>`);
let n = 0; for (const f of readdirSync(`worlds/${name}/art/people`)) { copyFileSync(`worlds/${name}/art/people/${f}`, `${out}/art/people/${f}`); n++; }
console.log(`built ${out}/index.html (${(js.length / 1024).toFixed(0)} KB script) + ${n} art files`);

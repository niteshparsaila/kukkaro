import { build } from 'esbuild';
import { writeFile, readFile } from 'node:fs/promises';
const { outputFiles } = await build({
  stdin: {
    contents:
      "import {createRoot} from 'react-dom/client';import Kukkaro from './components/Kukkaro';import './app/style.css';createRoot(document.getElementById('app')).render(<Kukkaro standalone/>);",
    resolveDir: process.cwd(),
    loader: 'jsx',
  },
  bundle: true,
  minify: true,
  jsx: 'automatic',
  define: { 'process.env.NODE_ENV': '"production"' },
  outdir: 'dist',
  write: false,
  loader: { '.woff2': 'dataurl', '.webp': 'dataurl' },
});
const content = (ext) => outputFiles.find((f) => f.path.endsWith(ext)).text;
const licenses = await Promise.all(
  ['dm-sans', 'fredoka', 'plus-jakarta-sans'].map((name) =>
    readFile('node_modules/@fontsource-variable/' + name + '/LICENSE', 'utf8'),
  ),
);
await writeFile(
  process.argv[2] || 'Kukkaro.html',
  '<!doctype html><html lang="en-IN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><title>Kukkaro | Phase 2 · Delight</title><style>' +
    content('.css') +
    '</style></head><body><div id="app"></div><script>' +
    content('.js').replaceAll('</script', '<\\/script') +
    '</script><!--' +
    licenses.join('\\n').replaceAll('--', '- -') +
    '--></body></html>',
);

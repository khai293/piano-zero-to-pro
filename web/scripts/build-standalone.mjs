import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import esbuild from 'esbuild';
import { build as viteBuild } from 'vite';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);
const webRoot = resolve(__dirname, '..');
const outHtmlPath = resolve(webRoot, '..', 'piano-zero-to-pro.html');

async function buildStandaloneHtml() {
  // 1. Run Vite build to compile Tailwind CSS v4 cleanly into dist/assets/*.css
  await viteBuild({
    root: webRoot,
    logLevel: 'warn',
  });

  const assetsDir = resolve(webRoot, 'dist', 'assets');
  const cssFiles = readdirSync(assetsDir)
    .filter((file) => file.endsWith('.css'))
    .sort();

  if (cssFiles.length === 0) {
    throw new Error('No compiled CSS file found in dist/assets/');
  }

  const compiledCss = cssFiles
    .map((file) => readFileSync(join(assetsDir, file), 'utf8'))
    .join('\n');

  // 2. Bundle React/TSX entry as a single self-contained IIFE script for file:// compatibility
  const bundleResult = await esbuild.build({
    entryPoints: [resolve(webRoot, 'src', 'main.tsx')],
    bundle: true,
    minify: true,
    format: 'iife',
    globalName: 'PianoZeroToProApp',
    target: ['es2020'],
    jsx: 'automatic',
    write: false,
    loader: {
      '.webp': 'dataurl',
      '.png': 'dataurl',
    },
    define: {
      'process.env.NODE_ENV': '"production"',
    },
    plugins: [
      {
        name: 'ignore-css-imports',
        setup(pluginBuild) {
          pluginBuild.onResolve({ filter: /\.css$/ }, (args) => ({
            path: args.path,
            namespace: 'ignore-css',
          }));
          pluginBuild.onLoad({ filter: /.*/, namespace: 'ignore-css' }, () => ({
            contents: '',
            loader: 'js',
          }));
        },
      },
    ],
  });

  const jsOutput = bundleResult.outputFiles?.[0]?.text;
  if (!jsOutput) {
    throw new Error('esbuild failed to produce JavaScript output');
  }

  // 3. Construct self-contained HTML without any external script or stylesheet links
  const baseHtml = readFileSync(resolve(webRoot, 'index.html'), 'utf8');
  const strippedHtml = baseHtml
    .replace(/<script\s+type="module"\s+src="\/src\/main\.tsx"><\/script>\s*/gi, '')
    .replace(/<link\b[^>]*rel="(?:preconnect|stylesheet)"[^>]*>\s*/gi, '');

  const safeCss = compiledCss.replace(/<\/style/gi, '<\\/style');
  const safeJs = jsOutput.replace(/<\/script/gi, '<\\/script');

  const withCss = strippedHtml.replace(
    /<\/head>/i,
    () => `  <style>\n${safeCss}\n    </style>\n  </head>`,
  );
  const finalHtml = withCss.replace(
    /<\/body>/i,
    () => `    <script>\n${safeJs}\n    </script>\n  </body>`,
  );

  if (/<script[^>]+src=/i.test(finalHtml) || /<link[^>]+stylesheet/i.test(finalHtml)) {
    throw new Error('Standalone HTML still contains external script or stylesheet references');
  }

  writeFileSync(outHtmlPath, finalHtml, 'utf8');
  const sizeKb = (Buffer.byteLength(finalHtml, 'utf8') / 1024).toFixed(1);
  console.log(`Built standalone HTML: ${outHtmlPath} (${sizeKb} kB)`);
}

buildStandaloneHtml().catch((err) => {
  console.error(err);
  process.exit(1);
});

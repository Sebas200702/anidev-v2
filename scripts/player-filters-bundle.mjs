/**
 * Bundles one filter backend for the browser side of the filter scripts.
 */
import { dirname, resolve } from 'node:path'

/** Folder of the filter pipeline. */
export const FILTERS_ROOT = new URL(
  '../src/domains/player/filters/',
  import.meta.url
).pathname.replace(/^\/([A-Za-z]:)/, '$1')

// Vite resolves `?raw` imports (the vendored shaders); Bun needs a hint.
const rawText = {
  name: 'raw-text',
  setup(build) {
    build.onResolve({ filter: /\?raw$/ }, (args) => ({
      path: resolve(dirname(args.importer), args.path.replace(/\?raw$/, '')),
      namespace: 'raw-text',
    }))
    build.onLoad({ filter: /.*/, namespace: 'raw-text' }, async (args) => ({
      contents: `export default ${JSON.stringify(await Bun.file(args.path).text())}`,
      loader: 'js',
    }))
  },
}

/** Module text of the `webgpu` or `webgl2` backend. */
export async function bundleBackend(kind) {
  const built = await Bun.build({
    entrypoints: [
      `${FILTERS_ROOT}${kind === 'webgpu' ? 'webgpu' : 'webgl'}/index.ts`,
    ],
    target: 'browser',
    format: 'esm',
    plugins: [rawText],
  })
  if (!built.success) throw new Error(built.logs.join('\n'))
  return built.outputs[0].text()
}

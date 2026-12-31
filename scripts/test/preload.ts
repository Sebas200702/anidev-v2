/**
 * What Vite used to inject for specs: the version define and the shader loader.
 *
 * @module scripts/test/preload
 */
import { plugin } from 'bun'
import pkg from '../../package.json' with { type: 'json' }

Object.assign(globalThis, { __APP_VERSION__: pkg.version })

plugin({
  name: 'anime4k-shaders',
  setup(build) {
    build.onLoad({ filter: /\.glsl(\?raw)?$/ }, async (args) => ({
      exports: {
        default: await Bun.file(args.path.replace(/\?raw$/, '')).text(),
      },
      loader: 'object',
    }))
  },
})

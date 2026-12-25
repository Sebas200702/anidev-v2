// Client chunk groups of the production build (`rolldownOptions.output`).

/** Fewer importers than this and a module keeps Rolldown's default chunk. */
const MIN_IMPORTERS = 8

/**
 * `react-runtime`: one shared React runtime chunk (react + react-dom +
 * scheduler) so every island reuses it. zustand and the Tabler icon factory
 * get their own names: their `react.mjs` / `createReactComponent` files would
 * otherwise yield extra `*react*` chunks that the client budget counts as
 * duplicate runtimes.
 *
 * `shell` and `shared` merge the modules that many entries import, instead of
 * a hundred chunks of a few hundred bytes each with their own import and
 * export boilerplate. `shell` holds the DOM-only ones, which pages without the
 * player (login, register, onboarding) load: it must not import React, so it
 * leaves out `shared/hooks` and every `.tsx`. `shared` holds the rest of the
 * eager shell. Vite's preload helper has its own chunk so that a dynamic
 * import on those pages does not pull `shared` in.
 *
 * Re-measure the eager bytes of each page before changing a test or the
 * number: at 7 or less, code only lazy islands need (party session, queue
 * column, manga sources) joins `shared` and every page pays for it.
 */
export const CHUNK_GROUPS = [
  {
    name: 'react-runtime',
    test: /node_modules[\\/](react|react-dom|scheduler)[\\/]/,
    priority: 20,
  },
  {
    name: 'zustand-store',
    test: /node_modules[\\/]zustand[\\/]/,
    priority: 10,
  },
  {
    name: 'tabler-icon-base',
    test: /node_modules[\\/]@tabler[\\/]icons-react[\\/].*createReactComponent/,
    priority: 10,
  },
]

/**
 * Added in the client environment only: they exist to save downloaded bytes,
 * and in the server build they would change the module evaluation order for
 * nothing. Vite appends them to {@link CHUNK_GROUPS}.
 */
export const CLIENT_CHUNK_GROUPS = [
  {
    name: 'preload-helper',
    test: /vite[\\/]preload-helper/,
    priority: 30,
  },
  {
    name: 'shell',
    test: /[\\/]src[\\/](shared[\\/](components|utils)[\\/].*|domains[\\/]settings[\\/](constants|utils[\\/].*)|domains[\\/]party[\\/](session[\\/]memory|utils[\\/]parse-player-page))\.ts$/,
    priority: 2,
    minShareCount: MIN_IMPORTERS,
  },
  {
    name: 'shared',
    test: /^(?!.*node_modules).*[\\/]src[\\/].*\.tsx?$|node_modules[\\/]@tabler[\\/]icons-react[\\/]/,
    priority: 1,
    minShareCount: MIN_IMPORTERS,
  },
]

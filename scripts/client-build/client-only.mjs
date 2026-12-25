/**
 * Restricts a Vite plugin to the client environment: the client budget counts
 * only what the browser downloads, and the server output stays as it is.
 *
 * @template {object} T
 * @param {T} plugin
 */
export const clientOnly = (plugin) => ({
  ...plugin,
  /** @param {{ name: string }} environment */
  applyToEnvironment: (environment) => environment.name === 'client',
})

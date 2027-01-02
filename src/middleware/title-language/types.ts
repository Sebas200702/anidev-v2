/**
 * The slice of Bun's `HTMLRewriter` the title rewrite uses (`@types/bun` is
 * not installed, see `server/bun.d.ts`).
 *
 * @module middleware/title-language/types
 */
export interface RewriterElement {
  getAttribute(name: string): string | null
  setAttribute(name: string, value: string): unknown
  setInnerContent(content: string, options?: { html?: boolean }): unknown
}

declare global {
  class HTMLRewriter {
    on(
      selector: string,
      handlers: { element: (element: RewriterElement) => void }
    ): this
    transform(response: Response): Response
  }
}

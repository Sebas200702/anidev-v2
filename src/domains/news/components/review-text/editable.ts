/**
 * A text of the article that is edited where it is read. Plain text only: the
 * browser strips what is pasted.
 *
 * @module domains/news/components/review-text/editable
 */
export const editable = (label: string) => ({
  contenteditable: 'plaintext-only' as const,
  role: 'textbox',
  'aria-label': label,
  spellcheck: true,
})

export const EDITABLE =
  'rounded-editorial outline-offset-4 hover:outline-border-strong hover:outline-2 hover:outline-dashed focus:outline-brand-500 focus:outline-2 focus:outline-solid'

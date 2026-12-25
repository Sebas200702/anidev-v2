/**
 * The server markup `confirm.astro` renders, as far as the script reads it.
 *
 * @module shared/__tests__/components/confirm/support
 */
export const markup = `
  <button id="anchor">Trigger</button>
  <dialog data-confirm-dialog>
    <span data-confirm-caret></span>
    <h2 id="confirm-title" data-confirm-title></h2>
    <p id="confirm-body" data-confirm-body></p>
    <button data-confirm-cancel></button>
    <button data-confirm-alternative hidden></button>
    <button data-confirm-accept></button>
  </dialog>`

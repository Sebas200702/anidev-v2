/**
 * Mirrors the lobby's code field into its cells.
 *
 * @module domains/party/components/code-input/script
 */
export const initCodeInput = (): (() => void) | undefined => {
  const field = document.querySelector<HTMLElement>('[data-code-input]')
  const input = field?.querySelector('input')
  if (!field || !input) return undefined
  const cells = [...field.querySelectorAll<HTMLElement>('[data-code-cell]')]

  const draw = () => {
    const typed = input.value.toUpperCase()
    cells.forEach((cell, index) => {
      const character = typed[index]
      cell.textContent = character ?? cell.dataset.codeCell ?? ''
      cell.toggleAttribute('data-typed', Boolean(character))
    })
  }
  draw()
  input.addEventListener('input', draw)
  return () => input.removeEventListener('input', draw)
}

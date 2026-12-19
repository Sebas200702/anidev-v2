/**
 * Pieces of the body of a system email. Each escapes the text it gets.
 *
 * @module lib/email/template/blocks
 * @remarks
 * Tables and inline styles: Gmail and Outlook drop most of a style sheet.
 */
import { COLORS, FONT_BODY, FONT_HEADING, getAssetUrl } from './constants'
import { escapeHtml } from './escape'
import type { EmailChip } from './types'

export const paragraph = (text: string): string =>
  `<p style="margin:0;font-family:${FONT_BODY};font-size:16px;line-height:25px;color:${COLORS.muted};">${escapeHtml(text)}</p>`

/**
 * Code to copy. One tap selects it whole, and the gaps are only CSS, so it
 * is pasted without spaces.
 */
export const codeBlock = (code: string): string => `
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">
  <tr><td align="center" bgcolor="${COLORS.surface}" style="background:${COLORS.surface};border:2px solid ${COLORS.accent};border-radius:4px;padding:18px 8px;">
    <div class="code" style="padding-left:12px;font-family:${FONT_HEADING};font-size:42px;line-height:50px;font-weight:700;letter-spacing:12px;color:${COLORS.text};-webkit-user-select:all;user-select:all;">${escapeHtml(code)}</div>
  </td></tr>
</table>`

/** Facts in a row; they wrap on phones. */
export const chips = (items: EmailChip[]): string => {
  const chip = ({ icon, text }: EmailChip) => {
    const iconUrl = getAssetUrl(`icon-${icon}.png`)
    return `<span style="display:inline-block;margin:0 18px 6px 0;font-family:${FONT_HEADING};font-size:13px;line-height:18px;color:${COLORS.muted};white-space:nowrap;"><img src="${iconUrl}" width="16" height="16" alt="" style="display:inline-block;vertical-align:-3px;margin-right:7px;border:0;">${escapeHtml(text)}</span>`
  }
  return `<div>${items.map(chip).join('')}</div>`
}

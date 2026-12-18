/**
 * Frame shared by the system emails: logo, card with a picture on top,
 * safety note and footer.
 *
 * @module lib/email/template/render
 */
import {
  CARD_WIDTH,
  COLORS,
  FONT_BODY,
  FONT_HEADING,
  getAssetUrl,
  SITE_URL,
} from './constants'
import { escapeHtml } from './escape'
import type { EmailContent } from './types'

const FONTS_URL =
  'https://fonts.googleapis.com/css2?family=Kode+Mono:wght@400;700&amp;family=Nunito+Sans:wght@400;600&amp;display=swap'

/** The frame of the card takes 2px on each side. */
const IMAGE_WIDTH = CARD_WIDTH - 4
const IMAGE_HEIGHT = 232

const STYLES = `:root{color-scheme:dark;supported-color-schemes:dark}
@media (max-width:600px){.body{padding:4px 22px 26px!important}.title{font-size:25px!important;line-height:31px!important}.code{font-size:34px!important;letter-spacing:8px!important;padding-left:8px!important}}`

const row = (html: string, gap: number) =>
  `<tr><td style="padding-top:${gap}px;">${html}</td></tr>`

/** Builds the whole HTML document of an email. */
export const renderEmail = (content: EmailContent): string => {
  const { subject, preheader, image, title, blocks, safetyNote } = content
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="color-scheme" content="dark">
<meta name="supported-color-schemes" content="dark">
<title>${escapeHtml(subject)}</title>
<link href="${FONTS_URL}" rel="stylesheet">
<style>${STYLES}</style>
</head>
<body style="margin:0;padding:0;background:${COLORS.surface};">
<div style="display:none;max-height:0;overflow:hidden;opacity:0;mso-hide:all;">${escapeHtml(preheader)}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" bgcolor="${COLORS.surface}" style="background:${COLORS.surface};">
<tr><td align="center" style="padding:32px 14px;">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:${CARD_WIDTH}px;">
    <tr><td style="padding-bottom:18px;"><img src="${getAssetUrl('logo.png')}" width="132" height="36" alt="AniDev" style="display:block;border:0;font-family:${FONT_HEADING};font-size:22px;font-weight:700;color:${COLORS.text};"></td></tr>
    <tr><td bgcolor="${COLORS.raised}" style="background:${COLORS.raised};border:2px solid ${COLORS.border};border-radius:4px;box-shadow:6px 6px 0 0 ${COLORS.accent};">
      <img src="${getAssetUrl(image)}" width="${IMAGE_WIDTH}" height="${IMAGE_HEIGHT}" alt="" style="display:block;width:100%;height:auto;border:0;">
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">
      <tr><td class="body" style="padding:4px 36px 30px;">
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">
          <tr><td><h1 class="title" style="margin:0;font-family:${FONT_HEADING};font-size:30px;line-height:37px;font-weight:700;letter-spacing:-1px;color:${COLORS.text};">${escapeHtml(title)}</h1></td></tr>
          ${blocks.map((block, index) => row(block, index === 0 ? 10 : 22)).join('')}
        </table>
      </td></tr>
      </table>
    </td></tr>
    <tr><td style="padding-top:28px;">
      <table role="presentation" cellpadding="0" cellspacing="0" border="0"><tr>
        <td valign="top" width="16" style="width:16px;padding-top:2px;"><img src="${getAssetUrl('icon-shield.png')}" width="16" height="16" alt="" style="display:block;border:0;"></td>
        <td style="padding-left:10px;font-family:${FONT_BODY};font-size:14px;line-height:21px;color:${COLORS.muted};">${escapeHtml(safetyNote)}</td>
      </tr></table>
    </td></tr>
    <tr><td style="padding-top:20px;font-family:${FONT_BODY};font-size:13px;line-height:20px;color:${COLORS.muted};">
      <a href="${SITE_URL}" style="color:${COLORS.accentText};text-decoration:none;font-weight:600;">AniDev</a> sent this email on its own. Nobody reads the replies.
    </td></tr>
  </table>
</td></tr>
</table>
</body>
</html>`
}

/**
 * Tiny element builder: satori takes React-like trees, and the cards need
 * no React runtime.
 *
 * @module domains/seo/services/og-image/template/h
 */
import type { CSSProperties } from 'react'

export type OgNode = string | OgElement | null | false
export interface OgElement {
  type: string
  props: {
    style?: CSSProperties
    children?: OgNode | OgNode[]
    [k: string]: unknown
  }
}

/** `div` with `display: flex` (satori requires it for multi-child boxes). */
export const box = (
  style: CSSProperties,
  ...children: OgNode[]
): OgElement => ({
  type: 'div',
  props: { style: { display: 'flex', ...style }, children },
})

/** `img` with explicit size. */
export const img = (
  src: string,
  width: number,
  height: number,
  style: CSSProperties = {}
): OgElement => ({
  type: 'img',
  props: { src, width, height, style: { width, height, ...style } },
})

/** Absolutely positioned flex box. */
export const abs = (style: CSSProperties, ...children: OgNode[]): OgElement =>
  box({ position: 'absolute', ...style }, ...children)

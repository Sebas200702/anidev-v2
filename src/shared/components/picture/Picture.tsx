/**
 * Picture for React islands: the markup contract of `picture.astro`, built
 * from the same {@link resolvePicture} view model.
 *
 * @module shared/components/picture/Picture
 * @remarks
 * The delegated listeners of `./script` settle the image; `is-loaded` is also
 * kept in state because React rewrites `class` whenever `imageStyles` changes
 * and would otherwise bring the hatch plate back over a loaded image.
 */
import {
  type CSSProperties,
  type ReactNode,
  type SyntheticEvent,
  useEffect,
  useRef,
  useState,
} from 'react'
import { resolvePicture } from './model'
import {
  HIDE_ON_ERROR_ATTRIBUTE,
  initPictures,
  PICTURE_ATTRIBUTE,
} from './script'
import type { PictureProps } from './types'

/** Props of the React `Picture`: the Astro ones plus the image's handlers. */
export interface ReactPictureProps extends PictureProps {
  onLoad?: (event: SyntheticEvent<HTMLImageElement>) => void
  onError?: (event: SyntheticEvent<HTMLImageElement>) => void
  /** Inline style of the `<img>` (e.g. a transform computed per render). */
  imgStyle?: CSSProperties
  draggable?: boolean
}

/** Image with the AniDev hatch plate; same props as the Astro `Picture`. */
export function Picture(props: Readonly<ReactPictureProps>) {
  const view = resolvePicture(props)
  const imageRef = useRef<HTMLImageElement>(null)
  const [loaded, setLoaded] = useState(false)

  // biome-ignore lint/correctness/useExhaustiveDependencies: a new source restarts loading
  useEffect(() => {
    initPictures()
    const node = imageRef.current
    setLoaded(Boolean(node?.complete && node.naturalWidth > 0))
  }, [view.src])

  const image = (
    <img
      ref={imageRef}
      alt={props.alt}
      {...imgProps(view, props)}
      {...view.attrs}
      {...{ [PICTURE_ATTRIBUTE]: '' }}
    />
  )
  return (
    <figure
      className={loaded ? `${view.figureClass} is-loaded` : view.figureClass}
      style={parseStyle(view.figureStyle)}
      {...(view.hideOnError ? { [HIDE_ON_ERROR_ATTRIBUTE]: '' } : {})}
    >
      {view.initials && (
        <span aria-hidden="true" className="media-initials">
          <span data-letters={view.initials} />
        </span>
      )}
      {view.initials && !view.src ? null : <Themed view={view}>{image}</Themed>}
    </figure>
  )
}

/** Adds the light-scheme source when the image has one. */
const Themed = ({
  view,
  children,
}: {
  view: ReturnType<typeof resolvePicture>
  children: ReactNode
}) =>
  view.lightSrcset ? (
    <picture className="contents">
      <source
        media="(prefers-color-scheme: light)"
        srcSet={view.lightSrcset}
        sizes={view.sizes}
      />
      {children}
    </picture>
  ) : (
    children
  )

const imgProps = (
  view: ReturnType<typeof resolvePicture>,
  props: ReactPictureProps
) => ({
  className: view.imgClass,
  src: view.src,
  srcSet: view.srcset,
  sizes: view.sizes,
  width: view.width,
  height: view.height,
  loading: view.loading,
  fetchPriority: view.fetchPriority,
  referrerPolicy: view.referrerPolicy,
  decoding: 'async' as const,
  draggable: props.draggable,
  style: props.imgStyle,
  onLoad: props.onLoad,
  onError: props.onError,
})

/** `a: b; c: d` → React style object (the view emits plain CSS text). */
const splitDeclarations = (css: string): string[] => {
  const rules: string[] = []
  let depth = 0
  let start = 0
  for (let i = 0; i < css.length; i += 1) {
    const char = css[i]
    if (char === '(') depth += 1
    else if (char === ')') depth = Math.max(0, depth - 1)
    else if (char === ';' && depth === 0) {
      rules.push(css.slice(start, i))
      start = i + 1
    }
  }
  rules.push(css.slice(start))
  return rules
}

const toStyleKey = (name: string) =>
  name.startsWith('--')
    ? name
    : name.replace(/-([a-z])/g, (_, c: string) => c.toUpperCase())

const parseStyle = (css?: string) => {
  if (!css) return undefined
  const style: Record<string, string> = {}
  for (const rule of splitDeclarations(css)) {
    const at = rule.indexOf(':')
    if (at < 0) continue
    style[toStyleKey(rule.slice(0, at).trim())] = rule.slice(at + 1).trim()
  }
  return style
}

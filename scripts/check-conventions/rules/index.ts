/**
 * @module check-conventions/rules
 * The rule registry.
 */
import type { Rule } from '../types'
import { noLiteralCacheVersion, publicCacheForbiddenRoute } from './cache'
import { barrelImport, kebabCaseFiles } from './files'
import {
  noBareRootAlias,
  noDuplicateImport,
  noPackageJsonImport,
  noRelativeParentImport,
} from './imports'
import {
  componentPropsTyped,
  noArbitraryTextSize,
  noRawColorLiteral,
  noRawImg,
  noRawWhiteBlack,
  noStyleBlock,
  noTablerInAstro,
  outlineNeedsFocus,
} from './markup'
import { maxLines } from './max-lines'

export const RULES: Rule[] = [
  noRelativeParentImport,
  noBareRootAlias,
  noPackageJsonImport,
  noDuplicateImport,
  maxLines,
  noLiteralCacheVersion,
  publicCacheForbiddenRoute,
  noRawImg,
  noArbitraryTextSize,
  noRawWhiteBlack,
  noRawColorLiteral,
  outlineNeedsFocus,
  noTablerInAstro,
  noStyleBlock,
  componentPropsTyped,
  kebabCaseFiles,
  barrelImport,
]

import {
  ENTITY_TAB_FALLBACK_ICON,
  getEntityTabIcon,
} from '@components/entity-page/tab-icons'
import {
  IconBooks,
  IconClipboardList,
  IconDeviceTv,
  IconHierarchy,
  IconLayoutList,
  IconList,
  IconMasksTheater,
  IconMicrophone2,
  IconMovie,
  IconMusic,
  IconNotebook,
  IconPhoto,
  IconPlayerPlay,
  IconTimeline,
  IconUsersGroup,
} from '@tabler/icons-react'
import { describe, expect, it } from 'vitest'

describe('getEntityTabIcon', () => {
  it.each([
    ['overview', IconNotebook],
    ['appearances', IconDeviceTv],
    ['voices', IconMicrophone2],
    ['credits', IconClipboardList],
    ['roles', IconMasksTheater],
    ['series', IconBooks],
    ['anime', IconDeviceTv],
    ['songs', IconMusic],
    ['music', IconMusic],
    ['chapters', IconList],
    ['media', IconPhoto],
    ['characters', IconUsersGroup],
    ['staff', IconMovie],
    ['related', IconHierarchy],
    ['episodes', IconPlayerPlay],
    ['timeline', IconTimeline],
  ])('maps %s to its glyph', (id, icon) => {
    expect(getEntityTabIcon(id)).toBe(icon)
  })

  it('falls back to a generic glyph for an unknown id', () => {
    expect(getEntityTabIcon('mystery')).toBe(ENTITY_TAB_FALLBACK_ICON)
    expect(ENTITY_TAB_FALLBACK_ICON).toBe(IconLayoutList)
  })
})

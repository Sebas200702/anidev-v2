import {
  IconBook2,
  IconBrush,
  IconMicrophone,
  IconMicrophone2,
  IconMovie,
  IconUser,
} from '@tabler/icons-react'
import { describe, expect, it } from 'vitest'
import {
  getPositionIcon,
  getPositionLinkLabel,
  getPositionShare,
  getPositionWidth,
} from '@people/components/position-list/helpers'

describe('getPositionIcon', () => {
  it.each([
    ['Theme Song Performance', IconMicrophone2],
    ['Voice Actor', IconMicrophone],
    ['Director', IconMovie],
    ['Key Animation', IconBrush],
    ['Original Creator', IconBook2],
    ['Inserted Song Performance', IconMicrophone2],
    ['Something Else', IconUser],
  ])('maps %s', (name, icon) => {
    expect(getPositionIcon(name)).toBe(icon)
  })
})

describe('getPositionWidth', () => {
  it('scales to the max and keeps small values visible', () => {
    expect(getPositionWidth(5, 10)).toBe(50)
    expect(getPositionWidth(1, 100)).toBe(4)
    expect(getPositionWidth(0, 10)).toBe(0)
  })
})

describe('getPositionShare', () => {
  it('is a whole percent of the total', () => {
    expect(getPositionShare(1, 3)).toBe(33)
    expect(getPositionShare(1, 0)).toBe(0)
  })
})

describe('getPositionLinkLabel', () => {
  it('names what the link shows', () => {
    expect(getPositionLinkLabel('Theme Song Performance', 9)).toBe(
      'Show 9 works credited as Theme Song Performance'
    )
    expect(getPositionLinkLabel('Director', 1)).toBe(
      'Show 1 work credited as Director'
    )
  })
})

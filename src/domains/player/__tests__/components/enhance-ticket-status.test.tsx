import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { EnhanceTicket } from '../../components/EnhanceTicket'

const menu = {
  offChecked: false,
  presets: [],
  filters: [],
}

const render = (extra: { notice?: string | null; isPending?: boolean }) =>
  renderToStaticMarkup(
    <EnhanceTicket
      value="Anime4K"
      isActive={false}
      menu={menu}
      onChoose={() => {}}
      onOpenSettings={() => {}}
      {...extra}
    />
  )

describe('EnhanceTicket status', () => {
  it('explains the fallback in the tooltip of the ticket', () => {
    const html = render({ notice: 'WebGPU unavailable: using original' })
    expect(html).toContain('WebGPU unavailable: using original')
  })

  it('pulses while a page is rendering', () => {
    expect(render({ isPending: true })).toContain('aria-busy="true"')
    expect(render({})).not.toContain('aria-busy=')
  })
})

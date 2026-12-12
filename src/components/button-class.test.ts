import { describe, expect, it } from 'vitest'
import { buttonClass } from './button-class'

const has = (cls: string, c: string) => cls.split(/\s+/).includes(c)

describe('buttonClass', () => {
  it('has a comfortable default size', () => {
    const c = buttonClass()
    expect(['px-5', 'min-h-11', 'text-[15px]'].every((x) => has(c, x))).toBe(true)
  })
  it('lets a smaller padding or text size replace the default', () => {
    const c = buttonClass('secondary', 'px-4 text-sm')
    expect(has(c, 'px-5')).toBe(false)
    expect(has(c, 'text-[15px]')).toBe(false)
    expect(has(c, 'min-h-11')).toBe(true)
  })
  it('keeps the size when only a colour or margin is given', () => {
    const c = buttonClass('primary', 'mt-2 w-full text-primary py-2')
    expect(['px-5', 'min-h-11', 'text-[15px]'].every((x) => has(c, x))).toBe(true)
  })
})

import { useEffect, useRef } from 'react'

// Secret keys.
// 'JL' toggles dev mode (portfolio link on the director page, playlist player).
// - PC: hold J and L together (ignored while typing in a field).
// - Mobile (no hardware keys): type "jlischoi14" into any text field, e.g. a search box.
//   The code is removed from the field and the keyboard closes. Typing it with the Korean
//   layout on (ㅓㅣㅑㄴ쵀ㅑ14) counts too, because Hangul is mapped back to the keys pressed.
// '14' (1 then 4) switches the open playlist player to Top 100 mode, 'Escape' leaves it.
// '14-field' is the same on touch devices: with dev mode on, type just "14" into a search box.
// Handlers decide whether the key counts (dev mode must already be on) and return false to ignore it.
// Keys are read by position (e.code), so they also work with the Korean layout on.
export type SecretCombo = 'JL' | '14' | '14-field' | 'Escape'
const CODE = 'jlischoi14'
const SEQUENCE_MS = 1500
const CHO = ['r', 'r', 's', 'e', 'e', 'f', 'a', 'q', 'q', 't', 't', 'd', 'w', 'w', 'c', 'z', 'x', 'v', 'g']
const JUNG = ['k', 'o', 'i', 'o', 'j', 'p', 'u', 'p', 'h', 'hk', 'ho', 'hl', 'y', 'n', 'nj', 'np', 'nl', 'b', 'm', 'ml', 'l']
const JONG = ['', 'r', 'r', 'rt', 's', 'sw', 'sg', 'e', 'f', 'fr', 'fa', 'fq', 'ft', 'fx', 'fv', 'fg', 'a', 'q', 'qt', 't', 't', 'd', 'w', 'c', 'z', 'x', 'v', 'g']
// Compatibility jamo ㄱ(0x3131)–ㅣ(0x3163), typed on their own
const JAMO = ['r', 'r', 'rt', 's', 'sw', 'sg', 'e', 'e', 'f', 'fr', 'fa', 'fq', 'ft', 'fx', 'fv', 'fg', 'a', 'q', 'q', 'qt', 't', 't', 'd', 'w', 'w', 'c', 'z', 'x', 'v', 'g',
  'k', 'o', 'i', 'o', 'j', 'p', 'u', 'p', 'h', 'hk', 'ho', 'hl', 'y', 'n', 'nj', 'np', 'nl', 'b', 'm', 'ml', 'l']
const toKeys = (text: string) => [...text.toLowerCase()].map((ch) => {
  const c = ch.charCodeAt(0)
  if (c >= 0xac00 && c <= 0xd7a3) {
    const i = c - 0xac00
    return CHO[Math.floor(i / 588)] + JUNG[Math.floor((i % 588) / 28)] + JONG[i % 28]
  }
  if (c >= 0x3131 && c <= 0x3163) return JAMO[c - 0x3131]
  return ch
}).join('')

const subscribers: Record<SecretCombo, Set<() => boolean | void>> = { JL: new Set(), '14': new Set(), '14-field': new Set(), Escape: new Set() }
let installed = false

// Checked by tag name, not instanceof: events may come from another window (the Top 100 page)
const isTextField = (t: EventTarget | null): t is HTMLInputElement | HTMLTextAreaElement => {
  const el = t as HTMLInputElement | null
  return el?.tagName === 'TEXTAREA' || (el?.tagName === 'INPUT' && !['checkbox', 'radio', 'button', 'submit', 'range'].includes(el.type))
}

// True when at least one handler accepted the key
const fire = (combo: SecretCombo) => [...subscribers[combo]].map((fn) => fn()).some((r) => r !== false)

// Listens for the secret keys in a window. Also used for the Top 100 page, which is a window of its own.
export const listenSecretKeys = (win: Window) => {
  const held = new Set<string>()
  let oneAt = 0
  const down = (e: KeyboardEvent) => {
    if (e.repeat || e.ctrlKey || e.metaKey || e.altKey || isTextField(e.target) || (e.target as HTMLElement | null)?.isContentEditable) return
    if (e.key === 'Escape') { fire('Escape'); return }
    held.add(e.code)
    if (held.has('KeyJ') && held.has('KeyL')) {
      e.preventDefault()
      held.clear()
      fire('JL')
      return
    }
    const digit = /^(?:Digit|Numpad)(\d)$/.exec(e.code)?.[1]
    if (digit === '4' && Date.now() - oneAt < SEQUENCE_MS) {
      oneAt = 0
      fire('14')
      return
    }
    oneAt = digit === '1' ? Date.now() : 0
  }
  const up = (e: KeyboardEvent) => { held.delete(e.code) }
  const blur = () => held.clear()
  win.addEventListener('keydown', down)
  win.addEventListener('keyup', up)
  win.addEventListener('blur', blur)
  return () => {
    win.removeEventListener('keydown', down)
    win.removeEventListener('keyup', up)
    win.removeEventListener('blur', blur)
  }
}

// Goes through the native setter: React then sees the trimmed text as a change and updates its state too
const setFieldValue = (el: HTMLInputElement | HTMLTextAreaElement, value: string) =>
  Object.getOwnPropertyDescriptor(Object.getPrototypeOf(el), 'value')?.set?.call(el, value)

const install = () => {
  if (installed || typeof window === 'undefined') return
  installed = true
  listenSecretKeys(window)
  // Capture phase: trim the code before React reads the value, so controlled inputs update to the trimmed text.
  document.addEventListener('input', (e) => {
    const el = e.target
    if (!isTextField(el)) return
    if (el.value.trim() === '14' && window.matchMedia('(pointer: coarse)').matches && fire('14-field')) {
      setFieldValue(el, '')
      el.blur()
      return
    }
    if (!toKeys(el.value).endsWith(CODE)) return
    let k = 1
    while (k < el.value.length && !toKeys(el.value.slice(-k)).endsWith(CODE)) k++
    setFieldValue(el, el.value.slice(0, -k))
    el.blur()
    fire('JL')
  }, true)
}

export const useSecretCombo = (combo: SecretCombo, onTrigger: () => boolean | void) => {
  const ref = useRef(onTrigger)
  useEffect(() => { ref.current = onTrigger })
  useEffect(() => {
    install()
    const fn = () => ref.current()
    subscribers[combo].add(fn)
    return () => { subscribers[combo].delete(fn) }
  }, [combo])
}

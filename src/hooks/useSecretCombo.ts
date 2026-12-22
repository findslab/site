import { useEffect, useRef } from 'react'

// Secret toggle for dev mode (portfolio link on the director page, playlist player).
// - PC: hold J and L together (ignored while typing in a field).
// - Mobile (no hardware keys): type "jlischoi14" into any text field, e.g. a search box.
//   The code is removed from the field and the keyboard closes. Typing it with the Korean
//   layout on (ㅓㅣㅑㄴ쵀ㅑ14) counts too, because Hangul is mapped back to the keys pressed.
const CODE = 'jlischoi14'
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

const subscribers = new Set<() => void>()
let installed = false

const isTextField = (t: EventTarget | null): t is HTMLInputElement | HTMLTextAreaElement =>
  t instanceof HTMLTextAreaElement || (t instanceof HTMLInputElement && !['checkbox', 'radio', 'button', 'submit', 'range'].includes(t.type))

const fire = () => subscribers.forEach((fn) => fn())

const install = () => {
  if (installed || typeof window === 'undefined') return
  installed = true
  const keys = new Set<string>()
  window.addEventListener('keydown', (e) => {
    if (e.repeat || isTextField(e.target) || (e.target instanceof HTMLElement && e.target.isContentEditable)) return
    keys.add(e.key.toLowerCase())
    if (keys.has('j') && keys.has('l')) {
      e.preventDefault()
      keys.clear()
      fire()
    }
  })
  window.addEventListener('keyup', (e) => keys.delete(e.key.toLowerCase()))
  window.addEventListener('blur', () => keys.clear())
  // Capture phase: trim the code before React reads the value, so controlled inputs update to the trimmed text.
  document.addEventListener('input', (e) => {
    const el = e.target
    if (!isTextField(el)) return
    if (!toKeys(el.value).endsWith(CODE)) return
    let k = 1
    while (k < el.value.length && !toKeys(el.value.slice(-k)).endsWith(CODE)) k++
    el.value = el.value.slice(0, -k)
    el.blur()
    fire()
  }, true)
}

export const useSecretCombo = (onTrigger: () => void) => {
  const ref = useRef(onTrigger)
  useEffect(() => { ref.current = onTrigger })
  useEffect(() => {
    install()
    const fn = () => ref.current()
    subscribers.add(fn)
    return () => { subscribers.delete(fn) }
  }, [])
}

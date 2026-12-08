// 필터 상태({그룹: 선택값[]}) 공용 함수
export type FilterState = Record<string, string[]>

export const emptyLike = <T extends FilterState>(f: T): T =>
  Object.fromEntries(Object.keys(f).map((k) => [k, []])) as unknown as T

export const countSelected = (f: FilterState) =>
  Object.values(f).reduce((n, v) => n + v.length, 0)

export const sameSelection = (a: FilterState, b: FilterState) =>
  Object.keys(a).every((k) => {
    const x = a[k] ?? [], y = b[k] ?? []
    return x.length === y.length && x.every((v) => y.includes(v))
  })

export const toggleIn = <T extends FilterState>(f: T, key: keyof T, value: string): T => {
  const cur = f[key] as string[]
  return {...f, [key]: cur.includes(value) ? cur.filter((v) => v !== value) : [...cur, value]}
}

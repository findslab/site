// 마지막 줄에 짧은 말만 남지 않도록, 끝부분이 짧으면 앞 단어와 붙여 둔다(최대 세 단어. 한글은 16자, 영문은 22자까지).
// 기준 길이: 한글이 든 줄은 8자, 영문 줄은 12자(영문은 "Management" 같은 긴 낱말 하나만 남는 일이 있어 더 길게 잡는다).
// 예: "…이질성에 관한 연구" 는 "관한 연구" 가, "…and Asset Management" 는 "Asset Management" 가 함께 다음 줄로 간다.
// 영문 관사 "A" 는 줄 끝에 혼자 남지 않게 뒤 낱말과 붙인다("…Industry: A / Korea-U.S." 방지).
// CSS text-wrap: pretty 가 못 잡는 경우(제목 앞에 배지가 붙은 줄 등)와 이를 지원하지 않는 브라우저에서도 같은 결과가 나온다.
// 화면에 그릴 때만 쓰고 데이터는 바꾸지 않는다. 여러 줄(\n) 제목은 줄마다 적용한다. 가운뎃점 규칙(keepDotGroup)도 함께 적용된다.
export const tieLastWord = (text?: string | null, minTail?: number): string => {
  if (!text) return ''
  return text
    .split('\n')
    .map((raw) => {
      const hangul = /[가-힣]/.test(raw)
      const min = minTail ?? (hangul ? 8 : 12)
      const line = hangul ? raw : raw.replace(/(^|\s)([Aa]) (?=\S)/g, '$1$2\u00A0')
      const words = line.split(' ')
      let k = words.length - 1 // index where the tied tail starts
      let tail = words[k] || ''
      while (k > 0 && words.length - k < 3 && tail.length < min) {
        const next = `${words[k - 1]} ${tail}`
        if (next.length > (/[가-힣]/.test(next) ? 16 : 22)) break
        k -= 1
        tail = next
      }
      if (k === words.length - 1) return keepDotGroup(line)
      return keepDotGroup([...words.slice(0, k), words.slice(k).join('\u00A0')].join(' '))
    })
    .join('\n')
}

// 가운뎃점(·)으로 이은 말의 줄바꿈 규칙.
// 짧은 묶음(띄어쓰기 없는 한 덩어리가 12자 이하: "금융·빅데이터학부", "한·미")은 "·" 앞뒤 어디서도 줄이 바뀌지 않는다.
// 긴 나열("김나균·김동우·김정진·…")은 "·" 뒤에서만 줄이 바뀐다("·"가 줄 맨 앞에 오지 않는다).
// 화면에 그릴 때만 쓰고 데이터는 바꾸지 않는다.
export const keepDotGroup = (text?: string | null): string =>
  (text || '').replace(/[^\s<>]*\S·[^\s<>]*/g, (tok) => tok.replace(/·/g, tok.length <= 12 ? '\u2060·\u2060' : '\u2060·'))

// 본문(HTML)에 같은 규칙을 적용한다. 태그 밖의 글자에만 적용하므로 링크 주소 같은 속성 값은 건드리지 않는다.
export const keepMiddleDot = (html: string): string =>
  html.replace(/>([^<]+)</g, (_m, text: string) => `>${keepDotGroup(text)}<`)

// YouTube IFrame API를 한 번만 불러온다. window.YT는 준비되기 전에도 생기므로 YT.Player까지 확인한다.
let loading: Promise<void> | null = null

export const loadYouTubeApi = () => {
  if (window.YT?.Player) return Promise.resolve()
  loading ??= new Promise<void>((resolve, reject) => {
    window.onYouTubeIframeAPIReady = () => resolve()
    const tag = document.createElement('script')
    tag.src = 'https://www.youtube.com/iframe_api'
    tag.onerror = () => {
      tag.remove()
      loading = null // 다음에 다시 시도할 수 있게 한다
      reject(new Error('YouTube IFrame API를 불러오지 못했습니다'))
    }
    document.head.append(tag)
  })
  return loading
}

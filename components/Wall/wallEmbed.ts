import { getEmbedUrl } from '@/lib/wallUtils'

export function getWallEmbedUrl(rawUrl: string) {
  if (!URL.canParse(rawUrl)) return
  const source = new URL(rawUrl)
  if (source.protocol !== 'https:' && source.protocol !== 'http:') return

  if (/^(?:(?:www|m)\.)?youtube(?:-nocookie)?\.com$|^(?:www\.)?youtu\.be$/.test(source.hostname)) {
    if (source.hostname.endsWith('youtube-nocookie.com')) source.hostname = 'www.youtube.com'
    source.pathname = source.pathname.replace(/\/$/, '')
    const embed = getEmbedUrl(source.href)
    const id = embed?.match(/\/embed\/([\w-]{11})$/)?.[1]
    if (id) return `https://www.youtube.com/embed/${id}?autoplay=1&mute=1&playsinline=1&controls=0&loop=1&playlist=${id}`
  }

  if (/^(?:(?:www|player)\.)?vimeo\.com$/.test(source.hostname)) {
    const match = source.pathname.match(/^\/(?:video\/|channels\/[^/]+\/|groups\/[^/]+\/videos\/)?(\d+)(?:\/([a-z0-9]+))?\/?$/i)
    if (!match) return
    const embed = new URL(`https://player.vimeo.com/video/${match[1]}`)
    const hash = source.searchParams.get('h') ?? match[2]
    if (hash) embed.searchParams.set('h', hash)
    for (const param of ['autoplay', 'muted', 'loop', 'playsinline']) embed.searchParams.set(param, '1')
    embed.searchParams.set('controls', '0')
    return embed.href
  }
}

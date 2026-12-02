export function getWallEmbedUrl(rawUrl: string) {
  if (!URL.canParse(rawUrl)) return
  const source = new URL(rawUrl)
  if (source.protocol !== 'https:' && source.protocol !== 'http:') return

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

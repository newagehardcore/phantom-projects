import type { PhotoAsset } from './types'

const widths = [320, 480, 720, 960, 1280, 1600, 2048]

function sanityImage(url: string) {
  if (!url?.startsWith('https://cdn.sanity.io/images/')) return
  const image = new URL(url)
  const dimensions = image.pathname.match(/-(\d+)x(\d+)\.[\w]+(?:\/|$)/)
  if (!dimensions || /\.(?:gif|svg)(?:\/|$)/i.test(image.pathname)) return
  return { image, width: Number(dimensions[1]), height: Number(dimensions[2]) }
}

function resize(image: URL, width: number, quality: number) {
  image.searchParams.set('w', String(width))
  image.searchParams.set('fit', 'max')
  image.searchParams.set('auto', 'format')
  image.searchParams.set('q', String(quality))
  return image.href
}

export function projectImageSources(photo: PhotoAsset, maxWidth: number, quality: number, sizes: string) {
  const asset = sanityImage(photo.url)
  const width = photo.width || asset?.width
  const height = photo.height || asset?.height
  if (!asset) return { src: photo.url, width, height }

  const cap = Math.min(maxWidth, asset.width)
  const candidates = [...widths.filter(width => width < cap), cap]
  return {
    width,
    height,
    src: resize(asset.image, cap, quality),
    srcSet: candidates.map(width => `${resize(asset.image, width, quality)} ${width}w`).join(', '),
    sizes,
  }
}

export function projectPosterUrl(url: string) {
  const asset = sanityImage(url)
  return asset ? resize(asset.image, Math.min(1600, asset.width), 84) : url
}

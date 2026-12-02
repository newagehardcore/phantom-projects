'use client'

import { useRef, useEffect, useLayoutEffect, useCallback, useMemo, useState } from 'react'
import type { WallProject } from '@/lib/types'

interface WallTileProps {
  project: WallProject
  isHovered: boolean
  warmHoverFrames: boolean
  thumbnailSlot: { index: number; count: number }
  onMount: (instanceId: string, el: HTMLDivElement | null) => void
  onKeyActivate: (slug: string) => void
}

const mediaStyle: React.CSSProperties = {
  position: 'absolute',
  inset: 0,
  width: '100%',
  height: '100%',
  objectFit: 'cover',
  pointerEvents: 'none',
  userSelect: 'none',
}

// Each tile bleeds past its grid cell so sphere-projected rotations never show gaps.
// The z-index in Wall.tsx (center tiles on top) keeps the overlap invisible.
const BLEED = 10
const hoverFrames = new Map<string, { pending: HTMLImageElement | null; decoded: Promise<void> }>()

function loadHoverFrame(url: string, priority: 'low' | 'high') {
  const cached = hoverFrames.get(url)
  if (cached) {
    if (cached.pending && priority === 'high') cached.pending.fetchPriority = priority
    return cached.decoded
  }

  const image = new Image()
  image.fetchPriority = priority
  image.src = url
  const frame = {
    pending: image as HTMLImageElement | null,
    decoded: image.decode().then(() => { frame.pending = null }, error => {
      hoverFrames.delete(url)
      throw error
    }),
  }
  hoverFrames.set(url, frame)
  return frame.decoded
}

function hashInstanceId(value: string) {
  let hash = 2166136261
  for (let i = 0; i < value.length; i++) {
    hash ^= value.charCodeAt(i)
    hash = Math.imul(hash, 16777619)
  }
  return hash >>> 0
}

export default function WallTile({ project, isHovered, warmHoverFrames, thumbnailSlot, onMount, onKeyActivate }: WallTileProps) {
  const ref = useRef<HTMLDivElement>(null)
  const imgRef = useRef<HTMLImageElement>(null)
  const { index, count } = thumbnailSlot

  const thumbnails = useMemo(() => {
    const media: WallProject['thumbnails'] = project.thumbnails?.length
      ? project.thumbnails
      : project.thumbnail ? [project.thumbnail] : []
    const seen = new Set<string>()
    return media.flatMap(thumb => {
      const url = thumb.type === 'video' ? thumb.posterUrl ?? '' : thumb.url
      if (!url || seen.has(url)) return []
      seen.add(url)
      return [{ ...thumb, url }]
    })
  }, [project.thumbnails, project.thumbnail])

  const idleThumbnails = useMemo(() => {
    if (count === 1 || !thumbnails.length) return thumbnails
    // Give repeated tiles disjoint image sets until every still is in use.
    const slots = Math.min(count, thumbnails.length)
    return thumbnails.filter((_, i) => i % slots === index % slots)
  }, [thumbnails, index, count])
  const instanceSeed = useMemo(() => hashInstanceId(project.id), [project.id])
  const cycleStep = instanceSeed % 2 === 0 ? 1 : -1
  const currentThumbIndex = useRef(0)
  const [shownIndex, setShownIndex] = useState(0)
  const [hoverIndex, setHoverIndex] = useState<number | null>(null)
  const hoverThumb = isHovered && hoverIndex !== null ? thumbnails[hoverIndex] : undefined
  const shownThumb = hoverThumb ?? idleThumbnails[shownIndex] ?? idleThumbnails[0]

  useLayoutEffect(() => {
    onMount(project.id, ref.current)
    return () => onMount(project.id, null)
  }, [project.id, onMount])

  useEffect(() => {
    const tile = ref.current
    if (!warmHoverFrames || !tile || thumbnails.length < 2 || !window.matchMedia('(hover: hover) and (prefers-reduced-motion: no-preference)').matches) return
    const connection = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection
    if (connection?.saveData) return
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return
      observer.disconnect()
      const cover = imgRef.current
      for (const thumb of thumbnails) {
        if (thumb.url === cover?.getAttribute('src')) continue
        void loadHoverFrame(thumb.url, 'low').catch(() => {})
      }
    })
    observer.observe(tile)
    return () => observer.disconnect()
  }, [thumbnails, warmHoverFrames])

  // Thumbnail cycling and hover flash.
  useEffect(() => {
    const imgs = isHovered ? thumbnails : idleThumbnails
    const imageElement = imgRef.current
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    let active = true
    let stopTimer = () => {}

    const showThumb = (i: number) => {
      if (imgs[i]) {
        if (isHovered) setHoverIndex(i)
        else setShownIndex(i)
      }
    }

    if (isHovered && !reducedMotion) {
      const visibleImage = imageElement?.complete && imageElement.naturalWidth
        ? imageElement.getAttribute('src')
        : null
      const current = imgs.findIndex(thumb => thumb.url === visibleImage)
      const ready = current < 0 ? [] : [current]
      const imageIndexes = imgs.flatMap((thumb, i) => {
        if (i === current) return []
        if (hoverFrames.get(thumb.url)?.pending !== null) return [i]
        ready.push(i)
        return []
      })

      function startCycle() {
        let index = 0
        const timer = window.setInterval(() => {
          index = (index + 1) % ready.length
          showThumb(ready[index])
        }, 100)
        stopTimer = () => window.clearInterval(timer)
      }

      if (ready.length > 1) startCycle()
      else if (ready.length === 1 && current < 0) showThumb(ready[0])

      for (const i of imageIndexes) {
        void loadHoverFrame(imgs[i].url, 'high').then(() => {
          if (!active) return
          ready.push(i)
          if (ready.length === 1) showThumb(i)
          else if (ready.length === 2) startCycle()
        }).catch(() => {})
      }
    } else if (!isHovered) {
      currentThumbIndex.current = Math.min(currentThumbIndex.current, Math.max(0, imgs.length - 1))
      showThumb(currentThumbIndex.current)
      if (imgs.length > 1 && !reducedMotion) {
        const baseMs = 10000 + (instanceSeed * 2971 + 13) % 8000
        const schedule = () => {
          const nextMs = -baseMs * Math.log(Math.random() + 1e-10)
          const timer = window.setTimeout(() => {
            currentThumbIndex.current = (currentThumbIndex.current + cycleStep + imgs.length) % imgs.length
            showThumb(currentThumbIndex.current)
            schedule()
          }, nextMs)
          stopTimer = () => window.clearTimeout(timer)
        }
        schedule()
      }
    }

    return () => {
      active = false
      stopTimer()
      if (isHovered) setHoverIndex(null)
    }
  }, [project.id, thumbnails, idleThumbnails, isHovered, instanceSeed, cycleStep])

  const onKeyDown = useCallback(
    (e: React.KeyboardEvent) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault()
        onKeyActivate(project.slug)
      }
    },
    [onKeyActivate, project.slug]
  )

  return (
    <div
      ref={ref}
      data-slug={project.slug}
      data-tile-id={project.id}
      data-base-cx={String(project.x + project.w / 2)}
      data-base-cy={String(project.y + project.h / 2)}
      role="button"
      tabIndex={0}
      aria-label={`Open project: ${project.title}`}
      onKeyDown={onKeyDown}
      style={{
        position: 'absolute',
        left: project.x - BLEED,
        top: project.y - BLEED,
        width: project.w + BLEED * 2,
        height: project.h + BLEED * 2,
        transformOrigin: 'center center',
        overflow: 'hidden',
        cursor: 'pointer',
        background: '#000',
        outline: 'none',
      }}
    >
      {/* Inner div — Wall controls the hover scale */}
      <div style={{ position: 'absolute', inset: 0, transformOrigin: 'center center', willChange: 'transform' }}>
        {!shownThumb?.url && (
          <div style={{ ...mediaStyle, display: 'grid', placeItems: 'center', padding: 36, boxSizing: 'border-box', color: '#fff', fontSize: 28, textAlign: 'center' }}>
            {project.title}
          </div>
        )}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          ref={imgRef}
          src={shownThumb?.url || undefined}
          alt={shownThumb?.alt ?? ''}
          loading="lazy"
          draggable={false}
          style={{ ...mediaStyle, display: shownThumb?.url ? 'block' : 'none' }}
        />
        <div className={`mobile-tile-title${isHovered ? ' is-visible' : ''}`}>
          {project.title}
        </div>
      </div>
    </div>
  )
}

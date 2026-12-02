import { createClient } from '@sanity/client'
import { createImageUrlBuilder } from '@sanity/image-url'
import { unstable_cache } from 'next/cache'
import type { Project, About } from './types'
import { thumbnailImageUrl, type ThumbnailImage } from './thumbnailImage'

const projectId = process.env.NEXT_PUBLIC_SANITY_PROJECT_ID!
const dataset   = process.env.NEXT_PUBLIC_SANITY_DATASET!

export const sanityClient = createClient({
  projectId,
  dataset,
  apiVersion: '2024-01-01',
  useCdn: true,
  timeout: 15_000,
})

const builder = createImageUrlBuilder(sanityClient)

export function urlFor(source: unknown) {
  return builder.image(source as Parameters<typeof builder.image>[0])
}

export async function fetchProjects(): Promise<Project[]> {
  type RawProject = Omit<Project, 'thumbnails'> & {
    thumbnails: Array<Project['thumbnails'][number] & ThumbnailImage>
  }

  const projects = await sanityClient.withConfig({ perspective: 'published' }).fetch<RawProject[]>(`
    *[_type == "project" && archived != true] | order(order asc) {
      _id,
      "id": _id,
      "slug": slug.current,
      title,
      subtitleType,
      subtitleName,
      subtitleUrl,
      "collaborators": collaborators[]{ name, url },
      "type": coalesce(type, []),
      date,
      "press": press[]{ name, url },
      "presentedAt": presentedAt[]{ name, url },
      "watchOn": watchOn[]{ name, url },
      "thumbnails": [
        ...photos[coalesce(displayRole, "both") in ["thumbnail", "both"]]{
          asset,
          crop,
          hotspot,
          thumbnailZoom,
          alt,
          "focus": { "x": coalesce(hotspot.x, 0.5), "y": coalesce(hotspot.y, 0.5) },
        },
        ...videos[_type == "uploadedVideo" && coalesce(displayRole, "both") in ["thumbnail", "both"] && defined(poster.asset->url)]{
          "asset": poster.asset,
          "url": poster.asset->url,
          "alt": coalesce(caption, ""),
          "type": "videoPoster",
        },
        ...videos[_type == "linkedVideo" && defined(url) &&
          coalesce(displayRole, "both") in ["thumbnail", "both"] &&
          (wallPlayback != false || defined(poster.asset->url))]{
          "asset": poster.asset,
          "url": coalesce(poster.asset->url, ""),
          "linkedVideoUrl": select(wallPlayback != false => url),
          "alt": coalesce(caption, ""),
          "type": "videoPoster",
        },
      ],
      "photos": photos[coalesce(displayRole, "both") != "thumbnail"]{
        "_key": _key,
        "url": asset->url,
        alt,
        "width": asset->metadata.dimensions.width,
        "height": asset->metadata.dimensions.height,
        hotspot,
      },
      "videos": videos[coalesce(displayRole, "both") != "thumbnail"]{
        "_type": _type,
        "_key": _key,
        "fileUrl": select(_type == "uploadedVideo" => coalesce(webFile.asset->url, file.asset->url)),
        "posterUrl": poster.asset->url,
        "url": select(_type == "linkedVideo" => url),
        caption,
      },
      "audio": audio[]{
        "_key": _key,
        "fileUrl": file.asset->url,
        caption,
      },
      description,
      "links": links[]{ label, url },
      roles,
      order,
    }
  `, {}, { cache: 'no-store' })
  return projects.map((project) => ({
    ...project,
    photos: project.photos ?? [],
    videos: project.videos ?? [],
    audio: project.audio ?? [],
    links: project.links ?? [],
    thumbnails: (project.thumbnails ?? []).map((thumb) => {
      return {
        ...thumb,
        url: thumbnailImageUrl(builder, thumb) || thumb.url,
      }
    }),
  }))
}

export const fetchAbout = unstable_cache(async (): Promise<About | null> => {
  const raw = await sanityClient.withConfig({ useCdn: false }).fetch(`
    *[_type == "about"][0] {
      title,
      headerDescription,
      contactEmail,
      "photo": { "url": photo.asset->url, "alt": photo.alt },
      bio,
      "socials": socials[]{ label, url },
    }
  `)
  return raw as About | null
}, ['sanity-about'], { revalidate: 15, tags: ['sanity-about'] })

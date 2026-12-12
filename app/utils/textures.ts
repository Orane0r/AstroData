import type { BodyTexture, RingTexture, RingTextureMetadata, TextureMetadata } from '~~/shared/types/texture'

import { RING_TEXTURE_METADATA, TEXTURE_METADATA } from '~~/shared/constants/textures'

/**
 * Vite resolves the folders at build time: the file name is the manifest, so there is no
 * directory scan, no runtime probe and no config change when a texture is added.
 */
const textureFiles = import.meta.glob('../assets/textures/*.jpg', {
  eager: true,
  query: '?url',
  import: 'default'
}) as Record<string, string>

const ringTextureFiles = import.meta.glob('../assets/textures/rings/*.{png,jpg,webp}', {
  eager: true,
  query: '?url',
  import: 'default'
}) as Record<string, string>

const DEFAULT_METADATA: TextureMetadata = { isArtistic: false }
const DEFAULT_RING_METADATA: RingTextureMetadata = { covers: [] }

/**
 * URL and declared metadata of every file, keyed by slug taken from the file name.
 */
function mapTextureFiles<M>(
  files: Record<string, string>,
  metadata: Record<string, M>,
  fallback: M
): Record<string, M & { url: string }> {
  return Object.fromEntries(
    Object.entries(files).map(([path, url]) => {
      const slug = path.split('/').pop()?.replace(/\.\w+$/, '') ?? ''
      return [slug, { url, ...(metadata[slug] ?? fallback) }]
    })
  )
}

/**
 * Texture URL and declared metadata, keyed by body slug.
 */
export const BODY_TEXTURES: Record<string, BodyTexture> = mapTextureFiles(
  textureFiles,
  TEXTURE_METADATA,
  DEFAULT_METADATA
)

export function getBodyTexture(slug: string): BodyTexture | undefined {
  return BODY_TEXTURES[slug]
}

/**
 * Ring strip URL and covered rings, keyed by body slug.
 */
export const RING_TEXTURES: Record<string, RingTexture> = mapTextureFiles(
  ringTextureFiles,
  RING_TEXTURE_METADATA,
  DEFAULT_RING_METADATA
)

export function getRingTexture(slug: string): RingTexture | undefined {
  return RING_TEXTURES[slug]
}

import type { BodyTexture, TextureMetadata } from '~~/shared/types/texture'

import { TEXTURE_METADATA } from '~~/shared/constants/textures'

/**
 * Vite resolves the folder at build time: the file name is the manifest, so there is no
 * directory scan, no runtime probe and no config change when a texture is added.
 */
const textureFiles = import.meta.glob('../assets/textures/*.jpg', {
  eager: true,
  query: '?url',
  import: 'default'
}) as Record<string, string>

const DEFAULT_METADATA: TextureMetadata = { isArtistic: false }

/**
 * Texture URL and declared metadata, keyed by body slug.
 */
export const BODY_TEXTURES: Record<string, BodyTexture> = Object.fromEntries(
  Object.entries(textureFiles).map(([path, url]) => {
    const slug = path.split('/').pop()?.replace(/\.jpg$/, '') ?? ''
    return [slug, { url, ...(TEXTURE_METADATA[slug] ?? DEFAULT_METADATA) }]
  })
)

export function getBodyTexture(slug: string): BodyTexture | undefined {
  return BODY_TEXTURES[slug]
}

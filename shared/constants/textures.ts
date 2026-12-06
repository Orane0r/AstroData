import type { TextureMetadata } from '../types/texture'

/**
 * Metadata for the files in `app/assets/textures/`, keyed by body slug.
 * The file names carry the slugs; this map carries what a file name cannot say.
 */
export const TEXTURE_METADATA: Record<string, TextureMetadata> = {
  ceres: {
    isArtistic: true
  },
  earth: {
    isArtistic: false
  },
  eris: {
    isArtistic: true
  },
  haumea: {
    isArtistic: true
  },
  jupiter: {
    isArtistic: false
  },
  makemake: {
    isArtistic: true
  },
  mars: {
    isArtistic: false
  },
  mercury: {
    isArtistic: false
  },
  moon: {
    isArtistic: false
  },
  neptune: {
    isArtistic: false
  },
  saturn: {
    isArtistic: false
  },
  sun: {
    isArtistic: false
  },
  uranus: {
    isArtistic: false
  },
  venus: {
    isArtistic: false
  }
}

import type { RingTextureMetadata, TextureMetadata } from '../types/texture'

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

/**
 * Metadata for the files in `app/assets/textures/rings/`, keyed by body slug.
 * `covers` names the rows of `planet_rings` the strip depicts, so the 3D model
 * can size the annulus from the seeded radii instead of hardcoding kilometers.
 */
export const RING_TEXTURE_METADATA: Record<string, RingTextureMetadata> = {
  saturn: {
    covers: ['D ring', 'C ring', 'B ring', 'A ring', 'F ring']
  },
  uranus: {
    covers: ['6', '5', '4', 'Alpha', 'Beta', 'Eta', 'Gamma', 'Delta', 'Lambda', 'Epsilon']
  }
}

/**
 * Attributes declared in `shared/constants/textures.ts`, keyed by slug.
 */
export type TextureMetadata = {
  /**
   * The texture is an illustration, not a photograph of the body.
   */
  isArtistic: boolean
}

/**
 * A texture file from `app/assets/textures/`, resolved at build time, plus its metadata.
 */
export type BodyTexture = TextureMetadata & {
  url: string
}

/**
 * Attributes declared in `shared/constants/textures.ts`, keyed by slug.
 */
export type RingTextureMetadata = {
  /**
   * Names of the `planet_rings` rows the strip covers, from the inner edge to the outer edge.
   */
  covers: string[]
}

/**
 * A ring strip from `app/assets/textures/rings/`, resolved at build time, plus its metadata.
 */
export type RingTexture = RingTextureMetadata & {
  url: string
}

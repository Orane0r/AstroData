/**
 * Attributes declared in `shared/constants/textures.ts`, keyed by slug.
 */
export type TextureMetadata = {
  /** The texture is an illustration, not a photograph of the body. */
  isArtistic: boolean
}

/** A texture file from `app/assets/textures/`, resolved at build time, plus its metadata. */
export type BodyTexture = TextureMetadata & {
  url: string
}

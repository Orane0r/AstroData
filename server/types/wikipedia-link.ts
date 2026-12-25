/**
 * Structure of `server/data/wikipedia.json`: an object keyed by the catalog
 * slug (same value as `catalog_objects.slug`), mapped to the English Wikipedia
 * article path without the `https://en.wikipedia.org/wiki/` base URL.
 *
 * Example: `{ "sun": "Sun" }` resolves to
 * `https://en.wikipedia.org/wiki/Sun` via `buildWikipediaUrl` in
 * `server/services/wikipedia.ts`.
 */
export type WikipediaLinks = Record<string, string>

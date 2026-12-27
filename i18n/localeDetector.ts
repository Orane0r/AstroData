import type { H3Event } from 'h3'
import { I18N_LOCALE_CODES } from '../shared/constants/locales'

/**
 * Keeps only locales configured in the shared registry (matches "fr" for "fr-FR").
 */
function matchSupportedLocale(locale: Intl.Locale | null) {
  if (!locale) {
    return undefined
  }

  return I18N_LOCALE_CODES.find(code => code === locale.toString() || code === locale.language)
}

/**
 * Resolves the request locale from the `locale` query param, then the Nuxt
 * i18n cookie, then `Accept-Language`, falling back to the default locale.
 */
export function detectLocale(event: H3Event, defaultLocale: string) {
  const query = matchSupportedLocale(tryQueryLocale(event, { lang: '' }))
  if (query) {
    return query
  }

  const cookie = matchSupportedLocale(tryCookieLocale(event, { lang: '', name: 'i18n_redirected' }))
  if (cookie) {
    return cookie
  }

  const header = matchSupportedLocale(tryHeaderLocale(event, { lang: '' }))
  if (header) {
    return header
  }

  return defaultLocale
}

export default defineI18nLocaleDetector((event, config) =>
  detectLocale(event, config.defaultLocale)
)

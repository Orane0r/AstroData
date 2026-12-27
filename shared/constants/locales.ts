/**
 * Locale codes shared by the Nuxt i18n config, the API query validation and
 * the server locale detector.
 */
export const I18N_LOCALE_CODES = ['en', 'fr'] as const

export type I18nLocale = typeof I18N_LOCALE_CODES[number]

export const DEFAULT_I18N_LOCALE: I18nLocale = 'fr'

/**
 * Locale metadata consumed by `@nuxtjs/i18n`. Adding a language means adding a
 * locale JSON file and an entry in both structures of this file.
 */
export const I18N_LOCALES = {
  en: { language: 'en-US', name: 'English', file: 'en.json' },
  fr: { language: 'fr-FR', name: 'Français', file: 'fr.json' }
} as const satisfies Record<I18nLocale, { language: string, name: string, file: string }>

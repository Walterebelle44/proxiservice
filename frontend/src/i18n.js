import i18n from 'i18next'
import LanguageDetector from 'i18next-browser-languagedetector'
import { initReactI18next } from 'react-i18next'
import en from './locales/en'
import fr from './locales/fr'

i18n
  .use(LanguageDetector)
  .use(initReactI18next)
  .init({
    resources: { fr: { translation: fr }, en: { translation: en } },
    fallbackLng: 'fr',
    supportedLngs: ['fr', 'en'],
    detection: { order: ['localStorage', 'navigator'], caches: ['localStorage'], lookupLocalStorage: 'proxiservice.lang' },
    interpolation: { escapeValue: false },
    returnEmptyString: false,
  })

const setLang = (lng) => {
  if (typeof document !== 'undefined') document.documentElement.lang = lng
}
i18n.on('languageChanged', setLang)
setLang(i18n.language || 'fr')

export default i18n

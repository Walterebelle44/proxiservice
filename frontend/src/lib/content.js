import { BadgeCheck, Clock, ShieldCheck, Trophy } from 'lucide-react'
import i18n from '../i18n'

const TRUST_ICONS = [BadgeCheck, ShieldCheck, Trophy, Clock]

// Contenus éditoriaux traduits dans les fichiers de locales (home.trust, home.faq,
// legal.cgu, legal.privacy) — returnObjects renvoie les tableaux complets.
export const trustFeatures = () =>
  i18n.t('home.trust', { returnObjects: true }).map((feature, index) => ({ icon: TRUST_ICONS[index], ...feature }))

export const faqItems = () => i18n.t('home.faq', { returnObjects: true })

export const cguSections = () => i18n.t('legal.cgu', { returnObjects: true }).map((s) => [s.title, s.body])

export const privacySections = () => i18n.t('legal.privacy', { returnObjects: true }).map((s) => [s.title, s.body])

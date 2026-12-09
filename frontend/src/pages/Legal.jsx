import { useTranslation } from 'react-i18next'
import { Card, PageTitle } from '../components/ui'
import { cguSections, privacySections } from '../lib/content'
import { usePageTitle } from '../lib/usePageTitle'

export function LegalPage({ title, sections }) {
  const { t } = useTranslation()
  usePageTitle(title)
  return (
    <div className="mx-auto max-w-3xl">
      <PageTitle title={title} subtitle={t('legal.subtitle')} />
      <Card className="space-y-6 p-6 sm:p-8">
        {sections.map(([heading, body]) => (
          <section key={heading}>
            <h2 className="mb-1.5 font-bold text-slate-900">{heading}</h2>
            <p className="text-sm leading-relaxed text-slate-600">{body}</p>
          </section>
        ))}
      </Card>
    </div>
  )
}

export function TermsPage() {
  const { t } = useTranslation()
  return <LegalPage title={t('legal.terms')} sections={cguSections()} />
}

export function PrivacyPage() {
  const { t } = useTranslation()
  return <LegalPage title={t('legal.privacy_title')} sections={privacySections()} />
}

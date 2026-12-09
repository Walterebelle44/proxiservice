import { Card, PageTitle } from '../components/ui'
import { CGU, PRIVACY } from '../lib/content'
import { usePageTitle } from '../lib/usePageTitle'

export function LegalPage({ title, sections }) {
  usePageTitle(title)
  return (
    <div className="mx-auto max-w-3xl">
      <PageTitle title={title} subtitle="Document de démonstration — version du 7 décembre 2026." />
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

export const TermsPage = () => <LegalPage title="Conditions d'utilisation" sections={CGU} />
export const PrivacyPage = () => <LegalPage title="Politique de confidentialité" sections={PRIVACY} />

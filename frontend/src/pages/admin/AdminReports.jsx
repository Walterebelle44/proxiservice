import { Flag } from 'lucide-react'
import { useState } from 'react'
import { Button, Card, Empty, ErrorBox, Loadable, PageTitle, Stars, Tabs } from '../../components/ui'
import { errorMessage, post, useFetch } from '../../lib/api'
import { formatDate } from '../../lib/constants'
import { usePageTitle } from '../../lib/usePageTitle'

const TABS = [['OPEN', 'À traiter'], ['RESOLVED', 'Sanctionnés'], ['REJECTED', 'Rejetés']]

export default function AdminReports() {
  usePageTitle('Signalements')
  const [status, setStatus] = useState('OPEN')
  const reports = useFetch(`/admin/reports/?status=${status}`)
  const [error, setError] = useState('')

  const decide = (report, action) => {
    setError('')
    post(`/admin/reports/${report.id}/`, { action })
      .then(() => reports.setData((list) => list.filter((item) => item.id !== report.id)))
      .catch((failure) => setError(errorMessage(failure)))
  }

  return (
    <div className="mx-auto max-w-3xl">
      <PageTitle title="Signalements" subtitle="Un avis masqué n'est plus affiché et ne compte plus dans la note de l'artisan." />
      <Tabs tabs={TABS} value={status} onChange={setStatus} />
      <ErrorBox className="mb-4">{error}</ErrorBox>
      <Loadable loading={reports.loading} error={reports.error}>
        {reports.data?.length ? (
          <div className="space-y-4">
            {reports.data.map((report) => (
              <Card key={report.id}>
                <p className="text-xs text-slate-500">Signalé par {report.author_name} le {formatDate(report.created_at)}</p>
                <p className="mt-1 text-sm text-slate-800"><span className="font-semibold">Motif :</span> {report.reason}</p>

                {report.review_detail ? (
                  <div className="mt-3 rounded-xl bg-slate-50 p-3 text-sm">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-semibold text-slate-900">Avis de {report.review_detail.client_name}</span>
                      <Stars value={report.review_detail.rating} />
                      {report.review_detail.status === 'HIDDEN' && <span className="rounded-full bg-slate-200 px-2 py-0.5 text-xs font-semibold text-slate-700">Masqué</span>}
                    </div>
                    <p className="mt-1 whitespace-pre-line text-slate-700">{report.review_detail.comment || 'Avis sans commentaire.'}</p>
                  </div>
                ) : (
                  <p className="mt-3 rounded-xl bg-slate-50 p-3 text-sm text-slate-700">Utilisateur signalé : <span className="font-semibold">{report.target_user_name}</span></p>
                )}

                {status === 'OPEN' ? (
                  <div className="mt-4 flex flex-wrap gap-2">
                    <Button variant="danger" size="sm" onClick={() => decide(report, 'sanction')}>{report.review ? "Masquer l'avis" : "Suspendre l'utilisateur"}</Button>
                    <Button variant="secondary" size="sm" onClick={() => decide(report, 'reject')}>Rejeter le signalement</Button>
                  </div>
                ) : (
                  <p className="mt-3 text-sm font-semibold text-slate-700">Décision : {report.decision}</p>
                )}
              </Card>
            ))}
          </div>
        ) : (
          <Empty icon={Flag} title="Aucun signalement dans cette liste" />
        )}
      </Loadable>
    </div>
  )
}

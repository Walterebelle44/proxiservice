import { Flag } from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Button, Card, Empty, ErrorBox, Loadable, PageTitle, Stars, Tabs } from '../../components/ui'
import { errorMessage, post, useFetch } from '../../lib/api'
import { formatDate } from '../../lib/constants'
import { usePageTitle } from '../../lib/usePageTitle'

export default function AdminReports() {
  const { t } = useTranslation()
  usePageTitle(t('admin.reports_title'))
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
      <PageTitle title={t('admin.reports_title')} subtitle={t('admin.reports_subtitle')} />
      <Tabs tabs={[['OPEN', t('admin.tab_open')], ['RESOLVED', t('admin.tab_sanctioned')], ['REJECTED', t('admin.tab_rejected')]]} value={status} onChange={setStatus} />
      <ErrorBox className="mb-4">{error}</ErrorBox>
      <Loadable loading={reports.loading} error={reports.error}>
        {reports.data?.length ? (
          <div className="space-y-4">
            {reports.data.map((report) => (
              <Card key={report.id}>
                <p className="text-xs text-slate-500">{t('admin.reported_by', { name: report.author_name, date: formatDate(report.created_at) })}</p>
                <p className="mt-1 text-sm text-slate-800"><span className="font-semibold">{t('request.reason')}</span> {report.reason}</p>

                {report.review_detail ? (
                  <div className="mt-3 rounded-xl bg-slate-50 p-3 text-sm">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-semibold text-slate-900">{t('admin.review_by', { name: report.review_detail.client_name })}</span>
                      <Stars value={report.review_detail.rating} />
                      {report.review_detail.status === 'HIDDEN' && <span className="rounded-full bg-slate-200 px-2 py-0.5 text-xs font-semibold text-slate-700">{t('admin.hidden')}</span>}
                    </div>
                    <p className="mt-1 whitespace-pre-line text-slate-700">{report.review_detail.comment || t('admin.no_comment')}</p>
                  </div>
                ) : (
                  <p className="mt-3 rounded-xl bg-slate-50 p-3 text-sm text-slate-700">{t('admin.reported_user')} <span className="font-semibold">{report.target_user_name}</span></p>
                )}

                {status === 'OPEN' ? (
                  <div className="mt-4 flex flex-wrap gap-2">
                    <Button variant="danger" size="sm" onClick={() => decide(report, 'sanction')}>{report.review ? t('admin.hide_review') : t('admin.suspend_user')}</Button>
                    <Button variant="secondary" size="sm" onClick={() => decide(report, 'reject')}>{t('admin.reject_report')}</Button>
                  </div>
                ) : (
                  <p className="mt-3 text-sm font-semibold text-slate-700">{t('admin.decision', { decision: report.decision })}</p>
                )}
              </Card>
            ))}
          </div>
        ) : (
          <Empty icon={Flag} title={t('admin.no_reports')} />
        )}
      </Loadable>
    </div>
  )
}

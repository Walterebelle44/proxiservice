import { ChevronRight, ClipboardList } from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router-dom'
import { Avatar, Button, Empty, ListSkeleton, Loadable, PageTitle, StatusPill, Tabs } from '../components/ui'
import { useFetch } from '../lib/api'
import { useAuth } from '../lib/auth'
import { timeAgo } from '../lib/constants'
import { usePageTitle } from '../lib/usePageTitle'

export function RequestCard({ request, asArtisan }) {
  const { t } = useTranslation()
  const other = asArtisan ? request.client_info : request.artisan_info
  return (
    <Link
      to={`/demandes/${request.id}`}
      className="flex items-center gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm transition hover:border-emerald-300 hover:shadow-md"
    >
      <Avatar name={other.name} src={other.photo} />
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2">
          <p className="font-bold text-slate-900">{other.name}</p>
          <StatusPill status={request.status} />
          {request.urgent && <span className="rounded-full bg-rose-100 px-2 py-0.5 text-xs font-semibold text-rose-700">{t('request.urgent')}</span>}
        </div>
        <p className="mt-0.5 line-clamp-1 text-sm text-slate-600">{request.description}</p>
        <p className="mt-0.5 text-xs text-slate-500">
          {request.category_name} · {timeAgo(request.created_at)}
          {request.can_review && !asArtisan && <span className="ml-2 font-semibold text-amber-700">{t('request.to_review')}</span>}
        </p>
      </div>
      <ChevronRight className="size-5 shrink-0 text-slate-400" />
    </Link>
  )
}

export default function Requests() {
  const { t } = useTranslation()
  usePageTitle(t('nav.my_requests'))
  const { user } = useAuth()
  const asArtisan = user.role === 'ARTISAN'
  const [group, setGroup] = useState('open')
  const requests = useFetch(`/requests/?group=${group}`)

  return (
    <div>
      <PageTitle title={asArtisan ? t('nav.requests') : t('nav.my_requests')} />
      <Tabs tabs={[['open', t('requests.tab_open')], ['closed', t('requests.tab_closed')]]} value={group} onChange={setGroup} />
      <Loadable {...requests} fallback={<ListSkeleton />}>
        {requests.data?.length ? (
          <div className="space-y-3">
            {requests.data.map((request, i) => (
              <div key={request.id} className="animate-slide-up" style={{ animationDelay: `${Math.min(i, 10) * 55}ms` }}>
                <RequestCard request={request} asArtisan={asArtisan} />
              </div>
            ))}
          </div>
        ) : (
          <Empty
            icon={ClipboardList}
            title={group === 'open' ? t('requests.empty_open') : t('requests.empty_closed')}
            action={!asArtisan && <Button as={Link} to="/artisans">{t('requests.find_artisan')}</Button>}
          >
            {asArtisan ? t('requests.empty_artisan') : t('requests.empty_client')}
          </Empty>
        )}
      </Loadable>
    </div>
  )
}

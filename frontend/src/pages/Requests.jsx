import { ChevronRight, ClipboardList } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Avatar, Button, Empty, ListSkeleton, Loadable, PageTitle, StatusPill, Tabs } from '../components/ui'
import { useFetch } from '../lib/api'
import { useAuth } from '../lib/auth'
import { timeAgo } from '../lib/constants'
import { usePageTitle } from '../lib/usePageTitle'

export function RequestCard({ request, asArtisan }) {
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
          {request.urgent && <span className="rounded-full bg-rose-100 px-2 py-0.5 text-xs font-semibold text-rose-700">Urgent</span>}
        </div>
        <p className="mt-0.5 line-clamp-1 text-sm text-slate-600">{request.description}</p>
        <p className="mt-0.5 text-xs text-slate-500">
          {request.category_name} · {timeAgo(request.created_at)}
          {request.can_review && !asArtisan && <span className="ml-2 font-semibold text-amber-700">Avis à donner</span>}
        </p>
      </div>
      <ChevronRight className="size-5 shrink-0 text-slate-400" />
    </Link>
  )
}

export default function Requests() {
  usePageTitle('Mes demandes')
  const { user } = useAuth()
  const asArtisan = user.role === 'ARTISAN'
  const [group, setGroup] = useState('open')
  const requests = useFetch(`/requests/?group=${group}`)

  return (
    <div>
      <PageTitle title={asArtisan ? 'Demandes reçues' : 'Mes demandes'} />
      <Tabs tabs={[['open', 'En cours'], ['closed', 'Historique']]} value={group} onChange={setGroup} />
      <Loadable {...requests} fallback={<ListSkeleton />}>
        {requests.data?.length ? (
          <div className="space-y-3">
            {requests.data.map((request) => <RequestCard key={request.id} request={request} asArtisan={asArtisan} />)}
          </div>
        ) : (
          <Empty
            icon={ClipboardList}
            title={group === 'open' ? 'Aucune demande en cours' : 'Aucune demande dans l\'historique'}
            action={!asArtisan && <Button as={Link} to="/artisans">Trouver un artisan</Button>}
          >
            {asArtisan ? 'Les demandes des clients apparaîtront ici.' : 'Envoyez une demande à un artisan pour commencer.'}
          </Empty>
        )}
      </Loadable>
    </div>
  )
}

import { ClipboardList, Flag, Star, UserCheck, Users, Wrench } from 'lucide-react'
import { Link } from 'react-router-dom'
import { Card, Loadable, PageTitle } from '../../components/ui'
import { useFetch } from '../../lib/api'
import { formatRating } from '../../lib/constants'
import { usePageTitle } from '../../lib/usePageTitle'

function Stat({ icon: Icon, label, value, tone, to }) {
  const content = (
    <Card className={`h-full p-4 ${to ? 'transition hover:border-emerald-300 hover:shadow-md' : ''}`}>
      <span className={`mb-2 inline-flex size-9 items-center justify-center rounded-xl ${tone}`}><Icon className="size-5" /></span>
      <p className="text-2xl font-extrabold text-slate-900">{value}</p>
      <p className="text-sm text-slate-500">{label}</p>
    </Card>
  )
  return to ? <Link to={to}>{content}</Link> : content
}

function Bars({ title, rows, color = 'bg-emerald-600' }) {
  const max = Math.max(1, ...rows.map((row) => row.count))
  return (
    <Card>
      <h2 className="mb-4 font-bold text-slate-900">{title}</h2>
      {rows.length ? (
        <ul className="space-y-3">
          {rows.map((row) => (
            <li key={row.label} className="text-sm">
              <div className="mb-1 flex justify-between">
                <span className="text-slate-600">{row.label}</span>
                <span className="font-bold text-slate-900">{row.count}</span>
              </div>
              <div className="h-2 overflow-hidden rounded-full bg-slate-100">
                <div className={`h-full rounded-full ${color}`} style={{ width: `${(row.count / max) * 100}%` }} />
              </div>
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-sm text-slate-500">Aucune donnée.</p>
      )}
    </Card>
  )
}

const monthLabel = (value) => new Date(`${value}-01`).toLocaleDateString('fr-FR', { month: 'long', year: 'numeric' })

export default function AdminDashboard() {
  usePageTitle('Tableau de bord')
  const stats = useFetch('/admin/stats/')
  const data = stats.data

  return (
    <div>
      <PageTitle title="Tableau de bord" subtitle="Vue d'ensemble de la plateforme." />
      <Loadable loading={stats.loading} error={stats.error}>
        {data && (
          <div className="space-y-5">
            <div className="grid grid-cols-2 gap-3 lg:grid-cols-3">
              <Stat icon={UserCheck} label="Artisans à valider" value={data.artisans_pending} tone="bg-amber-100 text-amber-700" to="/admin/artisans" />
              <Stat icon={Flag} label="Signalements ouverts" value={data.reports_open} tone="bg-rose-100 text-rose-700" to="/admin/signalements" />
              <Stat icon={Users} label="Clients inscrits" value={data.clients} tone="bg-sky-100 text-sky-700" to="/admin/utilisateurs" />
              <Stat icon={Wrench} label="Artisans inscrits" value={data.artisans} tone="bg-emerald-100 text-emerald-700" to="/admin/utilisateurs" />
              <Stat icon={ClipboardList} label="Demandes de prestation" value={data.requests} tone="bg-violet-100 text-violet-700" />
              <Stat icon={Star} label={`Note moyenne sur ${data.reviews} avis`} value={data.reviews ? formatRating(data.average_rating) : '-'} tone="bg-amber-100 text-amber-700" />
            </div>
            <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
              <Bars title="Demandes par statut" rows={data.requests_by_status} />
              <Bars title="Artisans validés par métier" rows={data.artisans_by_category.map((row) => ({ label: row.name, count: row.count }))} color="bg-sky-600" />
              <Bars title="Inscriptions par mois" rows={data.signups_by_month.map((row) => ({ label: monthLabel(row.month), count: row.count }))} color="bg-amber-500" />
            </div>
          </div>
        )}
      </Loadable>
    </div>
  )
}

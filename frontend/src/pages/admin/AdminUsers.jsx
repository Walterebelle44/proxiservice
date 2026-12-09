import { Search } from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Button, Card, ErrorBox, Loadable, PageTitle, Tabs, useConfirm, useToast } from '../../components/ui'
import { errorMessage, post, useFetch } from '../../lib/api'
import { formatDate } from '../../lib/constants'
import { usePageTitle } from '../../lib/usePageTitle'

export default function AdminUsers() {
  const { t } = useTranslation()
  usePageTitle(t('admin.users_title'))
  const [role, setRole] = useState('')
  const [query, setQuery] = useState('')
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(1)
  const [error, setError] = useState('')
  const ask = useConfirm()
  const toast = useToast()
  const users = useFetch(`/admin/users/?role=${role}&q=${encodeURIComponent(search)}&page=${page}&page_size=20`)

  const act = async (user) => {
    const action = user.is_active ? 'suspend' : 'reactivate'
    if (user.is_active && !(await ask(t('admin.suspend_confirm', { name: user.full_name })))) return
    setError('')
    post(`/admin/users/${user.id}/${action}/`)
      .then((updated) => {
        users.setData((data) => ({ ...data, results: data.results.map((item) => (item.id === updated.id ? updated : item)) }))
        toast(user.is_active ? t('admin.suspended') : t('admin.reactivated'))
      })
      .catch((failure) => setError(errorMessage(failure)))
  }

  return (
    <div>
      <PageTitle title={t('admin.users_title')} />
      <div className="flex flex-wrap items-start gap-x-3">
        <Tabs tabs={[['', t('common.all')], ['CLIENT', t('admin.tab_clients')], ['ARTISAN', t('admin.tab_artisans')], ['ADMIN', t('admin.tab_admins')]]} value={role} onChange={(value) => { setRole(value); setPage(1) }} />
        <form
          role="search"
          onSubmit={(event) => { event.preventDefault(); setSearch(query.trim()); setPage(1) }}
          className="relative mb-5 min-w-56 flex-1"
        >
          <Search className="pointer-events-none absolute left-3 top-1/2 size-5 -translate-y-1/2 text-slate-400" />
          <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder={t('admin.search_ph')} aria-label={t('admin.search_aria')} className="w-full rounded-xl border border-slate-300 bg-white py-2.5 pl-10 pr-3 text-sm focus:border-emerald-600 focus:outline-none" />
        </form>
      </div>
      <ErrorBox className="mb-4">{error}</ErrorBox>
      <Loadable loading={users.loading} error={users.error}>
        {users.data && (
          <>
            <Card className="relative overflow-x-auto p-0">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-slate-200 bg-slate-50 text-xs uppercase text-slate-500">
                  <tr>
                    <th className="px-4 py-3">{t('common.name')}</th>
                    <th className="px-4 py-3">{t('common.phone')}</th>
                    <th className="px-4 py-3">{t('common.role')}</th>
                    <th className="px-4 py-3">{t('admin.col_joined')}</th>
                    <th className="px-4 py-3">{t('common.state')}</th>
                    <th className="px-4 py-3"><span className="sr-only">{t('common.actions')}</span></th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {users.data.results.map((user) => (
                    <tr key={user.id}>
                      <td className="whitespace-nowrap px-4 py-3 font-semibold text-slate-900">{user.full_name}</td>
                      <td className="px-4 py-3 text-slate-600">{user.phone}</td>
                      <td className="px-4 py-3 text-slate-600">{t(`account.roles.${user.role}`)}</td>
                      <td className="whitespace-nowrap px-4 py-3 text-slate-600">{formatDate(user.date_joined)}</td>
                      <td className="px-4 py-3">
                        <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${user.is_active ? 'bg-emerald-100 text-emerald-800' : 'bg-rose-100 text-rose-800'}`}>
                          {user.is_active ? t('admin.active') : t('admin.suspended_badge')}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right">
                        {user.role !== 'ADMIN' && (
                          <Button variant={user.is_active ? 'ghost' : 'secondary'} size="sm" className={user.is_active ? 'text-rose-600 hover:bg-rose-50' : ''} onClick={() => act(user)}>
                            {user.is_active ? t('admin.suspend') : t('admin.reactivate')}
                          </Button>
                        )}
                      </td>
                    </tr>
                  ))}
                  {!users.data.results.length && (
                    <tr><td colSpan={6} className="px-4 py-8 text-center text-slate-500">{t('admin.no_users')}</td></tr>
                  )}
                </tbody>
              </table>
            </Card>
            <div className="mt-4 flex items-center justify-between text-sm text-slate-600">
              <span>{t('admin.users_count', { count: users.data.count })}</span>
              <div className="flex gap-2">
                <Button variant="secondary" size="sm" disabled={!users.data.previous} onClick={() => setPage(page - 1)}>{t('common.prev')}</Button>
                <Button variant="secondary" size="sm" disabled={!users.data.next} onClick={() => setPage(page + 1)}>{t('common.next')}</Button>
              </div>
            </div>
          </>
        )}
      </Loadable>
    </div>
  )
}

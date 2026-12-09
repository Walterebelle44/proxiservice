import { Bell } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { useNavigate } from 'react-router-dom'
import { Button, Empty, Loadable, PageTitle } from '../components/ui'
import { post, useFetch } from '../lib/api'
import { timeAgo } from '../lib/constants'
import { usePageTitle } from '../lib/usePageTitle'

export default function Notifications() {
  const { t } = useTranslation()
  usePageTitle(t('notif.title'))
  const navigate = useNavigate()
  const notifications = useFetch('/notifications/')
  const items = notifications.data?.results || []

  const markRead = (id) =>
    post('/notifications/', id ? { id } : {}).then(() => {
      notifications.setData((data) => ({
        unread: id ? Math.max(0, data.unread - 1) : 0,
        results: data.results.map((item) => (!id || item.id === id ? { ...item, read: true } : item)),
      }))
      window.dispatchEvent(new Event('notifications-read'))
    })

  const open = (item) => {
    if (!item.read) markRead(item.id)
    if (item.link) navigate(item.link)
  }

  return (
    <div className="mx-auto max-w-2xl">
      <PageTitle
        title={t('notif.title')}
        action={notifications.data?.unread > 0 && <Button variant="secondary" size="sm" onClick={() => markRead()}>{t('notif.mark_read')}</Button>}
      />
      <Loadable {...notifications}>
        {items.length ? (
          <ul className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
            {items.map((item, i) => (
              <li key={item.id} className="animate-slide-up border-b border-slate-100 last:border-0" style={{ animationDelay: `${Math.min(i, 10) * 45}ms` }}>
                <button onClick={() => open(item)} className={`flex w-full items-start gap-3 px-4 py-3.5 text-left hover:bg-slate-50 ${item.read ? '' : 'bg-emerald-50/60'}`}>
                  <span className={`mt-1.5 size-2.5 shrink-0 rounded-full ${item.read ? 'bg-transparent' : 'bg-emerald-600'}`} />
                  <span className="min-w-0 flex-1">
                    <span className={`block text-sm ${item.read ? 'font-medium text-slate-700' : 'font-bold text-slate-900'}`}>{item.title}</span>
                    {item.body && <span className="block text-sm text-slate-600">{item.body}</span>}
                    <span className="mt-0.5 block text-xs text-slate-400">{timeAgo(item.created_at)}</span>
                  </span>
                </button>
              </li>
            ))}
          </ul>
        ) : (
          <Empty icon={Bell} title={t('notif.empty')}>{t('notif.empty_sub')}</Empty>
        )}
      </Loadable>
    </div>
  )
}

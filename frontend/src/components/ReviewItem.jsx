import { CornerDownRight, Flag } from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { errorMessage, post } from '../lib/api'
import { useAuth } from '../lib/auth'
import { formatDate } from '../lib/constants'
import { Avatar, Button, ErrorBox, Field, Modal, PhotoGrid, Stars } from './ui'

function ReportModal({ reviewId, onClose }) {
  const { t } = useTranslation()
  const [reason, setReason] = useState('')
  const [state, setState] = useState({ loading: false, error: '', done: false })

  const submit = (event) => {
    event.preventDefault()
    setState({ loading: true, error: '', done: false })
    post('/reports/', { review: reviewId, reason })
      .then(() => setState({ loading: false, error: '', done: true }))
      .catch((error) => setState({ loading: false, error: errorMessage(error), done: false }))
  }

  return (
    <Modal title={t('review.report_title')} onClose={onClose}>
      {state.done ? (
        <div className="space-y-4">
          <p className="text-sm text-slate-600">{t('review.report_done')}</p>
          <Button onClick={onClose} className="w-full">{t('common.close')}</Button>
        </div>
      ) : (
        <form onSubmit={submit} className="space-y-4">
          <Field as="textarea" rows={4} required label={t('review.report_reason')} placeholder={t('review.report_placeholder')} value={reason} onChange={(e) => setReason(e.target.value)} />
          <ErrorBox>{state.error}</ErrorBox>
          <Button type="submit" variant="danger" loading={state.loading} className="w-full">{t('review.report_send')}</Button>
        </form>
      )}
    </Modal>
  )
}

export default function ReviewItem({ review, onReplied }) {
  const { t } = useTranslation()
  const { user } = useAuth()
  const [reporting, setReporting] = useState(false)
  const [reply, setReply] = useState('')
  const [state, setState] = useState({ open: false, loading: false, error: '' })
  const isOwner = user?.role === 'ARTISAN' && user.profile_id === review.artisan_id

  const sendReply = (event) => {
    event.preventDefault()
    setState((s) => ({ ...s, loading: true, error: '' }))
    post(`/reviews/${review.id}/reply/`, { reply })
      .then((updated) => {
        setState({ open: false, loading: false, error: '' })
        onReplied?.(updated)
      })
      .catch((error) => setState((s) => ({ ...s, loading: false, error: errorMessage(error) })))
  }

  return (
    <article className="border-b border-slate-100 py-5 last:border-0">
      <div className="flex items-start gap-3">
        <Avatar name={review.client_name} src={review.client_photo} size="size-10" text="text-sm" />
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center justify-between gap-x-3">
            <p className="font-semibold text-slate-900">{review.client_name}</p>
            <p className="text-xs text-slate-500">{formatDate(review.created_at)}</p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Stars value={review.rating} />
            <span className="text-xs text-slate-500">{review.category} · {t('review.verified')}</span>
          </div>
          {review.comment && <p className="mt-2 whitespace-pre-line text-sm text-slate-700">{review.comment}</p>}
          <div className="mt-3">
            <PhotoGrid photos={review.photos} className="max-w-sm grid-cols-4" />
          </div>

          {review.reply && (
            <div className="mt-3 flex gap-2 rounded-xl bg-slate-50 p-3 text-sm">
              <CornerDownRight className="mt-0.5 size-4 shrink-0 text-slate-400" />
              <div>
                <p className="font-semibold text-slate-800">{t('review.artisan_reply')}</p>
                <p className="whitespace-pre-line text-slate-600">{review.reply}</p>
              </div>
            </div>
          )}

          {isOwner && !review.reply && !state.open && (
            <Button variant="secondary" size="sm" className="mt-3" onClick={() => setState((s) => ({ ...s, open: true }))}>
              {t('review.reply_cta')}
            </Button>
          )}
          {state.open && (
            <form onSubmit={sendReply} className="mt-3 space-y-2">
              <Field as="textarea" rows={3} required placeholder={t('review.reply_placeholder')} value={reply} onChange={(e) => setReply(e.target.value)} />
              <ErrorBox>{state.error}</ErrorBox>
              <div className="flex gap-2">
                <Button type="submit" size="sm" loading={state.loading}>{t('review.reply_publish')}</Button>
                <Button type="button" variant="ghost" size="sm" onClick={() => setState((s) => ({ ...s, open: false }))}>{t('common.cancel')}</Button>
              </div>
            </form>
          )}

          {user && user.role !== 'ADMIN' && (
            <button onClick={() => setReporting(true)} className="mt-3 inline-flex items-center gap-1 text-xs text-slate-400 hover:text-rose-600">
              <Flag className="size-3.5" /> {t('review.report')}
            </button>
          )}
        </div>
      </div>
      {reporting && <ReportModal reviewId={review.id} onClose={() => setReporting(false)} />}
    </article>
  )
}

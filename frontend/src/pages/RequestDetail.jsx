import { ArrowLeft, CalendarDays, Check, Download, Info, MapPin, MessageCircle, Phone, Send, Wallet } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link, useParams } from 'react-router-dom'
import ReviewItem from '../components/ReviewItem'
import { Avatar, Button, Card, ErrorBox, Field, FilePicker, Loadable, Modal, PhotoGrid, StarInput, StatusPill, useToast } from '../components/ui'
import { api, download, errorMessage, patch, post, toFormData, useFetch } from '../lib/api'
import { useAuth } from '../lib/auth'
import { criteria, STEPS, stepLabels, compressImage, formatDate, formatDateTime, formatPrice } from '../lib/constants'
import { usePageTitle } from '../lib/usePageTitle'

const OPEN = ['PENDING', 'ACCEPTED', 'IN_PROGRESS', 'FINISHED']

function Stepper({ status }) {
  const { t } = useTranslation()
  const current = status === 'REVIEWED' ? STEPS.length : STEPS.indexOf(status)
  return (
    <ol className="flex" aria-label={t('request.progress')}>
      {stepLabels().map((label, index) => {
        const done = index < current || status === 'DONE' || status === 'REVIEWED'
        const active = index === current
        return (
          <li key={label} className="relative flex flex-1 flex-col items-center text-center" aria-current={active ? 'step' : undefined}>
            {index > 0 && <span className={`absolute right-1/2 top-3.5 h-0.5 w-full -translate-y-1/2 transition-colors duration-500 ${done || active ? 'bg-emerald-600' : 'bg-slate-200'}`} />}
            <span
              className={`relative z-10 flex size-7 items-center justify-center rounded-full text-xs font-bold transition-all duration-300 ${
                done ? 'bg-emerald-600 text-white' : active ? 'bg-white text-emerald-700 ring-2 ring-emerald-600' : 'bg-slate-200 text-slate-500'
              }`}
            >
              {active && <span className="animate-ping absolute inset-0 rounded-full bg-emerald-500/30" aria-hidden />}
              {done ? <Check className="size-4" /> : index + 1}
            </span>
            <span className={`mt-1.5 text-[11px] font-semibold sm:text-xs ${done || active ? 'text-slate-900' : 'text-slate-400'}`}>{label}</span>
          </li>
        )
      })}
    </ol>
  )
}

function ActionModal({ action, onClose, onSubmit }) {
  const { t } = useTranslation()
  const [values, setValues] = useState({ quote_amount: '', quote_delay: '', reason: '' })
  const [state, setState] = useState({ loading: false, error: '' })
  const set = (key) => (event) => setValues({ ...values, [key]: event.target.value })
  const config = {
    accept: { title: t('request.accept_title'), button: t('request.accept'), variant: 'primary' },
    refuse: { title: t('request.refuse_title'), button: t('request.refuse_title'), variant: 'danger' },
    cancel: { title: t('request.cancel_title'), button: t('request.cancel_confirm'), variant: 'danger' },
  }[action]

  const submit = (event) => {
    event.preventDefault()
    setState({ loading: true, error: '' })
    onSubmit(action, values).catch((error) => setState({ loading: false, error: errorMessage(error) }))
  }

  return (
    <Modal title={config.title} onClose={onClose}>
      <form onSubmit={submit} className="space-y-4">
        {action === 'accept' ? (
          <>
            <p className="text-sm text-slate-600">{t('request.accept_hint')}</p>
            <Field type="number" min="0" step="100" label={t('request.quote_amount')} placeholder={t('request.quote_amount_ph')} value={values.quote_amount} onChange={set('quote_amount')} />
            <Field label={t('request.quote_delay')} placeholder={t('request.quote_delay_ph')} value={values.quote_delay} onChange={set('quote_delay')} />
          </>
        ) : (
          <Field as="textarea" rows={3} label={t('request.reason')} placeholder={t('request.reason_ph')} value={values.reason} onChange={set('reason')} />
        )}
        <ErrorBox>{state.error}</ErrorBox>
        <Button type="submit" variant={config.variant} loading={state.loading} className="w-full">{config.button}</Button>
      </form>
    </Modal>
  )
}

function ReviewForm({ requestId, initial, onDone }) {
  const { t } = useTranslation()
  const [marks, setMarks] = useState({
    quality: initial?.quality || 0,
    punctuality: initial?.punctuality || 0,
    price: initial?.price || 0,
    behavior: initial?.behavior || 0,
  })
  const [comment, setComment] = useState(initial?.comment || '')
  const [photos, setPhotos] = useState([])
  const [state, setState] = useState({ loading: false, error: '' })

  const submit = async (event) => {
    event.preventDefault()
    if (Object.values(marks).some((mark) => !mark)) return setState({ loading: false, error: t('review.rate_all') })
    setState({ loading: true, error: '' })
    try {
      if (initial) {
        await patch(`/requests/${requestId}/review/`, { ...marks, comment })
      } else {
        const compressed = await Promise.all(photos.map((file) => compressImage(file)))
        await post(`/requests/${requestId}/review/`, toFormData({ ...marks, comment, new_photos: compressed }))
      }
      return onDone()
    } catch (error) {
      return setState({ loading: false, error: errorMessage(error) })
    }
  }

  return (
    <Card className="border-amber-300 bg-amber-50/50">
      <h2 className="text-lg font-bold text-slate-900">{initial ? t('review.edit_title') : t('review.title')}</h2>
      <p className="mb-4 text-sm text-slate-600">
        {initial ? t('review.edit_sub') : t('review.subtitle')}
      </p>
      <form onSubmit={submit} className="space-y-4">
        {criteria().map(({ key, label, question }) => (
          <div key={key} className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-white p-3">
            <div>
              <p className="text-sm font-semibold text-slate-900">{label}</p>
              <p className="text-xs text-slate-500">{question}</p>
            </div>
            <StarInput label={label} value={marks[key]} onChange={(value) => setMarks({ ...marks, [key]: value })} />
          </div>
        ))}
        <Field as="textarea" rows={3} label={t('review.comment')} placeholder={t('review.comment_ph')} value={comment} onChange={(e) => setComment(e.target.value)} />
        {!initial && <FilePicker label={t('review.photos')} files={photos} onChange={setPhotos} />}
        <ErrorBox>{state.error}</ErrorBox>
        <Button type="submit" size="lg" loading={state.loading} className="w-full">{initial ? t('review.save') : t('review.publish')}</Button>
      </form>
    </Card>
  )
}

function Messages({ requestId, open, userId }) {
  const { t } = useTranslation()
  const [messages, setMessages] = useState([])
  const [content, setContent] = useState('')
  const [error, setError] = useState('')
  const bottom = useRef(null)

  useEffect(() => {
    const load = () => api(`/requests/${requestId}/messages/`).then(setMessages).catch(() => {})
    load()
    const timer = setInterval(load, 15000)
    return () => clearInterval(timer)
  }, [requestId])

  useEffect(() => {
    bottom.current?.scrollIntoView({ block: 'nearest' })
  }, [messages.length])

  const send = (event) => {
    event.preventDefault()
    if (!content.trim()) return
    setError('')
    post(`/requests/${requestId}/messages/`, { content: content.trim() })
      .then((message) => {
        setMessages((list) => [...list, message])
        setContent('')
      })
      .catch((failure) => setError(errorMessage(failure)))
  }

  if (!open && !messages.length) return null
  return (
    <Card>
      <h2 className="mb-3 flex items-center gap-2 text-lg font-bold text-slate-900"><MessageCircle className="size-5" /> {t('request.messages_title')}</h2>
      <div className="max-h-80 space-y-2 overflow-y-auto" aria-live="polite">
        {!messages.length && <p className="text-sm text-slate-500">{t('request.messages_empty')}</p>}
        {messages.map((message) => {
          const mine = message.author === userId
          return (
            <div key={message.id} className={`flex ${mine ? 'justify-end' : 'justify-start'}`}>
              <div className={`max-w-[80%] rounded-2xl px-3.5 py-2 text-sm ${mine ? 'bg-emerald-700 text-white' : 'bg-slate-100 text-slate-800'}`}>
                <p className="whitespace-pre-line">{message.content}</p>
                <p className={`mt-0.5 text-[11px] ${mine ? 'text-emerald-100' : 'text-slate-500'}`}>{formatDateTime(message.created_at)}</p>
              </div>
            </div>
          )
        })}
        <div ref={bottom} />
      </div>
      {open && (
        <form onSubmit={send} className="mt-3 flex gap-2">
          <input
            value={content}
            onChange={(e) => setContent(e.target.value)}
            placeholder={t('request.message_ph')}
            aria-label={t('request.message_aria')}
            className="min-w-0 flex-1 rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-emerald-600 focus:outline-none"
          />
          <Button type="submit" aria-label={t('common.send')}><Send className="size-4" /></Button>
        </form>
      )}
      <ErrorBox className="mt-2">{error}</ErrorBox>
    </Card>
  )
}

export default function RequestDetail() {
  const { t } = useTranslation()
  usePageTitle(t('request.title'))
  const { id } = useParams()
  const { user } = useAuth()
  const { data: request, loading, error, setData, reload } = useFetch(`/requests/${id}/`)
  const [modal, setModal] = useState(null)
  const [action, setAction] = useState({ loading: '', error: '' })
  const [editingReview, setEditingReview] = useState(false)
  const toast = useToast()
  const asArtisan = user.role === 'ARTISAN'

  const run = (name, values = {}) =>
    post(`/requests/${id}/${name}/`, values).then((updated) => {
      setData(updated)
      setModal(null)
    })

  const downloadQuote = () =>
    download(`/requests/${id}/quote.pdf/`, `devis-${id}.pdf`)
      .catch((failure) => toast(errorMessage(failure), 'error'))

  const quick = (name) => {
    setAction({ loading: name, error: '' })
    run(name)
      .then(() => setAction({ loading: '', error: '' }))
      .catch((failure) => setAction({ loading: '', error: errorMessage(failure) }))
  }

  if (!request) return <Loadable loading={loading} error={error} />

  const { status } = request
  const other = asArtisan ? request.client_info : request.artisan_info
  const closedText = { REFUSED: t('request.closed_refused'), EXPIRED: t('request.closed_expired'), CANCELLED: t('request.closed_cancelled') }[status]
  const hint = { client: t(`request.hint_client_${status.toLowerCase()}`, { defaultValue: '' }), artisan: t(`request.hint_artisan_${status.toLowerCase()}`, { defaultValue: '' }) }[user.role.toLowerCase()]
  const canCancel = ['ACCEPTED', 'IN_PROGRESS'].includes(status) || (status === 'PENDING' && !asArtisan)
  const whatsapp = other.phone?.startsWith('+') && `https://wa.me/${other.phone.slice(1)}`

  return (
    <div className="mx-auto max-w-2xl space-y-4">
      <Link to="/demandes" className="inline-flex items-center gap-1 text-sm font-semibold text-slate-600 hover:text-emerald-700">
        <ArrowLeft className="size-4" /> {asArtisan ? t('nav.requests') : t('nav.my_requests')}
      </Link>

      <Card>
        <div className="mb-5 flex items-center gap-3">
          <Avatar name={other.name} src={other.photo} />
          <div className="min-w-0 flex-1">
            <p className="text-xs text-slate-500">{asArtisan ? t('account.roles.CLIENT') : t('account.roles.ARTISAN')}</p>
            {asArtisan ? (
              <p className="font-bold text-slate-900">{other.name}</p>
            ) : (
              <Link to={`/artisans/${other.profile_id}`} className="font-bold text-slate-900 hover:text-emerald-700 hover:underline">{other.name}</Link>
            )}
          </div>
          <StatusPill status={status} />
        </div>
        {closedText ? (
          <div className="rounded-xl bg-slate-100 p-3 text-sm text-slate-700">
            {closedText}
            {request.close_reason && <span className="mt-1 block text-slate-600">{t('request.reason_label', { reason: request.close_reason })}</span>}
          </div>
        ) : (
          <Stepper status={status} />
        )}
        {hint && (
          <p className="mt-4 flex items-start gap-2 rounded-xl bg-emerald-50 p-3 text-sm text-emerald-900">
            <Info className="mt-0.5 size-4 shrink-0" /> {hint}
          </p>
        )}

        <ErrorBox className="mt-4">{action.error}</ErrorBox>
        <div className="mt-4 flex flex-wrap gap-2 empty:hidden">
          {asArtisan && status === 'PENDING' && (
            <>
              <Button onClick={() => setModal('accept')}>{t('request.accept')}</Button>
              <Button variant="secondary" onClick={() => setModal('refuse')}>{t('request.refuse')}</Button>
            </>
          )}
          {asArtisan && status === 'ACCEPTED' && <Button loading={action.loading === 'start'} onClick={() => quick('start')}>{t('request.start')}</Button>}
          {asArtisan && status === 'IN_PROGRESS' && <Button loading={action.loading === 'finish'} onClick={() => quick('finish')}>{t('request.finish')}</Button>}
          {!asArtisan && status === 'FINISHED' && <Button loading={action.loading === 'confirm'} onClick={() => quick('confirm')}>{t('request.confirm_end')}</Button>}
          {canCancel && <Button variant="ghost" className="text-rose-600 hover:bg-rose-50" onClick={() => setModal('cancel')}>{t('request.cancel_title')}</Button>}
        </div>
      </Card>

      {!asArtisan && request.can_review && <ReviewForm requestId={id} onDone={reload} />}

      {request.review && !editingReview && (
        <Card>
          <div className="flex items-center justify-between gap-3">
            <h2 className="text-lg font-bold text-slate-900">{asArtisan ? t('request.client_review') : t('request.your_review')}</h2>
            {!asArtisan && request.review.editable && (
              <Button variant="secondary" size="sm" onClick={() => setEditingReview(true)}>{t('common.edit')}</Button>
            )}
          </div>
          {request.review.status === 'HIDDEN' && <p className="mt-2 rounded-xl bg-slate-100 p-3 text-sm text-slate-600">{t('request.review_hidden')}</p>}
          <ReviewItem review={request.review} onReplied={(review) => setData({ ...request, review })} />
        </Card>
      )}
      {editingReview && <ReviewForm requestId={id} initial={request.review} onDone={() => { setEditingReview(false); reload() }} />}

      {other.phone && (
        <Card>
          <h2 className="mb-3 text-lg font-bold text-slate-900">{t('request.direct_contact')}</h2>
          <div className="flex flex-wrap gap-2">
            <Button as="a" href={`tel:${other.phone}`} variant="secondary"><Phone className="size-4" /> {t('request.call', { phone: other.phone })}</Button>
            {whatsapp && <Button as="a" href={whatsapp} target="_blank" rel="noreferrer" variant="secondary">WhatsApp</Button>}
          </div>
        </Card>
      )}

      <Card>
        <div className="mb-2 flex flex-wrap items-center gap-2">
          <h2 className="text-lg font-bold text-slate-900">{t('request.details')}</h2>
          {request.urgent && <span className="rounded-full bg-rose-100 px-2 py-0.5 text-xs font-semibold text-rose-700">{t('request.urgent')}</span>}
        </div>
        <p className="text-xs text-slate-500">{request.category_name} · {t('request.sent_on', { date: formatDate(request.created_at) })}</p>
        <p className="mt-3 whitespace-pre-line text-sm text-slate-700">{request.description}</p>
        <div className="mt-3"><PhotoGrid photos={request.photos} /></div>
        <dl className="mt-4 space-y-2 text-sm text-slate-700">
          <div className="flex items-start gap-2"><MapPin className="mt-0.5 size-4 shrink-0 text-slate-400" /><dd>{request.address}</dd></div>
          {request.desired_date && (
            <div className="flex items-start gap-2"><CalendarDays className="mt-0.5 size-4 shrink-0 text-slate-400" /><dd>{t('request.desired_on', { date: formatDate(request.desired_date) })}</dd></div>
          )}
          {(request.quote_amount !== null || request.quote_delay) && (
            <div className="flex items-start gap-2">
              <Wallet className="mt-0.5 size-4 shrink-0 text-slate-400" />
              <dd className="flex flex-wrap items-center gap-x-2 gap-y-1">
                <span>
                  {t('request.quote_label')} <span className="font-semibold">{request.quote_amount !== null ? formatPrice(request.quote_amount) : t('request.quote_tbd')}</span>
                  {request.quote_delay && ` · ${request.quote_delay}`}
                </span>
                {request.quote_amount !== null && (
                  <button
                    type="button"
                    onClick={downloadQuote}
                    className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700 transition hover:bg-emerald-100"
                  >
                    <Download className="size-3.5" /> PDF
                  </button>
                )}
              </dd>
            </div>
          )}
        </dl>
      </Card>

      <Messages requestId={id} open={OPEN.includes(status)} userId={user.id} />

      {modal && <ActionModal action={modal} onClose={() => setModal(null)} onSubmit={run} />}
    </div>
  )
}

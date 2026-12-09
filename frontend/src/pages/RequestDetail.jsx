import { ArrowLeft, CalendarDays, Check, Download, Info, MapPin, MessageCircle, Phone, Send, Wallet } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import ReviewItem from '../components/ReviewItem'
import { Avatar, Button, Card, ErrorBox, Field, FilePicker, Loadable, Modal, PhotoGrid, StarInput, StatusPill, useToast } from '../components/ui'
import { api, download, errorMessage, patch, post, toFormData, useFetch } from '../lib/api'
import { useAuth } from '../lib/auth'
import { CRITERIA, STEPS, STEP_LABELS, compressImage, formatDate, formatDateTime, formatPrice } from '../lib/constants'
import { usePageTitle } from '../lib/usePageTitle'

const OPEN = ['PENDING', 'ACCEPTED', 'IN_PROGRESS', 'FINISHED']
const CLOSED_TEXT = {
  REFUSED: "L'artisan n'a pas pu prendre cette demande.",
  EXPIRED: "L'artisan n'a pas répondu dans les 48 heures. La demande a expiré.",
  CANCELLED: 'Cette demande a été annulée.',
}
const HINTS = {
  CLIENT: {
    PENDING: "Votre demande est envoyée. L'artisan a 48 heures pour répondre ; vous serez prévenu dès qu'il le fait.",
    ACCEPTED: "L'artisan a accepté. Vous pouvez maintenant le contacter directement pour convenir des détails.",
    IN_PROGRESS: 'Le travail est en cours.',
    FINISHED: "L'artisan indique avoir terminé. Confirmez la fin de la prestation pour pouvoir donner votre avis.",
    DONE: 'Prestation terminée. Votre avis aide les autres clients et récompense le bon travail.',
  },
  ARTISAN: {
    PENDING: 'Répondez rapidement : sans réponse sous 48 heures, la demande expire.',
    ACCEPTED: 'Contactez le client pour convenir des détails, puis indiquez quand vous commencez.',
    IN_PROGRESS: 'Quand le travail est fini, déclarez la prestation terminée.',
    FINISHED: 'En attente de la confirmation du client (automatique après 7 jours).',
    DONE: "Prestation confirmée. Le client peut maintenant laisser un avis.",
  },
}

function Stepper({ status }) {
  const current = status === 'REVIEWED' ? STEPS.length : STEPS.indexOf(status)
  return (
    <ol className="flex" aria-label="Avancement de la demande">
      {STEP_LABELS.map((label, index) => {
        const done = index < current || status === 'DONE' || status === 'REVIEWED'
        const active = index === current
        return (
          <li key={label} className="relative flex flex-1 flex-col items-center text-center" aria-current={active ? 'step' : undefined}>
            {index > 0 && <span className={`absolute right-1/2 top-3.5 h-0.5 w-full -translate-y-1/2 ${done || active ? 'bg-emerald-600' : 'bg-slate-200'}`} />}
            <span
              className={`relative z-10 flex size-7 items-center justify-center rounded-full text-xs font-bold ${
                done ? 'bg-emerald-600 text-white' : active ? 'bg-white text-emerald-700 ring-2 ring-emerald-600' : 'bg-slate-200 text-slate-500'
              }`}
            >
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
  const [values, setValues] = useState({ quote_amount: '', quote_delay: '', reason: '' })
  const [state, setState] = useState({ loading: false, error: '' })
  const set = (key) => (event) => setValues({ ...values, [key]: event.target.value })
  const config = {
    accept: { title: 'Accepter la demande', button: 'Accepter', variant: 'primary' },
    refuse: { title: 'Refuser la demande', button: 'Refuser la demande', variant: 'danger' },
    cancel: { title: 'Annuler la demande', button: "Confirmer l'annulation", variant: 'danger' },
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
            <p className="text-sm text-slate-600">Indiquez si possible un prix et un délai : le client saura à quoi s'attendre.</p>
            <Field type="number" min="0" step="100" label="Prix estimé (FCFA)" placeholder="Ex. 15000" value={values.quote_amount} onChange={set('quote_amount')} />
            <Field label="Délai ou date d'intervention" placeholder="Ex. demain matin, 3 jours" value={values.quote_delay} onChange={set('quote_delay')} />
          </>
        ) : (
          <Field as="textarea" rows={3} label="Motif" placeholder="Expliquez brièvement pourquoi" value={values.reason} onChange={set('reason')} />
        )}
        <ErrorBox>{state.error}</ErrorBox>
        <Button type="submit" variant={config.variant} loading={state.loading} className="w-full">{config.button}</Button>
      </form>
    </Modal>
  )
}

function ReviewForm({ requestId, initial, onDone }) {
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
    if (Object.values(marks).some((mark) => !mark)) return setState({ loading: false, error: 'Merci de noter les quatre critères.' })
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
      <h2 className="text-lg font-bold text-slate-900">{initial ? 'Modifier votre avis' : 'Donnez votre avis'}</h2>
      <p className="mb-4 text-sm text-slate-600">
        {initial ? 'Modifiable pendant 48 heures après publication. Les photos ne peuvent pas être remplacées.' : 'Votre avis sera public et associé à cette prestation.'}
      </p>
      <form onSubmit={submit} className="space-y-4">
        {CRITERIA.map(({ key, label, question }) => (
          <div key={key} className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-white p-3">
            <div>
              <p className="text-sm font-semibold text-slate-900">{label}</p>
              <p className="text-xs text-slate-500">{question}</p>
            </div>
            <StarInput label={label} value={marks[key]} onChange={(value) => setMarks({ ...marks, [key]: value })} />
          </div>
        ))}
        <Field as="textarea" rows={3} label="Votre commentaire" placeholder="Racontez comment s'est passée la prestation." value={comment} onChange={(e) => setComment(e.target.value)} />
        {!initial && <FilePicker label="Photos du résultat" files={photos} onChange={setPhotos} />}
        <ErrorBox>{state.error}</ErrorBox>
        <Button type="submit" size="lg" loading={state.loading} className="w-full">{initial ? 'Enregistrer les modifications' : 'Publier mon avis'}</Button>
      </form>
    </Card>
  )
}

function Messages({ requestId, open, userId }) {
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
      <h2 className="mb-3 flex items-center gap-2 text-lg font-bold text-slate-900"><MessageCircle className="size-5" /> Messages</h2>
      <div className="max-h-80 space-y-2 overflow-y-auto" aria-live="polite">
        {!messages.length && <p className="text-sm text-slate-500">Aucun message. Posez une question ou précisez votre besoin.</p>}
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
            placeholder="Écrire un message..."
            aria-label="Message"
            className="min-w-0 flex-1 rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-emerald-600 focus:outline-none"
          />
          <Button type="submit" aria-label="Envoyer"><Send className="size-4" /></Button>
        </form>
      )}
      <ErrorBox className="mt-2">{error}</ErrorBox>
    </Card>
  )
}

export default function RequestDetail() {
  usePageTitle('Ma demande')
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
  const closedText = CLOSED_TEXT[status]
  const hint = HINTS[user.role]?.[status]
  const canCancel = ['ACCEPTED', 'IN_PROGRESS'].includes(status) || (status === 'PENDING' && !asArtisan)
  const whatsapp = other.phone?.startsWith('+') && `https://wa.me/${other.phone.slice(1)}`

  return (
    <div className="mx-auto max-w-2xl space-y-4">
      <Link to="/demandes" className="inline-flex items-center gap-1 text-sm font-semibold text-slate-600 hover:text-emerald-700">
        <ArrowLeft className="size-4" /> {asArtisan ? 'Demandes reçues' : 'Mes demandes'}
      </Link>

      <Card>
        <div className="mb-5 flex items-center gap-3">
          <Avatar name={other.name} src={other.photo} />
          <div className="min-w-0 flex-1">
            <p className="text-xs text-slate-500">{asArtisan ? 'Client' : 'Artisan'}</p>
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
            {request.close_reason && <span className="mt-1 block text-slate-600">Motif : {request.close_reason}</span>}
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
              <Button onClick={() => setModal('accept')}>Accepter</Button>
              <Button variant="secondary" onClick={() => setModal('refuse')}>Refuser</Button>
            </>
          )}
          {asArtisan && status === 'ACCEPTED' && <Button loading={action.loading === 'start'} onClick={() => quick('start')}>Je commence le travail</Button>}
          {asArtisan && status === 'IN_PROGRESS' && <Button loading={action.loading === 'finish'} onClick={() => quick('finish')}>Déclarer la prestation terminée</Button>}
          {!asArtisan && status === 'FINISHED' && <Button loading={action.loading === 'confirm'} onClick={() => quick('confirm')}>Confirmer la fin de la prestation</Button>}
          {canCancel && <Button variant="ghost" className="text-rose-600 hover:bg-rose-50" onClick={() => setModal('cancel')}>Annuler la demande</Button>}
        </div>
      </Card>

      {!asArtisan && request.can_review && <ReviewForm requestId={id} onDone={reload} />}

      {request.review && !editingReview && (
        <Card>
          <div className="flex items-center justify-between gap-3">
            <h2 className="text-lg font-bold text-slate-900">{asArtisan ? 'Avis du client' : 'Votre avis'}</h2>
            {!asArtisan && request.review.editable && (
              <Button variant="secondary" size="sm" onClick={() => setEditingReview(true)}>Modifier</Button>
            )}
          </div>
          {request.review.status === 'HIDDEN' && <p className="mt-2 rounded-xl bg-slate-100 p-3 text-sm text-slate-600">Cet avis a été masqué par l'administrateur et ne compte plus dans la note.</p>}
          <ReviewItem review={request.review} onReplied={(review) => setData({ ...request, review })} />
        </Card>
      )}
      {editingReview && <ReviewForm requestId={id} initial={request.review} onDone={() => { setEditingReview(false); reload() }} />}

      {other.phone && (
        <Card>
          <h2 className="mb-3 text-lg font-bold text-slate-900">Contact direct</h2>
          <div className="flex flex-wrap gap-2">
            <Button as="a" href={`tel:${other.phone}`} variant="secondary"><Phone className="size-4" /> Appeler le {other.phone}</Button>
            {whatsapp && <Button as="a" href={whatsapp} target="_blank" rel="noreferrer" variant="secondary">WhatsApp</Button>}
          </div>
        </Card>
      )}

      <Card>
        <div className="mb-2 flex flex-wrap items-center gap-2">
          <h2 className="text-lg font-bold text-slate-900">Détail de la demande</h2>
          {request.urgent && <span className="rounded-full bg-rose-100 px-2 py-0.5 text-xs font-semibold text-rose-700">Urgent</span>}
        </div>
        <p className="text-xs text-slate-500">{request.category_name} · envoyée le {formatDate(request.created_at)}</p>
        <p className="mt-3 whitespace-pre-line text-sm text-slate-700">{request.description}</p>
        <div className="mt-3"><PhotoGrid photos={request.photos} /></div>
        <dl className="mt-4 space-y-2 text-sm text-slate-700">
          <div className="flex items-start gap-2"><MapPin className="mt-0.5 size-4 shrink-0 text-slate-400" /><dd>{request.address}</dd></div>
          {request.desired_date && (
            <div className="flex items-start gap-2"><CalendarDays className="mt-0.5 size-4 shrink-0 text-slate-400" /><dd>Souhaitée le {formatDate(request.desired_date)}</dd></div>
          )}
          {(request.quote_amount !== null || request.quote_delay) && (
            <div className="flex items-start gap-2">
              <Wallet className="mt-0.5 size-4 shrink-0 text-slate-400" />
              <dd className="flex flex-wrap items-center gap-x-2 gap-y-1">
                <span>
                  Devis de l'artisan : <span className="font-semibold">{request.quote_amount !== null ? formatPrice(request.quote_amount) : 'prix à convenir'}</span>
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

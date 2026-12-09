import { AlertCircle, CheckCircle2, Loader2, Star, X } from 'lucide-react'
import { Component, createContext, useContext, useEffect, useId, useState } from 'react'
import { useTranslation } from 'react-i18next'
import i18n from '../i18n'
import { badges, categoryStyle, formatRating, status } from '../lib/constants'

const cx = (...parts) => parts.filter(Boolean).join(' ')

const BUTTON_VARIANTS = {
  primary: 'bg-emerald-700 text-white hover:bg-emerald-800 shadow-sm',
  secondary: 'bg-white text-slate-700 border border-slate-300 hover:bg-slate-50',
  danger: 'bg-rose-600 text-white hover:bg-rose-700 shadow-sm',
  ghost: 'text-slate-600 hover:bg-slate-100',
  accent: 'bg-amber-400 text-slate-900 hover:bg-amber-300 shadow-sm',
}
const BUTTON_SIZES = { sm: 'px-3 py-1.5 text-sm', md: 'px-4 py-2.5 text-sm', lg: 'px-6 py-3 text-base' }

export function Button({ variant = 'primary', size = 'md', loading, className, children, as: Tag = 'button', ...props }) {
  return (
    <Tag
      className={cx(
        'inline-flex items-center justify-center gap-2 rounded-xl font-semibold transition active:scale-[0.98] disabled:opacity-60',
        BUTTON_VARIANTS[variant], BUTTON_SIZES[size], className,
      )}
      disabled={Tag === 'button' ? loading || props.disabled : undefined}
      {...props}
    >
      {loading && <Loader2 className="size-4 animate-spin" />}
      {children}
    </Tag>
  )
}

const INPUT =
  'w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm placeholder:text-slate-400 focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-600/20'

export function Field({ label, hint, as: Tag = 'input', className, children, ...props }) {
  const { t } = useTranslation()
  const id = useId()
  return (
    <div className={className}>
      {label && (
        <label htmlFor={id} className="mb-1.5 block text-sm font-medium text-slate-700">
          {label}
          {!props.required && Tag !== 'select' && label && <span className="font-normal text-slate-400"> ({t('common.optional')})</span>}
        </label>
      )}
      <Tag id={id} className={INPUT} {...props}>
        {children}
      </Tag>
      {hint && <p className="mt-1 text-xs text-slate-500">{hint}</p>}
    </div>
  )
}

export function Card({ className, children, ...props }) {
  return (
    <div className={cx('animate-fade-in rounded-2xl border border-slate-200 bg-white p-5 shadow-sm', className)} {...props}>
      {children}
    </div>
  )
}

export function Stars({ value = 0, size = 'size-4' }) {
  const { t } = useTranslation()
  return (
    <span className="inline-flex" role="img" aria-label={t('ui.stars_label', { rating: formatRating(value) })}>
      {[1, 2, 3, 4, 5].map((i) => (
        <Star key={i} className={cx(size, i <= Math.round(value) ? 'fill-amber-400 text-amber-400' : 'fill-slate-200 text-slate-200')} />
      ))}
    </span>
  )
}

export function Rating({ value, count, className }) {
  const { t } = useTranslation()
  if (!count) return <span className={cx('text-sm text-slate-500', className)}>{t('ui.no_reviews')}</span>
  return (
    <span className={cx('inline-flex items-center gap-1.5 text-sm', className)}>
      <Star className="size-4 fill-amber-400 text-amber-400" />
      <span className="font-bold text-slate-900">{formatRating(value)}</span>
      <span className="text-slate-500">({t('ui.review_count', { count })})</span>
    </span>
  )
}

export function StarInput({ value, onChange, label }) {
  const { t } = useTranslation()
  return (
    <div className="flex gap-1" role="radiogroup" aria-label={label}>
      {[1, 2, 3, 4, 5].map((i) => (
        <button
          key={i}
          type="button"
          role="radio"
          aria-checked={value === i}
          aria-label={t('ui.star_label', { count: i })}
          onClick={() => onChange(i)}
          className="rounded-lg p-1 transition-transform duration-150 hover:scale-110 active:scale-95"
        >
          <Star className={cx('size-8', i <= value ? 'fill-amber-400 text-amber-400' : 'fill-slate-100 text-slate-300')} />
        </button>
      ))}
    </div>
  )
}

const AVATAR_COLORS = ['bg-emerald-600', 'bg-sky-600', 'bg-violet-600', 'bg-rose-600', 'bg-amber-600', 'bg-teal-600']

export function Avatar({ name = '', src, size = 'size-12', text = 'text-base' }) {
  const initials = name.split(' ').map((part) => part[0]).slice(0, 2).join('').toUpperCase()
  const color = AVATAR_COLORS[[...name].reduce((sum, char) => sum + char.charCodeAt(0), 0) % AVATAR_COLORS.length]
  if (src) return <img src={src} alt="" loading="lazy" className={cx(size, 'shrink-0 rounded-full object-cover')} />
  return (
    <span className={cx(size, text, color, 'inline-flex shrink-0 items-center justify-center rounded-full font-bold text-white')} aria-hidden>
      {initials || '?'}
    </span>
  )
}

export function BadgeChip({ code }) {
  useTranslation()
  const badge = badges()[code]
  if (!badge) return null
  const Icon = badge.icon
  return (
    <span title={badge.hint} className={cx('animate-pop-in inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-semibold', badge.classes)}>
      <Icon className="size-3.5" />
      {badge.label}
    </span>
  )
}

export function Badges({ codes = [], className }) {
  if (!codes.length) return null
  return (
    <div className={cx('flex flex-wrap gap-1.5', className)}>
      {codes.map((code) => <BadgeChip key={code} code={code} />)}
    </div>
  )
}

export function StatusPill({ status: code }) {
  useTranslation()
  const item = status()[code] || status().PENDING
  return <span className={cx('inline-flex rounded-full px-2.5 py-1 text-xs font-semibold', item.classes)}>{item.label}</span>
}

export function CategoryIcon({ icon, size = 'size-12', iconSize = 'size-6' }) {
  const { icon: Icon, classes } = categoryStyle(icon)
  return (
    <span className={cx(size, classes, 'inline-flex shrink-0 items-center justify-center rounded-2xl')}>
      <Icon className={iconSize} />
    </span>
  )
}

export function Spinner({ className = 'py-16' }) {
  const { t } = useTranslation()
  return (
    <div className={cx('flex justify-center', className)} role="status" aria-label={t('common.loading')}>
      <Loader2 className="size-8 animate-spin text-emerald-700" />
    </div>
  )
}

export function ErrorBox({ children, className }) {
  if (!children) return null
  return (
    <div role="alert" className={cx('animate-fade-in flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800', className)}>
      <AlertCircle className="mt-0.5 size-4 shrink-0" />
      <span>{children}</span>
    </div>
  )
}

export function Empty({ icon: Icon, title, children, action }) {
  return (
    <div className="animate-fade-in flex flex-col items-center rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-12 text-center">
      {Icon && <Icon className="mb-3 size-10 text-slate-300" />}
      <p className="font-semibold text-slate-800">{title}</p>
      {children && <p className="mt-1 max-w-sm text-sm text-slate-500">{children}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  )
}

export function Loadable({ loading, error, children, fallback }) {
  if (loading) return fallback || <Spinner />
  if (error) return <ErrorBox>{error}</ErrorBox>
  return children
}

export class ErrorBoundary extends Component {
  state = { error: null }

  static getDerivedStateFromError(error) {
    return { error }
  }

  render() {
    if (!this.state.error) return this.props.children
    return (
      <div className="animate-fade-in flex flex-col items-center rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-12 text-center">
        <AlertCircle className="mb-3 size-10 text-slate-300" />
        <p className="font-semibold text-slate-800">{i18n.t('common.error')}</p>
        <p className="mt-1 max-w-sm text-sm text-slate-500">{i18n.t('common.crash_hint')}</p>
        <div className="mt-4 flex gap-2">
          <Button variant="secondary" onClick={() => this.setState({ error: null })}>{i18n.t('common.retry')}</Button>
          <Button onClick={() => window.location.reload()}>{i18n.t('common.reload_page')}</Button>
        </div>
      </div>
    )
  }
}

export function PageTitle({ title, subtitle, action }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">{title}</h1>
        {subtitle && <p className="mt-1 text-sm text-slate-500">{subtitle}</p>}
      </div>
      {action}
    </div>
  )
}

export function Tabs({ tabs, value, onChange }) {
  return (
    <div className="mb-5 inline-flex max-w-full gap-1 overflow-x-auto rounded-xl bg-slate-200/70 p-1" role="tablist">
      {tabs.map(([key, label]) => (
        <button
          key={key}
          role="tab"
          aria-selected={value === key}
          onClick={() => onChange(key)}
          className={cx(
            'whitespace-nowrap rounded-lg px-4 py-2 text-sm font-semibold transition',
            value === key ? 'bg-white text-emerald-800 shadow-sm' : 'text-slate-600 hover:text-slate-900',
          )}
        >
          {label}
        </button>
      ))}
    </div>
  )
}

export function Modal({ title, onClose, children }) {
  const { t } = useTranslation()
  const closeLabel = t('common.close')
  useEffect(() => {
    const onKey = (event) => event.key === 'Escape' && onClose()
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [onClose])
  return (
    <div className="animate-fade-in fixed inset-0 z-50 flex items-end justify-center bg-slate-900/50 p-0 sm:items-center sm:p-4" onClick={onClose}>
      <div
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className="animate-scale-in max-h-[90vh] w-full overflow-y-auto rounded-t-3xl bg-white p-6 shadow-xl sm:max-w-lg sm:rounded-3xl"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="mb-4 flex items-center justify-between gap-4">
          <h2 className="text-lg font-bold text-slate-900">{title}</h2>
          <button onClick={onClose} aria-label={closeLabel} className="rounded-full p-1.5 text-slate-500 hover:bg-slate-100">
            <X className="size-5" />
          </button>
        </div>
        {children}
      </div>
    </div>
  )
}

export function PhotoGrid({ photos = [], className = 'grid-cols-3 sm:grid-cols-4' }) {
  if (!photos.length) return null
  return (
    <div className={cx('grid gap-2', className)}>
      {photos.map((url) => (
        <a key={url} href={url} target="_blank" rel="noreferrer" className="block overflow-hidden rounded-xl bg-slate-100">
          <img src={url} alt="" loading="lazy" className="aspect-square w-full object-cover transition hover:scale-105" />
        </a>
      ))}
    </div>
  )
}

export function FilePicker({ label, files, onChange, max = 5 }) {
  const { t } = useTranslation()
  const id = useId()
  return (
    <div className="relative">
      <span className="mb-1.5 block text-sm font-medium text-slate-700">
        {label} <span className="font-normal text-slate-400">({t('ui.optional_max', { max })})</span>
      </span>
      <label htmlFor={id} className="flex items-center justify-center rounded-xl border border-dashed border-slate-300 bg-slate-50 px-4 py-4 text-sm text-slate-600 hover:border-emerald-600 hover:text-emerald-700">
        {files.length ? t('ui.photos_selected', { count: files.length }) : t('ui.pick_photos')}
      </label>
      <input
        id={id}
        type="file"
        accept="image/*"
        multiple
        className="sr-only"
        onChange={(event) => onChange([...event.target.files].slice(0, max))}
      />
    </div>
  )
}

const ToastContext = createContext(null)
const ConfirmContext = createContext(null)

export function AppProviders({ children }) {
  const { t } = useTranslation()
  const [toasts, setToasts] = useState([])
  const [confirm, setConfirm] = useState(null)

  const toast = (message, kind = 'success') => {
    const id = Date.now() + Math.random()
    setToasts((list) => [...list, { id, message, kind }])
    setTimeout(() => setToasts((list) => list.filter((t) => t.id !== id)), 4000)
  }
  const ask = (message) => new Promise((resolve) => setConfirm({ message, resolve }))
  const answer = (value) => {
    confirm?.resolve(value)
    setConfirm(null)
  }

  return (
    <ToastContext.Provider value={toast}>
      <ConfirmContext.Provider value={ask}>
        {children}
        <div className="pointer-events-none fixed bottom-20 left-1/2 z-50 w-full max-w-sm -translate-x-1/2 space-y-2 px-4 md:bottom-6 md:left-auto md:right-6 md:translate-x-0 md:px-0" role="status" aria-live="polite">
          {toasts.map((t) => (
            <div
              key={t.id}
              className={`animate-toast-in pointer-events-auto flex items-center gap-2.5 rounded-2xl px-4 py-3 text-sm font-semibold shadow-xl ${
                t.kind === 'error' ? 'bg-rose-600 text-white' : 'bg-slate-900 text-white'
              }`}
            >
              {t.kind === 'error' ? <AlertCircle className="size-5 shrink-0" /> : <CheckCircle2 className="size-5 shrink-0 text-emerald-400" />}
              <span className="min-w-0 flex-1">{t.message}</span>
            </div>
          ))}
        </div>
        {confirm && (
          <div className="animate-fade-in fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4" role="alertdialog" aria-modal="true" aria-label={confirm.message}>
            <div className="animate-scale-in w-full max-w-sm rounded-2xl border border-slate-200 bg-white p-5 shadow-xl">
              <p className="text-sm font-semibold text-slate-900">{confirm.message}</p>
              <div className="mt-4 flex justify-end gap-2">
                <Button variant="secondary" size="sm" onClick={() => answer(false)} autoFocus>{t('common.cancel')}</Button>
                <Button variant="danger" size="sm" onClick={() => answer(true)}>{t('common.confirm')}</Button>
              </div>
            </div>
          </div>
        )}
      </ConfirmContext.Provider>
    </ToastContext.Provider>
  )
}

export const useToast = () => useContext(ToastContext) || (() => {})
export const useConfirm = () => useContext(ConfirmContext) || (() => Promise.resolve(false))

export function Skeleton({ className }) {
  return <div aria-hidden className={cx('animate-pulse rounded-lg bg-slate-200', className)} />
}

export function CardsSkeleton({ count = 4 }) {
  return (
    <div className="grid grid-cols-1 gap-3 md:grid-cols-2" aria-hidden>
      {Array.from({ length: count }, (_, i) => (
        <div key={i} className="flex gap-4 rounded-2xl border border-slate-200 bg-white p-4">
          <Skeleton className="size-16 shrink-0 rounded-full" />
          <div className="flex-1 space-y-2.5 pt-1">
            <Skeleton className="h-4 w-2/3" />
            <Skeleton className="h-3.5 w-1/2" />
            <Skeleton className="h-3.5 w-1/3" />
          </div>
        </div>
      ))}
    </div>
  )
}

export function ListSkeleton({ count = 4 }) {
  return (
    <div className="space-y-3" aria-hidden>
      {Array.from({ length: count }, (_, i) => (
        <div key={i} className="flex items-center gap-3 rounded-2xl border border-slate-200 bg-white p-4">
          <Skeleton className="size-10 shrink-0 rounded-full" />
          <div className="flex-1 space-y-2">
            <Skeleton className="h-4 w-1/3" />
            <Skeleton className="h-3.5 w-2/3" />
          </div>
          <Skeleton className="size-5 rounded" />
        </div>
      ))}
    </div>
  )
}

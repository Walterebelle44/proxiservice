import { Plus, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Button, Card, CategoryIcon, ErrorBox, Field, Loadable, PageTitle, useConfirm, useToast } from '../../components/ui'
import { del, errorMessage, patch, post, useFetch } from '../../lib/api'
import { CATEGORY_STYLES } from '../../lib/constants'
import { countryName, countryOptions } from '../../lib/countries'
import { usePageTitle } from '../../lib/usePageTitle'

const ICON_KEYS = { droplets: 'icon_droplet', zap: 'icon_bolt', scissors: 'icon_scissors', hammer: 'icon_hammer', paintbrush: 'icon_brush', wrench: 'icon_wrench' }
const slugify = (text) => text.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')

function Categories() {
  const { t } = useTranslation()
  const categories = useFetch('/categories/')
  const [form, setForm] = useState({ name: '', icon: 'wrench' })
  const [error, setError] = useState('')
  const ask = useConfirm()
  const toast = useToast()
  const guard = (promise) => {
    setError('')
    return promise.then(() => { categories.reload(); toast(t('common.saved')) }).catch((failure) => setError(errorMessage(failure)))
  }

  const add = (event) => {
    event.preventDefault()
    guard(post('/categories/', { ...form, slug: slugify(form.name) }).then(() => setForm({ name: '', icon: 'wrench' })))
  }

  return (
    <Card>
      <h2 className="text-lg font-bold text-slate-900">{t('admin.trades')}</h2>
      <p className="mb-4 text-sm text-slate-500">{t('admin.trades_hint')}</p>
      <Loadable loading={categories.loading && !categories.data} error={categories.error}>
        <ul className="mb-4 divide-y divide-slate-100">
          {categories.data?.map((category) => (
            <li key={category.id} className="flex items-center gap-3 py-2.5">
              <CategoryIcon icon={category.icon} size="size-10" iconSize="size-5" />
              <div className="min-w-0 flex-1">
                <p className="font-semibold text-slate-900">{category.name}</p>
                <p className="text-xs text-slate-500">{t('admin.trade_artisans', { count: category.artisan_count })}</p>
              </div>
              <label className="inline-flex items-center gap-2 text-sm text-slate-600">
                <input type="checkbox" className="size-4 accent-emerald-700" checked={category.active} onChange={() => guard(patch(`/categories/${category.id}/`, { active: !category.active }))} />
                {t('admin.active')}
              </label>
              <button aria-label={t('admin.trade_delete', { name: category.name })} onClick={async () => (await ask(t('admin.trade_delete_confirm', { name: category.name }))) && guard(del(`/categories/${category.id}/`))} className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600">
                <Trash2 className="size-4" />
              </button>
            </li>
          ))}
        </ul>
      </Loadable>
      <form onSubmit={add} className="grid grid-cols-1 gap-2 sm:grid-cols-[1fr_9rem_auto] sm:items-end">
        <Field required label={t('admin.trade_new')} placeholder={t('admin.trade_new_ph')} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
        <Field as="select" label={t('admin.icon')} value={form.icon} onChange={(e) => setForm({ ...form, icon: e.target.value })}>
          {Object.keys(CATEGORY_STYLES).map((icon) => <option key={icon} value={icon}>{t(`admin.${ICON_KEYS[icon]}`)}</option>)}
        </Field>
        <Button type="submit" variant="secondary"><Plus className="size-4" /> {t('common.add')}</Button>
      </form>
      <ErrorBox className="mt-3">{error}</ErrorBox>
    </Card>
  )
}

function Zones() {
  const { t } = useTranslation()
  const zones = useFetch('/zones/')
  const [form, setForm] = useState({ country: '', city: '', district: '' })
  const [error, setError] = useState('')
  const ask = useConfirm()
  const toast = useToast()
  const set = (key) => (event) => setForm({ ...form, [key]: event.target.value })
  const guard = (promise) => {
    setError('')
    return promise.then(() => { zones.reload(); toast(t('common.saved')) }).catch((failure) => setError(errorMessage(failure)))
  }
  const byCity = Object.groupBy(zones.data || [], (zone) => (zone.country ? `${zone.city} (${countryName(zone.country)})` : zone.city))

  const add = (event) => {
    event.preventDefault()
    guard(post('/zones/', form).then(() => setForm({ ...form, district: '' })))
  }

  return (
    <Card>
      <h2 className="text-lg font-bold text-slate-900">{t('admin.zones')}</h2>
      <p className="mb-4 text-sm text-slate-500">{t('admin.zones_hint')}</p>
      <Loadable loading={zones.loading && !zones.data} error={zones.error}>
        <div className="mb-4 space-y-3">
          {Object.entries(byCity).map(([city, list]) => (
            <div key={city}>
              <p className="mb-1.5 text-sm font-semibold text-slate-900">{city}</p>
              <div className="flex flex-wrap gap-2">
                {list.map((zone) => (
                  <span key={zone.id} className="inline-flex items-center gap-1 rounded-full bg-slate-100 py-1 pl-3 pr-1 text-sm text-slate-700">
                    {zone.district}
                    <button aria-label={t('admin.zone_delete', { name: zone.district })} onClick={async () => (await ask(t('admin.zone_delete_confirm', { name: zone.district }))) && guard(del(`/zones/${zone.id}/`))} className="rounded-full p-1 text-slate-400 hover:bg-rose-100 hover:text-rose-600">
                      <Trash2 className="size-3.5" />
                    </button>
                  </span>
                ))}
              </div>
            </div>
          ))}
        </div>
      </Loadable>
      <form onSubmit={add} className="grid grid-cols-1 gap-2 sm:grid-cols-[1fr_1fr_1fr_auto] sm:items-end">
        <Field as="select" required label={t('zone.country')} value={form.country} onChange={set('country')}>
          <option value="">{t('common.choose')}</option>
          {countryOptions().map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
        </Field>
        <Field required label={t('zone.city')} value={form.city} onChange={set('city')} />
        <Field required label={t('zone.district')} value={form.district} onChange={set('district')} />
        <Button type="submit" variant="secondary"><Plus className="size-4" /> {t('common.add')}</Button>
      </form>
      <ErrorBox className="mt-3">{error}</ErrorBox>
    </Card>
  )
}

export default function AdminCatalog() {
  const { t } = useTranslation()
  usePageTitle(t('admin.catalog_title'))
  return (
    <div>
      <PageTitle title={t('admin.catalog_title')} subtitle={t('admin.catalog_subtitle')} />
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2 lg:items-start">
        <Categories />
        <Zones />
      </div>
    </div>
  )
}

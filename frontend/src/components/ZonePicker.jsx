import { useEffect, useMemo, useRef, useState } from 'react'
import { useFetch } from '../lib/api'
import { COUNTRIES } from '../lib/countries'
import { Field } from './ui'

const OTHER = '__other__'
const norm = (value) => (value || '').trim().toLowerCase()

// Sélecteur pays → ville → quartier. Émet soit { zone: id } quand le choix correspond
// à une zone existante, soit { zone_country, zone_city, zone_district } pour une
// nouvelle zone (créée côté serveur) — fonctionne dans n'importe quel pays.
export default function ZonePicker({ initial, onChange }) {
  const zones = useFetch('/zones/')
  const known = useMemo(() => zones.data || [], [zones.data])
  const [sel, setSel] = useState({ country: initial?.country || 'Cameroun', citySel: '', cityText: '', distSel: '', distText: '' })
  const didInit = useRef(false)

  useEffect(() => {
    if (didInit.current || !zones.data) return
    didInit.current = true
    if (!initial) return
    const inCountry = known.filter((z) => norm(z.country) === norm(initial.country))
    const cityHit = inCountry.find((z) => norm(z.city) === norm(initial.city))
    const distHit = inCountry.find((z) => norm(z.city) === norm(initial.city) && norm(z.district) === norm(initial.district))
    setSel({
      country: initial.country || 'Cameroun',
      citySel: cityHit ? cityHit.city : initial.city ? OTHER : '',
      cityText: cityHit ? '' : initial.city || '',
      distSel: distHit ? distHit.district : initial.district ? OTHER : '',
      distText: distHit ? '' : initial.district || '',
    })
  }, [zones.data, initial, known])

  const countryOptions = useMemo(() => {
    const list = new Set(COUNTRIES)
    for (const zone of known) if (zone.country) list.add(zone.country)
    return [...list].sort((a, b) => a.localeCompare(b, 'fr'))
  }, [known])

  function citiesOf(state) {
    return [...new Set(known.filter((z) => norm(z.country) === norm(state.country)).map((z) => z.city))].sort((a, b) => a.localeCompare(b, 'fr'))
  }
  const cities = citiesOf(sel)
  const customCity = sel.citySel === OTHER || !cities.length
  const cityValue = customCity ? sel.cityText.trim() : sel.citySel
  const districts = cityValue
    ? [...new Set(known.filter((z) => norm(z.country) === norm(sel.country) && norm(z.city) === norm(cityValue)).map((z) => z.district))].sort((a, b) => a.localeCompare(b, 'fr'))
    : []

  const emit = (next) => {
    const city = next.citySel === OTHER ? next.cityText : next.citySel
    const district = next.distSel === OTHER ? next.distText : next.distSel
    const match = known.find(
      (z) => norm(z.country) === norm(next.country) && norm(z.city) === norm(city) && norm(z.district) === norm(district),
    )
    onChange({
      ...(match ? { zone: match.id } : {}),
      zone_country: next.country,
      zone_city: city.trim(),
      zone_district: district.trim(),
    })
  }
  const update = (patch) => setSel((prev) => { const next = { ...prev, ...patch }; emit(next); return next })

  const districtField = districts.length ? (
    <>
      <Field as="select" label="Quartier / zone" required value={sel.distSel} onChange={(e) => update({ distSel: e.target.value })}>
        <option value="">Choisir</option>
        {districts.map((name) => <option key={name} value={name}>{name}</option>)}
        <option value={OTHER}>Autre quartier…</option>
      </Field>
      {sel.distSel === OTHER && (
        <Field label="Nom du quartier" required placeholder="Ex. : Centre-ville" value={sel.distText} onChange={(e) => update({ distText: e.target.value })} />
      )}
    </>
  ) : (
    <Field label="Quartier / zone" required placeholder="Ex. : Centre-ville" value={sel.distText} onChange={(e) => update({ distSel: OTHER, distText: e.target.value })} />
  )

  return (
    <fieldset>
      <legend className="mb-1.5 text-sm font-medium text-slate-700">Zone d'intervention</legend>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Field as="select" label="Pays" required value={sel.country} onChange={(e) => update({ country: e.target.value, citySel: '', cityText: '', distSel: '', distText: '' })}>
          {countryOptions.map((name) => <option key={name} value={name}>{name}</option>)}
        </Field>
        {cities.length ? (
          <Field as="select" label="Ville" required value={sel.citySel} onChange={(e) => update({ citySel: e.target.value, cityText: '', distSel: '', distText: '' })}>
            <option value="">Choisir</option>
            {cities.map((name) => <option key={name} value={name}>{name}</option>)}
            <option value={OTHER}>Autre ville…</option>
          </Field>
        ) : (
          <Field label="Ville" required placeholder="Ex. : Paris" value={sel.cityText} onChange={(e) => update({ citySel: OTHER, cityText: e.target.value, distSel: OTHER, distText: '' })} />
        )}
        {cities.length > 0 && sel.citySel === OTHER && (
          <Field label="Nom de la ville" required placeholder="Ex. : Paris" value={sel.cityText} onChange={(e) => update({ cityText: e.target.value, distSel: OTHER, distText: '' })} />
        )}
        {cityValue ? districtField : null}
      </div>
    </fieldset>
  )
}

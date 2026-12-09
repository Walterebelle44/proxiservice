import L from 'leaflet'
import 'leaflet/dist/leaflet.css'
import { useEffect, useRef } from 'react'
import { useTranslation } from 'react-i18next'

export default function MiniMap({ latitude, longitude, label }) {
  const { t } = useTranslation()
  const ref = useRef(null)

  useEffect(() => {
    const position = [latitude, longitude]
    const map = L.map(ref.current, { scrollWheelZoom: false }).setView(position, 14)
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '© OpenStreetMap',
      maxZoom: 19,
    }).addTo(map)
    L.circleMarker(position, {
      radius: 9,
      color: '#047857',
      weight: 3,
      fillColor: '#10b981',
      fillOpacity: 0.9,
    })
      .addTo(map)
      .bindPopup(label)
    return () => map.remove()
  }, [latitude, longitude, label])

  return <div ref={ref} className="h-56 w-full overflow-hidden rounded-xl bg-slate-100" aria-label={t('map.label', { label })} />
}

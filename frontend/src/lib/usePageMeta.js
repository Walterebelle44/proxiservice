import { useEffect } from 'react'

const ensure = (attr, key) => {
  let el = document.head.querySelector(`meta[${attr}="${key}"]`)
  if (!el) {
    el = document.createElement('meta')
    el.setAttribute(attr, key)
    document.head.appendChild(el)
  }
  return el
}

// Met à jour le titre, la description et les balises Open Graph de la page,
// et injecte éventuellement des données structurées JSON-LD (SEO / partage).
export function usePageMeta({ title, description, jsonLd } = {}) {
  useEffect(() => {
    const previousTitle = document.title
    if (title) document.title = `${title} · ProxiService`
    const touched = []
    const set = (attr, key, content) => {
      const el = ensure(attr, key)
      touched.push([el, el.getAttribute('content')])
      el.setAttribute('content', content)
    }
    if (description) {
      set('name', 'description', description)
      set('property', 'og:description', description)
    }
    if (title) set('property', 'og:title', `${title} · ProxiService`)
    let script = null
    if (jsonLd) {
      script = document.createElement('script')
      script.type = 'application/ld+json'
      script.textContent = JSON.stringify(jsonLd)
      document.head.appendChild(script)
    }
    return () => {
      document.title = previousTitle
      for (const [el, previous] of touched) {
        if (previous === null) el.remove()
        else el.setAttribute('content', previous)
      }
      script?.remove()
    }
  }, [title, description, jsonLd])
}

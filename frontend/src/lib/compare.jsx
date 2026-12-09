import { createContext, useContext, useEffect, useState } from 'react'

const CompareContext = createContext(null)
const KEY = 'proxiservice.compare'
const MAX = 3

export function CompareProvider({ children }) {
  const [items, setItems] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem(KEY)) || []
    } catch {
      return []
    }
  })
  useEffect(() => {
    localStorage.setItem(KEY, JSON.stringify(items))
  }, [items])

  const has = (id) => items.some((a) => a.id === id)
  const toggle = (artisan) =>
    setItems((list) =>
      list.some((a) => a.id === artisan.id) ? list.filter((a) => a.id !== artisan.id) : [...list, artisan].slice(-MAX)
    )
  const remove = (id) => setItems((list) => list.filter((a) => a.id !== id))

  return (
    <CompareContext.Provider value={{ items, has, toggle, remove, clear: () => setItems([]), MAX }}>
      {children}
    </CompareContext.Provider>
  )
}

export const useCompare = () =>
  useContext(CompareContext) || { items: [], has: () => false, toggle: () => {}, remove: () => {}, clear: () => {}, MAX }

import { useEffect } from 'react'
import { APP_NAME } from './constants'

export function usePageTitle(title) {
  useEffect(() => {
    document.title = title ? `${title} · ${APP_NAME}` : `${APP_NAME} — Des artisans fiables, notés par leurs clients`
  }, [title])
}

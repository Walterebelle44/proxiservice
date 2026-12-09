import { Star } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import ReviewItem from '../components/ReviewItem'
import { Card, Empty, Loadable, PageTitle, Stars } from '../components/ui'
import { useFetch } from '../lib/api'
import { useAuth } from '../lib/auth'
import { criteria, formatRating } from '../lib/constants'
import { usePageTitle } from '../lib/usePageTitle'

export default function ArtisanReviews() {
  const { t } = useTranslation()
  usePageTitle(t('myreviews.title'))
  const { user } = useAuth()
  const profile = useFetch('/artisans/me/')
  const reviews = useFetch(`/artisans/${user.profile_id}/reviews/?page_size=50`)

  const replace = (updated) =>
    reviews.setData((data) => ({ ...data, results: data.results.map((item) => (item.id === updated.id ? updated : item)) }))

  return (
    <div className="mx-auto max-w-2xl">
      <PageTitle title={t('myreviews.title')} subtitle={t('myreviews.subtitle')} />
      <Loadable loading={profile.loading || reviews.loading} error={profile.error || reviews.error}>
        {reviews.data?.results.length ? (
          <>
            <Card className="mb-5 flex flex-wrap items-center gap-6">
              <div className="text-center">
                <p className="text-4xl font-extrabold text-slate-900">{formatRating(profile.data?.rating_avg)}</p>
                <Stars value={profile.data?.rating_avg} />
                <p className="text-sm text-slate-500">{t('myreviews.count', { count: profile.data?.review_count || 0 })}</p>
              </div>
              <dl className="grid min-w-0 flex-1 basis-full grid-cols-1 gap-x-6 gap-y-2 text-sm sm:basis-0 sm:grid-cols-2">
                {criteria().map(({ key, label }) => (
                  <div key={key} className="flex min-w-0 justify-between gap-2">
                    <dt className="truncate text-slate-600">{label}</dt>
                    <dd className="font-bold text-slate-900">{formatRating(profile.data?.[`rating_${key}`])}</dd>
                  </div>
                ))}
              </dl>
            </Card>
            <Card className="py-1">
              {reviews.data.results.map((review) => <ReviewItem key={review.id} review={review} onReplied={replace} />)}
            </Card>
          </>
        ) : (
          <Empty icon={Star} title={t('myreviews.empty')}>{t('myreviews.empty_sub')}</Empty>
        )}
      </Loadable>
    </div>
  )
}

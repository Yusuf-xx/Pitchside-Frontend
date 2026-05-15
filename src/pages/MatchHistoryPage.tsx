import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { MatchHistoryPanel } from '@/features/profile/MatchHistoryPanel'
import { PageBody, PageHeader } from '@/components/layout/PageHeader'
import { apiGet } from '@/shared/api/http'
import { useCurrentUser } from '@/shared/auth/CurrentUserContext'
import { getAccessToken } from '@/shared/auth/token-storage'
import type { UserProfile } from '@/shared/types/pitchside'

export function MatchHistoryPage() {
  const { userId: routeUserId } = useParams<{ userId: string }>()
  const isPublicOther = Boolean(routeUserId)
  const authed = Boolean(getAccessToken())
  const { user: me, loading: profileLoading } = useCurrentUser()

  const [subjectUserId, setSubjectUserId] = useState<string | null>(routeUserId ?? null)
  const [subjectName, setSubjectName] = useState<string>(isPublicOther ? `Player ${routeUserId!.slice(0, 8)}…` : '')
  const [profileErr, setProfileErr] = useState<string | null>(null)

  useEffect(() => {
    if (routeUserId) {
      setSubjectUserId(routeUserId)
      setSubjectName(`Player ${routeUserId.slice(0, 8)}…`)
      setProfileErr(null)
      let cancelled = false
      apiGet<UserProfile>(`/api/v1/users/${encodeURIComponent(routeUserId)}`)
        .then((p) => {
          if (!cancelled) setSubjectName(p.displayName)
        })
        .catch(() => {
          /* keep placeholder title */
        })
      return () => {
        cancelled = true
      }
    }
    if (!authed) {
      setSubjectUserId(null)
      setProfileErr('Sign in to see your match history.')
      return
    }
    if (profileLoading && !me) {
      return
    }
    if (me) {
      setSubjectUserId(me.userId)
      setSubjectName(me.displayName)
      setProfileErr(null)
    } else {
      setSubjectUserId(null)
      setProfileErr('Could not load profile')
    }
  }, [routeUserId, authed, me, profileLoading])

  return (
    <>
      <PageHeader title="Match history" backTo="/" />
      <PageBody>
        {profileErr ? (
          <p className="mb-4 text-sm text-sport-red">
            {profileErr}{' '}
            {!authed ? (
              <Link to="/login" className="font-semibold text-royal underline">
                Log in
              </Link>
            ) : null}
          </p>
        ) : null}

        {subjectUserId && !profileErr ? (
          <MatchHistoryPanel
            subjectUserId={subjectUserId}
            subjectName={subjectName}
            showRecapLink={!isPublicOther}
          />
        ) : null}
      </PageBody>
    </>
  )
}

import { type FormEvent, useEffect, useState } from 'react'
import { PageBody, PageHeader } from '@/components/layout/PageHeader'
import { PitchButton } from '@/components/ui/PitchButton'
import { PitchInput, PitchLabel, PitchSelect } from '@/components/ui/PitchInput'
import { SurfaceCard } from '@/components/ui/SurfaceCard'
import { apiPatch } from '@/shared/api/http'
import { useCurrentUser } from '@/shared/auth/CurrentUserContext'
import { toFriendlyApiMessage } from '@/shared/lib/api-errors'
import type { UserProfile } from '@/shared/types/pitchside'

const GENDERS = ['MAN', 'WOMAN', 'NON_BINARY', 'UNSPECIFIED'] as const

export function ProfilePrivacyPage() {
  const { user, loading, refresh } = useCurrentUser()
  const [saving, setSaving] = useState(false)
  const [err, setErr] = useState<string | null>(null)
  const [ok, setOk] = useState<string | null>(null)
  const [gender, setGender] = useState<(typeof GENDERS)[number] | ''>('')
  const [showWomenOnlyGames, setShowWomenOnlyGames] = useState(false)
  const [phone, setPhone] = useState('')
  const [phoneOnFile, setPhoneOnFile] = useState(false)
  const [contactBusy, setContactBusy] = useState(false)
  const [contactErr, setContactErr] = useState<string | null>(null)
  const [contactOk, setContactOk] = useState<string | null>(null)

  useEffect(() => {
    if (!user) return
    const g = user.gender
    if (g && (GENDERS as readonly string[]).includes(g)) {
      setGender(g as (typeof GENDERS)[number])
    } else {
      setGender('UNSPECIFIED')
    }
    setShowWomenOnlyGames(Boolean(user.showWomenOnlyGames))
    setPhoneOnFile(Boolean(user.phoneOnFile))
  }, [user])

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault()
    if (!gender) return
    setSaving(true)
    setErr(null)
    setOk(null)
    try {
      await apiPatch<UserProfile, { gender: (typeof GENDERS)[number]; showWomenOnlyGames: boolean }>(
        '/api/v1/users/me/profile-privacy',
        { gender: gender as (typeof GENDERS)[number], showWomenOnlyGames },
      )
      await refresh()
      setOk('Saved. Gender is used for women-only and mixed pickup rules; it is not shown on your public profile.')
    } catch (e: unknown) {
      setErr(toFriendlyApiMessage(e, 'Save failed'))
    } finally {
      setSaving(false)
    }
  }

  const onSavePhone = async (e: FormEvent) => {
    e.preventDefault()
    setContactBusy(true)
    setContactErr(null)
    setContactOk(null)
    try {
      const u = await apiPatch<UserProfile, { phoneE164: string }>('/api/v1/users/me/contact', {
        phoneE164: phone.trim(),
      })
      await refresh()
      setPhoneOnFile(Boolean(u.phoneOnFile))
      setContactOk(u.phoneOnFile ? 'Phone saved for friend lookup.' : 'Phone cleared from your profile.')
    } catch (e: unknown) {
      setContactErr(toFriendlyApiMessage(e, 'Could not save phone'))
    } finally {
      setContactBusy(false)
    }
  }

  const onClearPhone = async () => {
    setContactBusy(true)
    setContactErr(null)
    setContactOk(null)
    try {
      const u = await apiPatch<UserProfile, { phoneE164: string }>('/api/v1/users/me/contact', { phoneE164: '' })
      await refresh()
      setPhone('')
      setPhoneOnFile(Boolean(u.phoneOnFile))
      setContactOk('Phone removed.')
    } catch (e: unknown) {
      setContactErr(toFriendlyApiMessage(e, 'Could not clear phone'))
    } finally {
      setContactBusy(false)
    }
  }

  return (
    <>
      <PageHeader title="Privacy & gender" backTo="/card" />
      <PageBody>
        <p className="mb-4 text-sm text-charcoal/65">
          Gender helps hosts enforce women-only and mixed formats. It stays off your public profile. You can choose
          whether discovery surfaces women-only games more prominently for you.
        </p>

        {loading && !user ? <p className="text-sm text-charcoal/55">Loading…</p> : null}
        {err ? <p className="mb-4 text-sm text-sport-red">{err}</p> : null}
        {ok ? (
          <SurfaceCard className="mb-4 border-confirm/30 bg-confirm/5">
            <p className="text-sm text-charcoal/80">{ok}</p>
          </SurfaceCard>
        ) : null}

        {user ? (
          <SurfaceCard className="mb-6">
            <form onSubmit={(e) => void onSubmit(e)} className="space-y-5">
              <div>
                <PitchLabel>Gender (for game rules)</PitchLabel>
                <PitchSelect
                  value={gender}
                  onChange={(e) => setGender(e.target.value as (typeof GENDERS)[number] | '')}
                  className="mt-2"
                >
                  {GENDERS.map((g) => (
                    <option key={g} value={g}>
                      {g === 'MAN'
                        ? 'Man'
                        : g === 'WOMAN'
                          ? 'Woman'
                          : g === 'NON_BINARY'
                            ? 'Non-binary'
                            : 'Prefer not to say'}
                    </option>
                  ))}
                </PitchSelect>
              </div>

              <label className="flex cursor-pointer items-start gap-3 text-sm text-charcoal/80">
                <input
                  type="checkbox"
                  checked={showWomenOnlyGames}
                  onChange={(e) => setShowWomenOnlyGames(e.target.checked)}
                  className="mt-1 accent-royal"
                />
                <span>
                  <span className="font-semibold text-ink">Prefer women-only listings</span>
                  <span className="mt-1 block text-xs text-charcoal/55">
                    When browsing games, we can bias chips and defaults toward women-only events where available. You
                    can turn this off anytime.
                  </span>
                </span>
              </label>

              <PitchButton type="submit" variant="royal" fullWidth disabled={saving || !gender}>
                {saving ? 'Saving…' : 'Save privacy settings'}
              </PitchButton>
            </form>
          </SurfaceCard>
        ) : null}

        {user ? (
          <SurfaceCard>
            <form onSubmit={(e) => void onSavePhone(e)} className="space-y-4">
              <h2 className="font-display text-lg tracking-wide text-ink">FRIEND LOOKUP PHONE</h2>
              <p className="text-xs text-charcoal/55">
                Optional E.164 number (e.g. +919876543210). Captains can add you to squads by this number. It is not
                shown on your public profile.
              </p>
              {phoneOnFile ? (
                <p className="rounded-2xl border border-confirm/25 bg-confirm/10 px-3 py-2 text-xs text-charcoal/75">
                  A phone is on file for lookups.
                </p>
              ) : (
                <p className="text-xs text-charcoal/45">No phone saved yet.</p>
              )}
              <div>
                <PitchLabel>E.164 phone</PitchLabel>
                <PitchInput
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+919876543210"
                  className="mt-2"
                />
              </div>
              {contactErr ? <p className="text-xs text-sport-red">{contactErr}</p> : null}
              {contactOk ? <p className="text-xs text-confirm">{contactOk}</p> : null}
              <div className="flex gap-2">
                <PitchButton
                  type="submit"
                  variant="royal"
                  className="flex-1"
                  disabled={contactBusy || phone.trim().length < 8}
                >
                  {contactBusy ? 'Saving…' : 'Save phone'}
                </PitchButton>
                <PitchButton
                  type="button"
                  variant="outline"
                  className="flex-1"
                  disabled={contactBusy || !phoneOnFile}
                  onClick={() => void onClearPhone()}
                >
                  Clear
                </PitchButton>
              </div>
            </form>
          </SurfaceCard>
        ) : null}
      </PageBody>
    </>
  )
}

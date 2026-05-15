/** Keep in sync with `backend/src/common/constants/partner-interest.constants.ts` */
export const PARTNER_INTEREST_SOURCES = [
  'WEB_FORM',
  'BOOK_PAGE',
  'TURF_DETAIL',
  'REFERRAL',
  'OTHER',
] as const

export type PartnerInterestSource = (typeof PARTNER_INTEREST_SOURCES)[number]

export function isPartnerInterestSource(v: string | null): v is PartnerInterestSource {
  return v != null && (PARTNER_INTEREST_SOURCES as readonly string[]).includes(v)
}

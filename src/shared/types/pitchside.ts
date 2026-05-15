export type GameMode = 'FOOTBALL' | 'FUTSAL' | 'CRICKET'

export const GAME_MODES: GameMode[] = ['FOOTBALL', 'FUTSAL', 'CRICKET']

export type AuthTokens = {
  accessToken: string
  refreshToken: string
  expiresIn: number
}

export type UserProfile = {
  userId: string
  email?: string
  displayName: string
  city: string
  activeModes: GameMode[]
  primaryMode: GameMode
  onboardingStep: number
  onboardingCompleted: boolean
  photoUrl?: string
  dateOfBirth?: string
  ageGroup: string
  gender?: string
  showWomenOnlyGames?: boolean
  phoneOnFile?: boolean
  reliabilityPct?: number
  profileAttendanceWarning?: boolean
  verifiedHost?: boolean
  topPositiveTags?: { tagKey: string; count: number }[]
  topRivals?: {
    opponentUserId: string
    opponentDisplayName: string
    myWins: number
    myLosses: number
    draws: number
    lastPlayedAt?: string
  }[]
  privateNegativeTags?: { tagKey: string; count: number }[]
  joinRestrictedUntil?: string
}

export type GameLifecycleState = 'OPEN' | 'CONFIRMED' | 'CANCELLED' | 'COMPLETED'
export type GenderFormat = 'OPEN' | 'WOMEN_ONLY' | 'MIXED'
export type FootballVenueSubFormat = 'CAGE' | 'ROOFTOP' | 'BEACH' | 'STREET_GULLY' | 'BOX'

export const FOOTBALL_VENUE_SUB_FORMATS: FootballVenueSubFormat[] = [
  'CAGE',
  'ROOFTOP',
  'BEACH',
  'STREET_GULLY',
  'BOX',
]

export type GameParticipantSummary = {
  userId: string
  displayName: string
  attendanceStatus: string
  teamSide?: string | null
  position?: string
  ovr?: number
  photoUrl?: string
}

export type GameSummary = {
  id: string
  hostUserId?: string | null
  gameMode: GameMode
  title: string
  venueName: string
  city: string
  startsAt: string
  spotsLeft: number
  spotsFilled: number
  spotsTotal: number
  skillLevel: string
  priceInrPerPlayer: number
  urgentNeedPlayers?: boolean
  lifecycleState?: GameLifecycleState
  minPlayersToConfirm?: number
  confirmDeadlineAt?: string
  genderFormat?: GenderFormat
  mixedMinWomenOnField?: number
  footballVenueSubFormat?: FootballVenueSubFormat
  formatLabel?: string
  hostVerified?: boolean
  balancedTeams?: { A: string[]; B: string[] }
  attendanceQrToken?: string
  winnerSide?: string
  completedAt?: string
  beachRulesNote?: string
  mixedFormatRulesSummary?: string
  participants?: GameParticipantSummary[]
  myAttendanceStatus?: string
  isHost?: boolean
  isParticipant?: boolean
}

export type SquadMemberSummary = {
  userId: string
  displayName: string
  invitedPhone?: string
}

export type SquadGameTeaser = {
  id: string
  title: string
  city: string
  venueName: string
  startsAt: string
  lifecycleState: string
}

export type SquadStats = {
  gamesTogether: number
  winRatePctApprox?: number
  mostActiveMemberUserId?: string
  mostActiveMemberDisplayName?: string
  mostActiveMemberPhotoUrl?: string
  mostActiveMemberGames: number
}

export type SquadSummary = {
  id: string
  name: string
  city: string
  captainUserId: string
  memberCount: number
  members: SquadMemberSummary[]
  upcomingGames?: SquadGameTeaser[]
  pastGamesTogether?: SquadGameTeaser[]
  stats?: SquadStats
}

export type TournamentTeaser = {
  id: string
  name: string
  gameMode: GameMode
  city: string
  startsAt: string
  entryFeeInr: number
  prizeInr: number
  teamsRegistered: number
  teamsCap: number
  format: string
}

export type TournamentSummary = {
  id: string
  name: string
  gameMode: GameMode
  format: string
  city: string
  startsAt: string
  entryFeeInr: number
  prizeInr: number
  teamsRegistered: number
  teamsCap: number
  bannerImageUrl?: string
  genderFormat?: string
}

export type MyTournamentRegistration = {
  id: string
  tournamentId: string
  teamName?: string
  createdAt: string
  tournament: TournamentSummary
}

export type TeamRosterMember = {
  userId: string
  displayName: string
  role: string
  ovr?: number
}

export type TeamSummary = {
  id: string
  name: string
  city: string
  gameMode: GameMode
  kitColorHex?: string
  memberCount: number
  captainUserId: string
  wins: number
  losses: number
  draws: number
  teamOvr: number
}

export type TeamDetail = TeamSummary & {
  members: TeamRosterMember[]
  isCaptain: boolean
}

export type FeedItem = {
  id: string
  type: string
  title: string
  body: string
  gameMode?: GameMode
  createdAt: string
}

export type TurfSummary = {
  id: string
  name: string
  modes: GameMode[]
  footballVenueSubFormats?: string[]
  area: string
  city: string
  rating: number
  reviewCount: number
  priceInrPerHour: number
  partner: boolean
  availabilityNote: string
}

export type TurfBooking = {
  id: string
  turfId: string
  turfName: string
  gameMode: GameMode
  date: string
  slots: string[]
  totalInr: number
  splitPayment: boolean
  status: string
  createdAt?: string
}

export type LeaderboardRow = {
  rank: number
  userId: string
  displayName: string
  city: string
  ovr: number
}

export type TrainingStatus = {
  weeklyMinutes: number
  weeklyGoalMinutes: number
  streakDays: number
  clockedIn: boolean
}

export type GameRecordPhase = 'UPCOMING' | 'RATING_OPEN'

export type GameRecordParticipant = {
  userId: string
  displayName: string
}

export type GameRecordMyRating = {
  subjectUserId: string
  skill: number
  effort: number
  attitude: number
  communication: number
  noShow: boolean
}

export type GameRecordPeerSummary = {
  userId: string
  displayName: string
  avgSkill: number | null
  avgEffort: number | null
  avgAttitude: number | null
  avgCommunication: number | null
  ratingCount: number
  ratedByMe: boolean
}

export type GameRecordReceivedSummary = {
  avgSkill: number | null
  avgEffort: number | null
  avgAttitude: number | null
  avgCommunication: number | null
  ratingCount: number
}

export type GameRecordResponse = {
  gameId: string
  gameMode: GameMode
  title: string
  venueName: string
  city: string
  startsAt: string
  phase: GameRecordPhase
  participants: GameRecordParticipant[]
  myRatings: GameRecordMyRating[]
  peerSummaries: GameRecordPeerSummary[]
  receivedSummary: GameRecordReceivedSummary | null
}

export type NotificationItem = {
  id: string
  type: string
  title: string
  body: string
  createdAt: string
  read: boolean
  readAt?: string
  actionPath?: string
}

export type WaitlistProgram = 'SCOUT_MODE'

export type WaitlistSignupResponse = {
  id: string
  createdAt: string
}

export type PartnerTurfInterestResponse = {
  id: string
  createdAt: string
}

export type HomeDashboard = {
  greetingName: string
  city: string
  gameMode: GameMode
  playerOvr?: number
  nearbyGames: GameSummary[]
  needPlayersAlerts: GameSummary[]
  nextMatch?: GameSummary | null
  tournamentTeasers: TournamentTeaser[]
  feed: FeedItem[]
  nearbyTurfs: TurfSummary[]
}

export type OnboardingStatus = {
  onboardingStep: number
  onboardingCompleted: boolean
  activeModes?: GameMode[]
  primaryMode?: GameMode
  displayName?: string
  city?: string
  savedGameIdentities?: {
    mode: GameMode
    position: string
    preferredFoot?: string
    skillLevel: string
  }[]
  savedFormats?: string[]
}

export type PlayerCard = {
  userId: string
  displayName: string
  mode: GameMode
  ovr: number
  position: string
  skillLevel: string
  preferredFoot?: string
  city: string
  stats: { key: string; value: number }[]
  reputationTier: string
  rarity: string
  badges: string[]
  reliabilityPct?: number
}

/** Calendar-year or half-year stats from `GET /games/recap/me` */
export type YearRecapPayload = {
  schemaVersion?: number
  year: number
  half?: 1 | 2
  periodLabel?: string
  gamesPlayed: number
  goalsTotal?: number
  assistsTotal?: number
  wicketsTotal?: number
  favouriteMode: string | null
  favouriteVenue: string | null
  winRatePct: number | null
  personalityTag: string
  ovrNow: number | null
  ovrStartApprox?: number | null
  rarestBadge: string | null
  bestMonthLabel?: string | null
  topTeammateDisplayName?: string | null
  topTeammateGames?: number
  biggestRivalDisplayName?: string | null
  biggestRivalMyWins?: number
  biggestRivalMyLosses?: number
  biggestRivalDraws?: number
}

export type PlayerYearRecapResponse = {
  periodKey: string
  payload: YearRecapPayload
}

export type PlayerSearchResult = {
  userId: string
  displayName: string
  city: string
  primaryMode: GameMode
  photoUrl?: string
}

export type MatchHistoryStatLine = {
  goals?: number
  assists?: number
  wickets?: number
}

export type MatchHistoryRow = {
  gameId: string
  gameMode: GameMode
  venueName: string
  city: string
  startsAt: string
  formatLabel?: string
  result: string
  attendanceStatus: string
  tagsReceived?: string[]
  statLine?: MatchHistoryStatLine
}

export type MatchHistorySummary = {
  gamesPlayed: number
  attendanceRatePct: number
  wins: number
  losses: number
  draws: number
}

export type MatchHistoryResponse = {
  summary: MatchHistorySummary
  rows: MatchHistoryRow[]
}

/** Admin console: join-restriction appeal row */
export type AdminAppealItem = {
  id: string
  userId: string
  displayName: string
  message: string
  status: string
  moderatorNote?: string
  reviewedAt?: string
  reviewedByUserId?: string
  reviewedByLabel?: string
  createdAt: string
}

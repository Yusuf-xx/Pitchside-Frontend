import { Navigate, Route, Routes } from 'react-router-dom'
import { Protected } from '@/components/Protected'
import { OnboardingPage } from '@/features/onboarding/OnboardingPage'
import { MainShell } from '@/layouts/MainShell'
import { AdminAppealsPage } from '@/pages/AdminAppealsPage'
import { BookBrowsePage } from '@/pages/BookBrowsePage'
import { BookingDetailPage } from '@/pages/BookingDetailPage'
import { CreateBookingPage } from '@/pages/CreateBookingPage'
import { CreateGamePage } from '@/pages/CreateGamePage'
import { CreateTeamPage } from '@/pages/CreateTeamPage'
import { SquadsPage } from '@/pages/SquadsPage'
import { SquadDetailPage } from '@/pages/SquadDetailPage'
import { GameDetailPage } from '@/pages/GameDetailPage'
import { GamesPage } from '@/pages/GamesPage'
import { HomePage } from '@/pages/HomePage'
import { LeaderboardsPage } from '@/pages/LeaderboardsPage'
import { LoginPage } from '@/pages/LoginPage'
import { MatchHistoryPage } from '@/pages/MatchHistoryPage'
import { MyBookingsPage } from '@/pages/MyBookingsPage'
import { MyCardPage } from '@/pages/MyCardPage'
import { MyTournamentRegistrationsPage } from '@/pages/MyTournamentRegistrationsPage'
import { NotificationsPage } from '@/pages/NotificationsPage'
import { ForgotPasswordPage } from '@/pages/ForgotPasswordPage'
import { RegisterPage } from '@/pages/RegisterPage'
import { ResetPasswordPage } from '@/pages/ResetPasswordPage'
import { TeamDetailPage } from '@/pages/TeamDetailPage'
import { TeamsPage } from '@/pages/TeamsPage'
import { TrainingPage } from '@/pages/TrainingPage'
import { TournamentDetailPage } from '@/pages/TournamentDetailPage'
import { TournamentsPage } from '@/pages/TournamentsPage'
import { TurfDetailPage } from '@/pages/TurfDetailPage'
import { WaitlistPage } from '@/pages/WaitlistPage'
import { YearRecapPage } from '@/pages/YearRecapPage'
import { PartnerTurfInterestPage } from '@/pages/PartnerTurfInterestPage'
import { PlayerProfilePage } from '@/pages/PlayerProfilePage'
import { ProfilePrivacyPage } from '@/pages/ProfilePrivacyPage'
import { ProfilePage } from '@/pages/ProfilePage'

export function AppRoutes() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route path="/forgot-password" element={<ForgotPasswordPage />} />
      <Route path="/reset-password" element={<ResetPasswordPage />} />
      <Route path="/register" element={<RegisterPage />} />
      <Route path="/waitlist" element={<WaitlistPage />} />
      <Route path="/partners/turf" element={<PartnerTurfInterestPage />} />
      <Route
        path="/onboarding"
        element={
          <Protected>
            <OnboardingPage />
          </Protected>
        }
      />
      <Route element={<MainShell />}>
        <Route path="/" element={<HomePage />} />
        <Route path="/games" element={<GamesPage />} />
        <Route path="/leaderboards" element={<LeaderboardsPage />} />
        <Route
          path="/games/new"
          element={
            <Protected>
              <CreateGamePage />
            </Protected>
          }
        />
        <Route path="/games/:id" element={<GameDetailPage />} />
        <Route path="/u/:userId/matches" element={<MatchHistoryPage />} />
        <Route path="/u/:userId" element={<PlayerProfilePage />} />
        <Route
          path="/matches"
          element={
            <Protected>
              <MatchHistoryPage />
            </Protected>
          }
        />
        <Route
          path="/recap"
          element={
            <Protected>
              <YearRecapPage />
            </Protected>
          }
        />
        <Route path="/admin/appeals" element={<AdminAppealsPage />} />
        <Route
          path="/squads"
          element={
            <Protected>
              <SquadsPage />
            </Protected>
          }
        />
        <Route
          path="/squads/:id"
          element={
            <Protected>
              <SquadDetailPage />
            </Protected>
          }
        />
        <Route
          path="/teams/new"
          element={
            <Protected>
              <CreateTeamPage />
            </Protected>
          }
        />
        <Route path="/teams/:id" element={<TeamDetailPage />} />
        <Route
          path="/teams"
          element={
            <Protected>
              <TeamsPage />
            </Protected>
          }
        />
        <Route
          path="/notifications"
          element={
            <Protected>
              <NotificationsPage />
            </Protected>
          }
        />
        <Route path="/tournaments" element={<TournamentsPage />} />
        <Route
          path="/tournaments/mine"
          element={
            <Protected>
              <MyTournamentRegistrationsPage />
            </Protected>
          }
        />
        <Route path="/tournaments/:id" element={<TournamentDetailPage />} />
        <Route path="/book" element={<BookBrowsePage />} />
        <Route
          path="/book/mine/:bookingId"
          element={
            <Protected>
              <BookingDetailPage />
            </Protected>
          }
        />
        <Route
          path="/book/mine"
          element={
            <Protected>
              <MyBookingsPage />
            </Protected>
          }
        />
        <Route
          path="/book/turf/:turfId/reserve"
          element={
            <Protected>
              <CreateBookingPage />
            </Protected>
          }
        />
        <Route path="/book/turf/:turfId" element={<TurfDetailPage />} />
        <Route
          path="/card"
          element={
            <Protected>
              <MyCardPage />
            </Protected>
          }
        />
        <Route
          path="/training"
          element={
            <Protected>
              <TrainingPage />
            </Protected>
          }
        />
        <Route
          path="/profile"
          element={
            <Protected>
              <ProfilePage />
            </Protected>
          }
        />
        <Route
          path="/settings/privacy"
          element={
            <Protected>
              <ProfilePrivacyPage />
            </Protected>
          }
        />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}

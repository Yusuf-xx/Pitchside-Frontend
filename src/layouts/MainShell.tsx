import { Outlet } from 'react-router-dom'
import { AppShell } from '@/components/layout/AppShell'
import { CurrentUserProvider } from '@/shared/auth/CurrentUserContext'
import { GameModeProvider } from '@/shared/context/GameModeContext'
import { useCurrentUser } from '@/shared/auth/CurrentUserContext'

function MainShellInner() {
  const { user } = useCurrentUser()
  return (
    <GameModeProvider initialMode={user?.primaryMode}>
      <AppShell>
        <Outlet />
      </AppShell>
    </GameModeProvider>
  )
}

export function MainShell() {
  return (
    <CurrentUserProvider>
      <MainShellInner />
    </CurrentUserProvider>
  )
}

import { BrowserRouter } from 'react-router-dom'
import { AppRoutes } from '@/app/routes'
import { SessionExpiredBridge } from '@/shared/auth/SessionExpiredBridge'
import { ToastProvider } from '@/shared/ui/ToastContext'

export default function App() {
  return (
    <BrowserRouter>
      <ToastProvider>
        <SessionExpiredBridge />
        <AppRoutes />
      </ToastProvider>
    </BrowserRouter>
  )
}

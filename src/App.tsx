import { Navigate, Route, Routes } from 'react-router'
import { dashboardCards } from './config/dashboard'
import { AppLayout } from './layouts/AppLayout'
import { SessionGate } from './layouts/SessionGate'
import { HomePage } from './pages/HomePage'
import { LoginPage } from './pages/LoginPage'
import { SectionPage } from './pages/SectionPage'
import { SignInPage } from './pages/SignInPage'

export function App() {
  return (
    <Routes>
      <Route element={<AppLayout />}>
        <Route index element={<LoginPage />} />
        <Route path="login" element={<Navigate to="/sign-in" replace />} />
        <Route path="sign-in" element={<SignInPage />} />
        <Route element={<SessionGate />}>
          <Route path="dashboard" element={<HomePage />} />
          {dashboardCards.map(({ route, title, image, icon }) => (
            <Route
              key={route}
              path={route}
              element={<SectionPage title={title} image={image} icon={icon} />}
            />
          ))}
        </Route>
        <Route path="*" element={<SectionPage title="Page not found" />} />
      </Route>
    </Routes>
  )
}

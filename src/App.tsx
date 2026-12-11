import { Navigate, Route, Routes } from 'react-router'
import { dashboardCards } from './config/dashboard'
import { AppLayout } from './layouts/AppLayout'
import { HomePage } from './pages/HomePage'
import { LoginPage } from './pages/LoginPage'
import { SectionPage } from './pages/SectionPage'

export function App() {
  return (
    <Routes>
      <Route element={<AppLayout />}>
        <Route index element={<LoginPage />} />
        <Route path="login" element={<Navigate to="/" replace />} />
        <Route path="dashboard" element={<HomePage />} />
        {dashboardCards.map(({ route, title, image, icon }) => (
          <Route
            key={route}
            path={route}
            element={<SectionPage title={title} image={image} icon={icon} />}
          />
        ))}
        <Route path="*" element={<SectionPage title="Page not found" />} />
      </Route>
    </Routes>
  )
}

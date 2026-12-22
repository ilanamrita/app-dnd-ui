import { lazy, Suspense } from 'react'
import { Navigate, Route, Routes } from 'react-router'
import { dashboardCards } from './config/dashboard'
import { AppLayout } from './layouts/AppLayout'
import { SessionGate } from './layouts/SessionGate'
import { CampaignPage } from './pages/CampaignPage'
import { EncounterPage } from './pages/EncounterPage'
import { ForgotPasswordPage } from './pages/ForgotPasswordPage'
import { FlowchartsPage } from './pages/FlowchartsPage'
import { HomePage } from './pages/HomePage'
import { LoginPage } from './pages/LoginPage'
import { PlayerCharactersPage } from './pages/PlayerCharactersPage'
import { RegisterPage } from './pages/RegisterPage'
import { StoryTrackerPage } from './pages/StoryTrackerPage'
import { SectionPage } from './pages/SectionPage'

const FlowchartEditorPage = lazy(() => import('./features/flowcharts/FlowchartEditorPage'))
const flowchartEditor = <Suspense fallback={<p className="p-8" role="status">Opening whiteboard…</p>}><FlowchartEditorPage /></Suspense>

export function App() {
  return (
    <Routes>
      <Route element={<AppLayout />}>
        <Route index element={<LoginPage />} />
        <Route path="login" element={<Navigate to="/" replace />} />
        <Route path="register" element={<RegisterPage />} />
        <Route path="forgot-password" element={<ForgotPasswordPage />} />
        <Route element={<SessionGate />}>
          <Route path="flowcharts" element={<FlowchartsPage />} />
          <Route path="flowcharts/new" element={flowchartEditor} />
          <Route path="flowcharts/:id" element={flowchartEditor} />
          <Route path="dashboard" element={<HomePage />} />
          <Route path="story-tracker" element={<StoryTrackerPage />} />
          <Route path="encounter-tracker" element={<EncounterPage />} />
          <Route path="create" element={<CampaignPage />} />
          <Route path="my-character" element={<PlayerCharactersPage />} />
          <Route path="timeline" element={<Navigate to="/create" replace />} />
          {dashboardCards.filter(({ route }) => route !== '/encounter-tracker' && route !== '/create' && route !== '/my-character' && route !== '/story-tracker' && route !== '/flowcharts').map(({ route, title, image, icon, userType }) => (
            <Route
              key={route}
              path={route}
              element={<SectionPage title={title} image={image} icon={icon} userType={userType} />}
            />
          ))}
        </Route>
        <Route path="*" element={<SectionPage title="Page not found" />} />
      </Route>
    </Routes>
  )
}

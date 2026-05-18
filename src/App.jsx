import React from 'react'
import { Routes, Route, Navigate } from 'react-router-dom'
import { useAuth } from './context/AuthContext'
import Landing from './pages/Landing'
import AuthPage from './pages/AuthPage'
import Layout from './components/Layout'
import PatientDashboard from './pages/PatientDashboard'
import StaffDashboard from './pages/StaffDashboard'
import AdminDashboard from './pages/AdminDashboard'

function Guard({ children, roles }) {
  const { user, profile, loading } = useAuth()
  if (loading) return <div className="loading-screen"><div className="spin"></div></div>
  if (!user || !profile) return <Navigate to="/auth" replace />
  if (roles && !roles.includes(profile.role)) return <Navigate to="/" replace />
  return children
}

export default function App() {
  const { user, profile, loading } = useAuth()
  if (loading) return <div className="loading-screen"><div className="spin"></div></div>

  const home = profile ? `/${profile.role}` : '/'

  return (
    <Routes>
      <Route path="/" element={user && profile ? <Navigate to={home} replace /> : <Landing />} />
      <Route path="/auth" element={user && profile ? <Navigate to={home} replace /> : <AuthPage />} />

      <Route path="/patient" element={
        <Guard roles={['patient']}>
          <Layout><PatientDashboard /></Layout>
        </Guard>
      } />
      <Route path="/health_staff" element={
        <Guard roles={['health_staff']}>
          <Layout><StaffDashboard /></Layout>
        </Guard>
      } />
      <Route path="/admin" element={
        <Guard roles={['admin']}>
          <Layout><AdminDashboard /></Layout>
        </Guard>
      } />

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}

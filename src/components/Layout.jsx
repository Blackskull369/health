import React, { createContext, useContext, useState } from 'react'
import { useAuth } from '../context/AuthContext'

export const PageCtx = createContext({})
export const usePage = () => useContext(PageCtx)

const NAV = {
  patient: [
    { id: 'book',     label: 'Book a Visit',   ico: '➕' },
    { id: 'bookings', label: 'My Bookings',     ico: '📋' },
    { id: 'profile',  label: 'My Profile',      ico: '👤' },
  ],
  health_staff: [
    { id: 'assigned',  label: 'My Assignments', ico: '📋' },
    { id: 'profile',   label: 'My Profile',     ico: '👤' },
    { id: 'register',  label: 'Registration',   ico: '📝' },
  ],
  admin: [
    { id: 'overview',  label: 'Overview',       ico: '📊' },
    { id: 'bookings',  label: 'All Bookings',   ico: '📋' },
    { id: 'assign',    label: 'Assign Staff',   ico: '🔗' },
    { id: 'staff',     label: 'Health Staff',   ico: '👨‍⚕️' },
    { id: 'patients',  label: 'Patients',       ico: '👥' },
  ],
}

export default function Layout({ children }) {
  const { profile, signOut } = useAuth()
  const nav = NAV[profile?.role] || []
  const [page, setPage] = useState(nav[0]?.id || '')

  const initials = profile?.full_name
    ?.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2) || '?'

  return (
    <PageCtx.Provider value={{ page, setPage }}>
      <div className="app">
        <aside className="sidebar">
          <div className="sb-logo">
            <div className="sb-logo-mark">🏥</div>
            <h1>Druk Global Health Services</h1>
            <p>GMC Bhutan</p>
          </div>

          <nav className="sb-nav">
            {nav.map(item => (
              <button
                key={item.id}
                className={`sb-item ${page === item.id ? 'on' : ''}`}
                onClick={() => setPage(item.id)}
              >
                <span className="ico">{item.ico}</span>
                {item.label}
              </button>
            ))}
          </nav>

          <div className="sb-foot">
            <div className="sb-user">
              <div className="sb-avatar">{initials}</div>
              <div style={{ flex: 1, overflow: 'hidden' }}>
                <div className="sb-uname">{profile?.full_name}</div>
                <div className="sb-urole">{profile?.role?.replace('_', ' ')}</div>
              </div>
              <button className="sb-out" onClick={signOut} title="Sign out">⏻</button>
            </div>
          </div>
        </aside>

        <main className="page">{children}</main>
      </div>
    </PageCtx.Provider>
  )
}

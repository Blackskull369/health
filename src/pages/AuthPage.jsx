import { useState } from 'react'
import { useAuth } from '../context/AuthContext'

export default function AuthPage() {
  const { signIn, signUp } = useAuth()
  const [mode, setMode]       = useState('login')
  const [role, setRole]       = useState('patient')
  const [loading, setLoading] = useState(false)
  const [error, setError]     = useState('')
  const [ok, setOk]           = useState('')
  const [f, setF]             = useState({ email: '', password: '', fullName: '', phone: '' })
  const upd = (k, v) => setF(p => ({ ...p, [k]: v }))

  // top-level tab: patient/staff portal OR admin portal
  const [portal, setPortal] = useState('public') // 'public' | 'admin'

  async function submit(e) {
    e.preventDefault()
    setError(''); setOk(''); setLoading(true)
    if (mode === 'login' || portal === 'admin') {
      const { error } = await signIn({ email: f.email, password: f.password })
      if (error) setError(error.message)
    } else {
      if (!f.fullName || !f.email || !f.password || !f.phone) {
        setError('Please fill in all fields.'); setLoading(false); return
      }
      const { error } = await signUp({ email: f.email, password: f.password, fullName: f.fullName, phone: f.phone, role })
      if (error) setError(error.message)
      else setOk('Account created! Check your email to verify, then sign in.')
    }
    setLoading(false)
  }

  const switchMode = (m) => { setMode(m); setError(''); setOk('') }
  const switchPortal = (p) => { setPortal(p); setError(''); setOk(''); setF({ email:'', password:'', fullName:'', phone:'' }) }

  return (
    <div className="auth-page">
      <div className="auth-glow" />

      {/* LEFT BRANDING */}
      <div className="auth-left">
        <div className="auth-brand">
          <div className="auth-logo">
            <div className="auth-logo-mark">🏥</div>
            <div className="auth-logo-text">
              <h1>Druk Global Health Services</h1>
              <p>GMC Bhutan · Bringing Healthcare Home</p>
            </div>
          </div>
          <div className="auth-tag">
            <h2>Quality Care,<br />Delivered to<br /><em>Your Doorstep</em></h2>
            <p>
              Book a home visit in minutes. Our admin team reviews every request
              and assigns the right certified health professional to you.
            </p>
          </div>
          <div className="auth-feats">
            {[
              ['🏠', 'Home visits across all 20 dzongkhags'],
              ['👨‍💼', 'Admin-reviewed and assigned visits'],
              ['✅', 'Personally verified health professionals'],
              ['🚨', 'Emergency requests prioritized'],
            ].map(([ico, txt]) => (
              <div className="auth-feat" key={txt}>
                <div className="auth-feat-ico">{ico}</div>
                {txt}
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* RIGHT FORM */}
      <div className="auth-right">
        <div className="auth-box">

          {/* PORTAL SWITCHER */}
          <div style={{
            display: 'flex', gap: 8, marginBottom: 28,
            background: 'var(--bg3)', borderRadius: 'var(--rs)',
            padding: 4, border: '1px solid var(--border)'
          }}>
            <button
              type="button"
              onClick={() => switchPortal('public')}
              style={{
                flex: 1, padding: '8px', borderRadius: 6, fontSize: 12.5, fontWeight: 600,
                border: 'none', cursor: 'pointer', transition: 'all .18s',
                background: portal === 'public' ? 'var(--teal)' : 'none',
                color: portal === 'public' ? '#000' : 'var(--t3)',
              }}
            >
              🏥 Patient / Staff Portal
            </button>
            <button
              type="button"
              onClick={() => switchPortal('admin')}
              style={{
                flex: 1, padding: '8px', borderRadius: 6, fontSize: 12.5, fontWeight: 600,
                border: 'none', cursor: 'pointer', transition: 'all .18s',
                background: portal === 'admin' ? 'var(--amber)' : 'none',
                color: portal === 'admin' ? '#000' : 'var(--t3)',
              }}
            >
              👨‍💼 Admin Portal
            </button>
          </div>

          {/* ADMIN PORTAL */}
          {portal === 'admin' && (
            <>
              <div className="auth-box-h">
                <h2>Admin Sign In</h2>
                <p>Access the admin dashboard to manage bookings and staff</p>
              </div>

              <div style={{
                background: 'var(--amber-dim)', border: '1px solid rgba(245,166,35,.2)',
                borderRadius: 'var(--rs)', padding: '10px 13px', marginBottom: 18,
                fontSize: 12.5, color: 'var(--t2)', lineHeight: 1.6,
              }}>
                👨‍💼 Admin accounts are created by the system administrator. Contact GMC Bhutan IT if you need access.
              </div>

              <form style={{ display: 'flex', flexDirection: 'column', gap: 14 }} onSubmit={submit}>
                <div className="fg">
                  <label className="flbl">Admin Email</label>
                  <input className="finp" type="email" placeholder="admin@drukhealth.bt"
                    value={f.email} onChange={e => upd('email', e.target.value)} required />
                </div>
                <div className="fg">
                  <label className="flbl">Password</label>
                  <input className="finp" type="password" placeholder="Enter password"
                    value={f.password} onChange={e => upd('password', e.target.value)} required />
                </div>

                {error && <div className="alert alert-err">⚠ {error}</div>}

                <button className="btn" type="submit" disabled={loading} style={{
                  width: '100%', padding: '11px', background: 'var(--amber)',
                  color: '#000', fontWeight: 700, borderRadius: 'var(--rs)', fontSize: 14,
                }}>
                  {loading ? 'Signing in…' : '👨‍💼 Sign In as Admin'}
                </button>
              </form>
            </>
          )}

          {/* PUBLIC PORTAL (Patient / Staff) */}
          {portal === 'public' && (
            <>
              <div className="auth-box-h">
                <h2>{mode === 'login' ? 'Welcome back' : 'Create account'}</h2>
                <p>{mode === 'login' ? 'Sign in to continue' : 'Join Druk Global Health Services'}</p>
              </div>

              <div className="auth-tabs">
                <button className={`auth-tab ${mode === 'login'    ? 'on' : ''}`} onClick={() => switchMode('login')}>Sign In</button>
                <button className={`auth-tab ${mode === 'register' ? 'on' : ''}`} onClick={() => switchMode('register')}>Register</button>
              </div>

              <form className="auth-form" onSubmit={submit}>
                {mode === 'register' && (
                  <>
                    <div className="fg">
                      <label className="flbl">I am registering as</label>
                      <div className="role-btns">
                        <button type="button" className={`role-btn ${role === 'patient'      ? 'on' : ''}`} onClick={() => setRole('patient')}>🤒 Patient</button>
                        <button type="button" className={`role-btn ${role === 'health_staff' ? 'on' : ''}`} onClick={() => setRole('health_staff')}>👨‍⚕️ Health Staff</button>
                      </div>
                    </div>
                    <div className="fg">
                      <label className="flbl">Full Name</label>
                      <input className="finp" type="text" placeholder="Tshering Dorji"
                        value={f.fullName} onChange={e => upd('fullName', e.target.value)} required />
                    </div>
                    <div className="fg">
                      <label className="flbl">Phone Number</label>
                      <input className="finp" type="tel" placeholder="+975 17XXXXXX"
                        value={f.phone} onChange={e => upd('phone', e.target.value)} required />
                    </div>
                  </>
                )}

                <div className="fg">
                  <label className="flbl">Email Address</label>
                  <input className="finp" type="email" placeholder="you@email.com"
                    value={f.email} onChange={e => upd('email', e.target.value)} required />
                </div>
                <div className="fg">
                  <label className="flbl">Password</label>
                  <input className="finp" type="password" placeholder="Min. 8 characters"
                    value={f.password} onChange={e => upd('password', e.target.value)} required />
                </div>

                {error && <div className="alert alert-err">⚠ {error}</div>}
                {ok    && <div className="alert alert-ok">✓ {ok}</div>}

                <button className="btn btn-primary" type="submit" disabled={loading}
                  style={{ width: '100%', padding: '11px' }}>
                  {loading ? 'Please wait…' : mode === 'login' ? 'Sign In' : 'Create Account'}
                </button>
              </form>

              {mode === 'register' && role === 'health_staff' && (
                <div className="auth-hint">
                  💡 After creating your account, go to <strong>Registration</strong> in your dashboard and fill in your qualification + license details. Admin will call you to verify before assigning you visits.
                </div>
              )}
            </>
          )}

        </div>
      </div>
    </div>
  )
}
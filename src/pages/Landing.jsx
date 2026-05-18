import { useNavigate } from 'react-router-dom'

export default function Landing() {
  const nav = useNavigate()
  return (
    <div className="land">
      <nav className="land-nav">
        <div className="land-logo">
          <div className="land-logo-mark">🏥</div>
          <div className="land-logo-txt">
            Druk Global Health Services
            <div style={{ fontSize: 10, color: 'var(--t3)', fontWeight: 400, textTransform: 'none', letterSpacing: '.03em' }}>GMC Bhutan</div>
          </div>
        </div>
        <div className="land-nav-act">
          <button className="btn btn-secondary" onClick={() => nav('/auth')}>Sign In</button>
          <button className="btn btn-primary"   onClick={() => nav('/auth')}>Get Started</button>
        </div>
      </nav>

      <section className="land-hero">
        <div className="land-hero-bg" />
        <div className="land-pill">🇧🇹 Serving the Kingdom of Bhutan</div>
        <h1 className="land-title">Healthcare That<br /><em>Comes To You</em></h1>
        <p className="land-sub">
          Book a home visit, describe your symptoms, and let our admin team connect you
          with the right certified health professional across all 20 dzongkhags.
        </p>
        <div className="land-act">
          <button className="btn btn-primary"   onClick={() => nav('/auth')}>Book a Home Visit</button>
          <button className="btn btn-secondary" onClick={() => nav('/auth')}>I'm a Health Professional</button>
        </div>
      </section>

      <section className="land-feat">
        <p className="sec-eyebrow">How It Works</p>
        <h2 className="sec-title">Simple. Reliable. Caring.</h2>
        <p className="sec-sub">Four steps from booking to bedside</p>

        <div className="feat-grid">
          {[
            { ico: '📝', title: 'Patient Books', desc: 'Patient describes symptoms, shares address and preferred time. Booking lands straight with our admin team.' },
            { ico: '👨‍💼', title: 'Admin Reviews & Assigns', desc: 'Admin reviews the request and assigns the most suitable verified doctor, nurse, or paramedic.' },
            { ico: '✅', title: 'Staff Confirms', desc: 'Assigned health professional reviews the booking, confirms or flags any concerns before the visit.' },
            { ico: '🏠', title: 'Care at Home', desc: 'Verified health staff visits you at home. Across all 20 dzongkhags of Bhutan.' },
            { ico: '👨‍⚕️', title: 'For Health Professionals', desc: 'Register your qualification and license. Admin calls to verify. Once approved, receive assigned visits.' },
            { ico: '🔒', title: 'Safe & Verified', desc: 'Every health professional is personally verified by our admin team before they ever take a booking.' },
          ].map(f => (
            <div className="feat-card" key={f.title}>
              <span className="feat-ico">{f.ico}</span>
              <h3 className="feat-title">{f.title}</h3>
              <p className="feat-desc">{f.desc}</p>
            </div>
          ))}
        </div>
      </section>

      <footer style={{ textAlign: 'center', padding: '36px', borderTop: '1px solid var(--border)', color: 'var(--t3)', fontSize: 13 }}>
        © 2025 Druk Global Health Services · GMC Bhutan · All rights reserved
      </footer>
    </div>
  )
}

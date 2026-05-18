import { useState, useEffect } from 'react'
import { useAuth } from '../context/AuthContext'
import { usePage } from '../components/Layout'
import { supabase } from '../lib/supabase'

const DZ = ['Bumthang','Chhukha','Dagana','Gasa','Haa','Lhuntse','Mongar','Paro','Pemagatshel','Punakha','Samdrup Jongkhar','Samtse','Sarpang','Thimphu','Trashigang','Trashi Yangtse','Trongsa','Tsirang','Wangdue Phodrang','Zhemgang']

const SB = { pending:'b-amber', assigned:'b-purple', confirmed:'b-teal', rejected:'b-red', completed:'b-blue', cancelled:'b-grey' }

function BookingCard({ b, onCancel }) {
  return (
    <div className="bk-card">
      <div className="bk-card-h">
        <div>
          <div className="bk-name">Visit Request — {b.dzongkhag}</div>
          <div className="bk-date">Submitted {new Date(b.created_at).toLocaleDateString('en-BT', { day:'numeric', month:'short', year:'numeric' })}</div>
        </div>
        <div className="bk-tags">
          <span className={`urg urg-${b.urgency}`}>{b.urgency}</span>
          <span className={`badge ${SB[b.status]}`}>● {b.status}</span>
        </div>
      </div>

      <div className="bk-symp">
        <strong>Symptoms</strong>
        {b.symptoms}
      </div>

      <div className="bk-meta">
        <div className="bk-meta-i"><span>📍</span><span>{b.address}{b.landmark ? `, near ${b.landmark}` : ''}</span></div>
        <div className="bk-meta-i"><span>📅</span><span>{new Date(b.preferred_date).toLocaleDateString()} · {b.preferred_time}</span></div>
        <div className="bk-meta-i"><span>📞</span><span>{b.patient_phone}</span></div>
      </div>

      {b.admin_notes && (
        <div className="admin-note">
          <strong>Admin Note</strong>
          {b.admin_notes}
        </div>
      )}
      {b.staff_notes && (
        <div className="staff-note">
          <strong>Health Staff Note</strong>
          {b.staff_notes}
        </div>
      )}

      {b.status === 'pending' && (
        <div className="bk-act">
          <button className="btn btn-danger btn-sm" onClick={() => onCancel(b.id)}>Cancel Request</button>
        </div>
      )}

      {b.status === 'assigned' && (
        <div className="bk-act">
          <div style={{ fontSize: 12.5, color: 'var(--t2)' }}>
            ⏳ A health professional has been assigned. Waiting for their confirmation.
          </div>
        </div>
      )}
    </div>
  )
}

export default function PatientDashboard() {
  const { profile } = useAuth()
  const { page } = usePage()
  const [bookings, setBookings] = useState([])
  const [loading, setLoading]   = useState(true)
  const [busy, setBusy]         = useState(false)
  const [err, setErr]           = useState('')
  const [ok, setOk]             = useState('')

  const today = new Date().toISOString().split('T')[0]

  const [f, setF] = useState({
    patient_name: profile?.full_name || '',
    patient_phone: profile?.phone || '',
    symptoms: '', address: '', dzongkhag: 'Thimphu', landmark: '',
    preferred_date: '', preferred_time: '', urgency: 'normal',
  })
  const upd = (k, v) => setF(p => ({ ...p, [k]: v }))

  useEffect(() => { fetch() }, [])

  async function fetch() {
    setLoading(true)
    const { data } = await supabase
      .from('bookings').select('*')
      .eq('patient_id', profile.id)
      .order('created_at', { ascending: false })
    setBookings(data || [])
    setLoading(false)
  }

  async function submit(e) {
    e.preventDefault()
    setErr(''); setOk(''); setBusy(true)
    const { error } = await supabase.from('bookings').insert({ ...f, patient_id: profile.id })
    if (error) setErr(error.message)
    else {
      setOk('Booking submitted! Our admin team will review and assign a health professional soon.')
      setF(p => ({ ...p, symptoms: '', address: '', landmark: '', preferred_date: '', preferred_time: '' }))
      fetch()
    }
    setBusy(false)
  }

  async function cancel(id) {
    await supabase.from('bookings').update({ status: 'cancelled' }).eq('id', id).eq('status', 'pending')
    fetch()
  }

  // ---- BOOK PAGE ----
  if (page === 'book') return (
    <div>
      <div className="ph">
        <h1 className="ph-title">Book a Home Visit</h1>
        <p className="ph-sub">Fill in the form — our admin team will review and assign a health professional</p>
      </div>
      <div className="ca">
        <div className="card" style={{ maxWidth: 700 }}>
          <div className="card-h"><span className="card-t">🏥 New Visit Request</span></div>
          <div className="card-b">
            <form onSubmit={submit} style={{ display:'flex', flexDirection:'column', gap:16 }}>
              <div className="fgrid">
                <div className="fg">
                  <label className="flbl">Patient Name</label>
                  <input className="finp" value={f.patient_name} onChange={e => upd('patient_name', e.target.value)} required placeholder="Full name" />
                </div>
                <div className="fg">
                  <label className="flbl">Contact Phone</label>
                  <input className="finp" value={f.patient_phone} onChange={e => upd('patient_phone', e.target.value)} required placeholder="+975 17XXXXXX" />
                </div>
              </div>

              <div className="fg">
                <label className="flbl">Symptoms / Reason for Visit</label>
                <textarea className="ftxt" value={f.symptoms} onChange={e => upd('symptoms', e.target.value)} required
                  placeholder="Describe what you're experiencing. E.g. fever for 3 days, bad headache, difficulty breathing..." />
              </div>

              <div className="fg">
                <label className="flbl">Urgency Level</label>
                <div style={{ display:'flex', gap:8 }}>
                  {[
                    { v:'normal',    label:'🟢 Normal',    sub:'Within 24–48 hrs' },
                    { v:'urgent',    label:'🟡 Urgent',    sub:'Within a few hours' },
                    { v:'emergency', label:'🔴 Emergency', sub:'Immediate attention' },
                  ].map(o => (
                    <button key={o.v} type="button" onClick={() => upd('urgency', o.v)}
                      style={{
                        flex:1, padding:'9px 6px', borderRadius:8, fontSize:12, fontWeight:600,
                        border:`1px solid ${f.urgency===o.v ? 'var(--teal)' : 'var(--border)'}`,
                        background: f.urgency===o.v ? 'var(--teal-dim)' : 'var(--bg2)',
                        color: f.urgency===o.v ? 'var(--teal)' : 'var(--t2)',
                        cursor:'pointer', textAlign:'center',
                      }}>
                      {o.label}<br />
                      <span style={{ fontWeight:400, fontSize:10.5, opacity:.8 }}>{o.sub}</span>
                    </button>
                  ))}
                </div>
              </div>

              <div className="fgrid">
                <div className="fg">
                  <label className="flbl">Dzongkhag</label>
                  <select className="fsel" value={f.dzongkhag} onChange={e => upd('dzongkhag', e.target.value)}>
                    {DZ.map(d => <option key={d}>{d}</option>)}
                  </select>
                </div>
                <div className="fg">
                  <label className="flbl">House / Village / Locality</label>
                  <input className="finp" value={f.address} onChange={e => upd('address', e.target.value)} required placeholder="Block, village, town" />
                </div>
              </div>

              <div className="fg">
                <label className="flbl">Landmark (optional)</label>
                <input className="finp" value={f.landmark} onChange={e => upd('landmark', e.target.value)} placeholder="Near school / temple / dzong..." />
              </div>

              <div className="fgrid">
                <div className="fg">
                  <label className="flbl">Preferred Date</label>
                  <input className="finp" type="date" value={f.preferred_date} min={today}
                    onChange={e => upd('preferred_date', e.target.value)} required />
                </div>
                <div className="fg">
                  <label className="flbl">Preferred Time</label>
                  <select className="fsel" value={f.preferred_time} onChange={e => upd('preferred_time', e.target.value)} required>
                    <option value="">Select time slot</option>
                    <option>Morning (8:00 AM – 12:00 PM)</option>
                    <option>Afternoon (12:00 PM – 4:00 PM)</option>
                    <option>Evening (4:00 PM – 7:00 PM)</option>
                  </select>
                </div>
              </div>

              {err && <div className="alert alert-err">⚠ {err}</div>}
              {ok  && <div className="alert alert-ok">✓ {ok}</div>}

              <button className="btn btn-primary" type="submit" disabled={busy} style={{ alignSelf:'flex-start', padding:'11px 28px' }}>
                {busy ? 'Submitting…' : '📤 Submit Booking Request'}
              </button>
            </form>
          </div>
        </div>

        <div style={{ marginTop:20, maxWidth:700 }}>
          <div className="notice blue">
            <div className="notice-ico">ℹ️</div>
            <div>
              <h3>What happens next?</h3>
              <p>Your request goes to our admin team. They review it and assign the best available verified health professional for your area. You'll see the status update here in real-time.</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  )

  // ---- BOOKINGS PAGE ----
  if (page === 'bookings') return (
    <div>
      <div className="ph">
        <h1 className="ph-title">My Bookings</h1>
        <p className="ph-sub">Track all your home visit requests</p>
      </div>
      <div className="ca">
        {loading
          ? <div className="empty"><div className="spin" style={{ margin:'0 auto' }} /></div>
          : bookings.length === 0
          ? <div className="empty"><div className="empty-ico">📋</div><div className="empty-t">No bookings yet</div><div className="empty-s">Submit a visit request to get started</div></div>
          : <div style={{ display:'flex', flexDirection:'column', gap:14 }}>
              {bookings.map(b => <BookingCard key={b.id} b={b} onCancel={cancel} />)}
            </div>
        }
      </div>
    </div>
  )

  // ---- PROFILE ----
  if (page === 'profile') return (
    <div>
      <div className="ph"><h1 className="ph-title">My Profile</h1></div>
      <div className="ca">
        <div className="card" style={{ maxWidth:440 }}>
          <div className="card-b">
            <div style={{ display:'flex', alignItems:'center', gap:14, marginBottom:22 }}>
              <div style={{ width:56, height:56, borderRadius:'50%', background:'var(--teal-dim)', border:'2px solid var(--teal)', display:'flex', alignItems:'center', justifyContent:'center', fontSize:22, fontWeight:800, color:'var(--teal)', fontFamily:'var(--ff-head)' }}>
                {profile?.full_name?.slice(0,1)}
              </div>
              <div>
                <div style={{ fontSize:17, fontWeight:700 }}>{profile?.full_name}</div>
                <div style={{ fontSize:12, color:'var(--t3)' }}>Patient</div>
              </div>
            </div>
            {[['Email', profile?.email], ['Phone', profile?.phone||'—'], ['Member since', new Date(profile?.created_at).toLocaleDateString()]].map(([k,v]) => (
              <div key={k} style={{ display:'flex', justifyContent:'space-between', padding:'9px 0', borderBottom:'1px solid var(--border)' }}>
                <span style={{ fontSize:13, color:'var(--t2)' }}>{k}</span>
                <span style={{ fontSize:13, color:'var(--t1)' }}>{v}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  )

  return null
}

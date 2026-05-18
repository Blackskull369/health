import { useState, useEffect } from 'react'
import { useAuth } from '../context/AuthContext'
import { usePage } from '../components/Layout'
import { supabase } from '../lib/supabase'

export default function StaffDashboard() {
  const { profile } = useAuth()
  const { page, setPage } = usePage()
  const [sp, setSp]         = useState(null)  // staff profile
  const [assigned, setAssigned] = useState([])
  const [loading, setLoading]   = useState(true)
  const [busy, setBusy]         = useState(false)
  const [err, setErr]           = useState('')
  const [ok, setOk]             = useState('')
  const [modal, setModal]       = useState(null)  // { booking, action }
  const [note, setNote]         = useState('')

  const [rf, setRf] = useState({
    staff_type: 'doctor', qualification: '', specialization: '',
    license_number: '', phone: profile?.phone || '', years_experience: '',
  })

  useEffect(() => { loadAll() }, [])

  async function loadAll() {
    setLoading(true)
    const { data: spData } = await supabase.from('health_staff').select('*').eq('user_id', profile.id).single()
    setSp(spData)
    if (spData) {
      const { data } = await supabase.from('bookings').select('*').eq('staff_id', spData.id)
        .order('created_at', { ascending: false })
      setAssigned(data || [])
    }
    setLoading(false)
  }

  async function register(e) {
    e.preventDefault(); setErr(''); setBusy(true)
    const { error } = await supabase.from('health_staff').insert({
      user_id: profile.id, ...rf, years_experience: parseInt(rf.years_experience) || 0,
    })
    if (error) setErr(error.message)
    else { setOk('Registration submitted! Admin will review and call you to verify.'); loadAll() }
    setBusy(false)
  }

  async function toggleAvail() {
    const { data } = await supabase.from('health_staff')
      .update({ is_available: !sp.is_available }).eq('id', sp.id).select().single()
    setSp(data)
  }

  async function doAction() {
    const { booking, action } = modal
    await supabase.from('bookings').update({
      status: action === 'confirm' ? 'confirmed' : 'rejected',
      staff_notes: note,
    }).eq('id', booking.id)
    setModal(null); setNote(''); loadAll()
  }

  async function markDone(id) {
    await supabase.from('bookings').update({ status: 'completed' }).eq('id', id)
    loadAll()
  }

  if (loading) return <div className="loading-screen"><div className="spin" /></div>

  // ---- REGISTRATION (no staff profile yet OR viewing register tab) ----
  if (page === 'register' || (!sp && page !== 'profile')) {
    return (
      <div>
        <div className="ph">
          <h1 className="ph-title">Staff Registration</h1>
          <p className="ph-sub">Fill in your professional details so admin can verify you</p>
        </div>
        <div className="ca">
          {sp ? (
            <div className="notice amber" style={{ maxWidth:680, marginBottom:20 }}>
              <div className="notice-ico">⏳</div>
              <div>
                <h3>Registration Submitted</h3>
                <p>Status: <strong style={{ textTransform:'capitalize' }}>{sp.verification_status}</strong>. Admin will call you at <strong>{sp.phone}</strong> to verify your credentials.
                {sp.admin_notes && <span> Admin note: <em>{sp.admin_notes}</em></span>}</p>
              </div>
            </div>
          ) : null}

          <div className="card" style={{ maxWidth:680 }}>
            <div className="card-h"><span className="card-t">👨‍⚕️ Professional Details</span></div>
            <div className="card-b">
              <form onSubmit={register} style={{ display:'flex', flexDirection:'column', gap:15 }}>
                <div className="fgrid">
                  <div className="fg">
                    <label className="flbl">Staff Type</label>
                    <select className="fsel" value={rf.staff_type} onChange={e => setRf(p=>({...p,staff_type:e.target.value}))}>
                      <option value="doctor">Doctor</option>
                      <option value="nurse">Nurse</option>
                      <option value="paramedic">Paramedic</option>
                      <option value="other">Other Health Staff</option>
                    </select>
                  </div>
                  <div className="fg">
                    <label className="flbl">Highest Qualification</label>
                    <input className="finp" value={rf.qualification} onChange={e => setRf(p=>({...p,qualification:e.target.value}))} required placeholder="e.g. MBBS, BSc Nursing" />
                  </div>
                </div>

                <div className="fgrid">
                  <div className="fg">
                    <label className="flbl">Specialization (optional)</label>
                    <input className="finp" value={rf.specialization} onChange={e => setRf(p=>({...p,specialization:e.target.value}))} placeholder="General Medicine, Pediatrics…" />
                  </div>
                  <div className="fg">
                    <label className="flbl">License / Registration Number</label>
                    <input className="finp" value={rf.license_number} onChange={e => setRf(p=>({...p,license_number:e.target.value}))} required placeholder="BMC-XXXX or equivalent" />
                  </div>
                </div>

                <div className="fgrid">
                  <div className="fg">
                    <label className="flbl">Contact Phone</label>
                    <input className="finp" value={rf.phone} onChange={e => setRf(p=>({...p,phone:e.target.value}))} required placeholder="+975 17XXXXXX" />
                  </div>
                  <div className="fg">
                    <label className="flbl">Years of Experience</label>
                    <input className="finp" type="number" value={rf.years_experience} onChange={e => setRf(p=>({...p,years_experience:e.target.value}))} required min="0" max="60" placeholder="0" />
                  </div>
                </div>

                <div className="alert alert-info">
                  ℹ️ No documents to upload. Our admin team will call you on the phone number you enter here to verify your qualifications before approving your profile.
                </div>

                {err && <div className="alert alert-err">⚠ {err}</div>}
                {ok  && <div className="alert alert-ok">✓ {ok}</div>}

                <button className="btn btn-primary" type="submit" disabled={busy || !!sp} style={{ alignSelf:'flex-start', padding:'11px 28px' }}>
                  {sp ? 'Already Registered' : busy ? 'Submitting…' : '📤 Submit for Verification'}
                </button>
              </form>
            </div>
          </div>
        </div>
      </div>
    )
  }

  // ---- NOT VERIFIED ----
  if (sp && !sp.is_verified && page === 'assigned') {
    return (
      <div>
        <div className="ph"><h1 className="ph-title">My Assignments</h1></div>
        <div className="ca">
          <div className="notice amber" style={{ maxWidth:600 }}>
            <div className="notice-ico">⏳</div>
            <div>
              <h3>Verification Pending</h3>
              <p>Your profile is being reviewed. Admin will call <strong>{sp.phone}</strong> to verify your credentials. Once approved you'll start receiving assigned visits here.</p>
              {sp.verification_status === 'rejected' && <p style={{ marginTop:8, color:'var(--red)' }}>Your application was rejected. {sp.admin_notes && `Reason: ${sp.admin_notes}`}</p>}
            </div>
          </div>
        </div>
      </div>
    )
  }

  // ---- ASSIGNED BOOKINGS ----
  if (page === 'assigned') {
    const pending   = assigned.filter(b => b.status === 'assigned')
    const confirmed = assigned.filter(b => b.status === 'confirmed')
    const past      = assigned.filter(b => ['completed','rejected'].includes(b.status))

    return (
      <div>
        <div className="ph" style={{ display:'flex', alignItems:'flex-start', justifyContent:'space-between', flexWrap:'wrap', gap:14 }}>
          <div>
            <h1 className="ph-title">My Assignments</h1>
            <p className="ph-sub">Visits assigned to you by admin</p>
          </div>
          {sp && (
            <div style={{ display:'flex', alignItems:'center', gap:10, paddingTop:4 }}>
              <span style={{ fontSize:13, color:'var(--t2)' }}>Availability:</span>
              <label className="tog">
                <input type="checkbox" checked={sp.is_available} onChange={toggleAvail} />
                <span className="tog-sl" />
              </label>
              <span className={`badge ${sp.is_available ? 'b-teal' : 'b-grey'}`}>
                {sp.is_available ? 'Available' : 'Unavailable'}
              </span>
            </div>
          )}
        </div>

        <div className="ca" style={{ display:'flex', flexDirection:'column', gap:28 }}>
          {/* Pending confirmation */}
          {pending.length > 0 && (
            <div>
              <div style={{ fontSize:12, fontWeight:700, color:'var(--amber)', textTransform:'uppercase', letterSpacing:'.1em', marginBottom:12 }}>
                ⏳ Awaiting Your Confirmation ({pending.length})
              </div>
              <div style={{ display:'flex', flexDirection:'column', gap:12 }}>
                {pending.map(b => (
                  <div className="bk-card" key={b.id} style={{ borderColor:'rgba(245,166,35,.25)' }}>
                    <div className="bk-card-h">
                      <div>
                        <div className="bk-name">{b.patient_name} — {b.dzongkhag}</div>
                        <div className="bk-date">Assigned by admin · {new Date(b.preferred_date).toLocaleDateString()} · {b.preferred_time}</div>
                      </div>
                      <span className={`urg urg-${b.urgency}`}>{b.urgency}</span>
                    </div>
                    <div className="bk-symp"><strong>Symptoms</strong>{b.symptoms}</div>
                    <div className="bk-meta">
                      <div className="bk-meta-i"><span>📍</span><span>{b.address}{b.landmark?`, near ${b.landmark}`:''}, {b.dzongkhag}</span></div>
                      <div className="bk-meta-i"><span>📞</span><span>{b.patient_phone}</span></div>
                    </div>
                    {b.admin_notes && <div className="admin-note"><strong>Admin Note</strong>{b.admin_notes}</div>}
                    <div className="bk-act">
                      <button className="btn btn-primary btn-sm" onClick={() => { setModal({b,action:'confirm'}); setNote('') }}>✓ Confirm Visit</button>
                      <button className="btn btn-danger btn-sm"  onClick={() => { setModal({b,action:'reject'});  setNote('') }}>✗ Can't Attend</button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Confirmed */}
          {confirmed.length > 0 && (
            <div>
              <div style={{ fontSize:12, fontWeight:700, color:'var(--teal)', textTransform:'uppercase', letterSpacing:'.1em', marginBottom:12 }}>
                ✅ Confirmed Visits ({confirmed.length})
              </div>
              <div style={{ display:'flex', flexDirection:'column', gap:12 }}>
                {confirmed.map(b => (
                  <div className="bk-card" key={b.id}>
                    <div className="bk-card-h">
                      <div>
                        <div className="bk-name">{b.patient_name} — {b.dzongkhag}</div>
                        <div className="bk-date">{new Date(b.preferred_date).toLocaleDateString()} · {b.preferred_time}</div>
                      </div>
                      <span className="badge b-teal">● confirmed</span>
                    </div>
                    <div className="bk-meta">
                      <div className="bk-meta-i"><span>📍</span><span>{b.address}, {b.dzongkhag}</span></div>
                      <div className="bk-meta-i"><span>📞</span><span>{b.patient_phone}</span></div>
                    </div>
                    <div className="bk-symp"><strong>Symptoms</strong>{b.symptoms}</div>
                    {b.staff_notes && <div className="staff-note"><strong>Your Note</strong>{b.staff_notes}</div>}
                    <div className="bk-act">
                      <button className="btn btn-primary btn-sm" onClick={() => markDone(b.id)}>✓ Mark Completed</button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Past */}
          {past.length > 0 && (
            <div>
              <div style={{ fontSize:12, fontWeight:700, color:'var(--t3)', textTransform:'uppercase', letterSpacing:'.1em', marginBottom:12 }}>
                Past Visits
              </div>
              <div style={{ display:'flex', flexDirection:'column', gap:12 }}>
                {past.map(b => (
                  <div className="bk-card" key={b.id} style={{ opacity:.75 }}>
                    <div className="bk-card-h">
                      <div>
                        <div className="bk-name">{b.patient_name} — {b.dzongkhag}</div>
                        <div className="bk-date">{new Date(b.preferred_date).toLocaleDateString()}</div>
                      </div>
                      <span className={`badge ${b.status==='completed'?'b-blue':'b-red'}`}>● {b.status}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {assigned.length === 0 && (
            <div className="empty">
              <div className="empty-ico">📋</div>
              <div className="empty-t">No assignments yet</div>
              <div className="empty-s">Admin will assign bookings to you once verified</div>
            </div>
          )}
        </div>

        {/* Confirm/Reject Modal */}
        {modal && (
          <div className="overlay" onClick={() => setModal(null)}>
            <div className="modal" onClick={e => e.stopPropagation()}>
              <div className="modal-h">
                <h3 className="modal-t">{modal.action==='confirm' ? '✓ Confirm Visit' : '✗ Decline Visit'}</h3>
                <button className="modal-x" onClick={() => setModal(null)}>×</button>
              </div>
              <p style={{ fontSize:13.5, color:'var(--t2)', marginBottom:16 }}>
                {modal.action==='confirm'
                  ? `Confirm home visit for ${modal.b.patient_name} at ${modal.b.address}, ${modal.b.dzongkhag}`
                  : `Decline this assigned visit`}
              </p>
              <div className="fg">
                <label className="flbl">Note to patient (optional)</label>
                <textarea className="ftxt" value={note} onChange={e => setNote(e.target.value)} style={{ minHeight:80 }}
                  placeholder={modal.action==='confirm' ? "e.g. I'll arrive at 10 AM, please have your ID ready." : "e.g. I'm unable to reach your area today."} />
              </div>
              <div className="modal-act">
                <button className="btn btn-secondary" onClick={() => setModal(null)}>Cancel</button>
                <button className={`btn ${modal.action==='confirm'?'btn-primary':'btn-danger'}`} onClick={doAction}>
                  {modal.action==='confirm' ? 'Confirm' : 'Decline'}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    )
  }

  // ---- PROFILE ----
  if (page === 'profile') return (
    <div>
      <div className="ph"><h1 className="ph-title">My Profile</h1></div>
      <div className="ca">
        <div className="card" style={{ maxWidth:520 }}>
          <div className="card-b">
            <div style={{ display:'flex', alignItems:'center', gap:14, marginBottom:22 }}>
              <div style={{ width:56, height:56, borderRadius:'50%', background:'var(--teal-dim)', border:'2px solid var(--teal)', display:'flex', alignItems:'center', justifyContent:'center', fontSize:22, fontWeight:800, color:'var(--teal)', fontFamily:'var(--ff-head)' }}>
                {profile?.full_name?.slice(0,1)}
              </div>
              <div>
                <div style={{ fontSize:17, fontWeight:700 }}>{profile?.full_name}</div>
                <div style={{ fontSize:12, color:'var(--t3)' }}>{sp ? `${sp.staff_type} · ${sp.qualification}` : 'Health Staff'}</div>
              </div>
            </div>
            {sp ? [
              ['Type', sp.staff_type], ['Qualification', sp.qualification],
              ['Specialization', sp.specialization||'—'], ['License No.', sp.license_number],
              ['Phone', sp.phone], ['Experience', `${sp.years_experience} years`],
              ['Verification', sp.verification_status], ['Availability', sp.is_available?'Available':'Unavailable'],
            ].map(([k,v]) => (
              <div key={k} style={{ display:'flex', justifyContent:'space-between', padding:'9px 0', borderBottom:'1px solid var(--border)' }}>
                <span style={{ fontSize:13, color:'var(--t2)' }}>{k}</span>
                <span style={{ fontSize:13, color:'var(--t1)', textTransform:'capitalize' }}>{v}</span>
              </div>
            )) : <p style={{ color:'var(--t2)', fontSize:13.5 }}>No staff profile yet. Complete your registration first.</p>}
          </div>
        </div>
      </div>
    </div>
  )

  return null
}

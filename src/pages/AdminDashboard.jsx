import { useState, useEffect, useCallback } from 'react'
import { usePage } from '../components/Layout'
import { supabase } from '../lib/supabase'

const SB = { pending:'b-amber', assigned:'b-purple', confirmed:'b-teal', rejected:'b-red', completed:'b-blue', cancelled:'b-grey' }
const VB = { pending:'b-amber', verified:'b-teal', rejected:'b-red' }

export default function AdminDashboard() {
  const { page } = usePage()
  const [data, setData] = useState({ bookings:[], staff:[], patients:[] })
  const [loading, setLoading] = useState(true)

  // Modals
  const [assignModal, setAssignModal]   = useState(null)  // booking to assign
  const [verifyModal, setVerifyModal]   = useState(null)  // staff to verify
  const [detailModal, setDetailModal]   = useState(null)  // booking detail
  const [adminNote, setAdminNote]       = useState('')
  const [assignNote, setAssignNote]     = useState('')
  const [selectedStaff, setSelectedStaff] = useState('')
  const [bookFilter, setBookFilter]     = useState('all')

  const load = useCallback(async () => {
    setLoading(true)
    const [bR, sR, pR] = await Promise.all([
      supabase.from('bookings').select('*, health_staff(id, user_id, staff_type, qualification, profiles(full_name))').order('created_at', { ascending: false }),
      supabase.from('health_staff').select('*, profiles(full_name, email)').order('created_at', { ascending: false }),
      supabase.from('profiles').select('*').eq('role', 'patient').order('created_at', { ascending: false }),
    ])
    setData({ bookings: bR.data||[], staff: sR.data||[], patients: pR.data||[] })
    setLoading(false)
  }, [])

  useEffect(() => { load() }, [load])

  // ---- ASSIGN staff to booking ----
  async function assign() {
    if (!selectedStaff) return
    await supabase.from('bookings').update({
      staff_id: selectedStaff,
      status: 'assigned',
      admin_notes: assignNote,
    }).eq('id', assignModal.id)
    setAssignModal(null); setAssignNote(''); setSelectedStaff(''); load()
  }

  // ---- VERIFY staff ----
  async function verify(action) {
    await supabase.from('health_staff').update({
      is_verified: action === 'verified',
      verification_status: action,
      admin_notes: adminNote,
    }).eq('id', verifyModal.id)
    setVerifyModal(null); setAdminNote(''); load()
  }

  const verifiedStaff = data.staff.filter(s => s.is_verified && s.is_available)
  const allVerifiedStaff = data.staff.filter(s => s.is_verified)
  const pendingStaff = data.staff.filter(s => s.verification_status === 'pending')
  const pendingBooks = data.bookings.filter(b => b.status === 'pending')
  const filteredBooks = bookFilter === 'all' ? data.bookings : data.bookings.filter(b => b.status === bookFilter)

  const stats = {
    total: data.bookings.length,
    pending: data.bookings.filter(b=>b.status==='pending').length,
    assigned: data.bookings.filter(b=>b.status==='assigned').length,
    confirmed: data.bookings.filter(b=>b.status==='confirmed').length,
    completed: data.bookings.filter(b=>b.status==='completed').length,
    verifiedStaff: allVerifiedStaff.length,
    pendingStaff: pendingStaff.length,
    patients: data.patients.length,
  }

  if (loading) return <div className="loading-screen"><div className="spin" /></div>

  // ============================================================
  // OVERVIEW
  // ============================================================
  if (page === 'overview') return (
    <div>
      <div className="ph">
        <h1 className="ph-title">Admin Overview</h1>
        <p className="ph-sub">Druk Global Health Services · GMC Bhutan</p>
      </div>

      <div className="stats">
        {[
          { label:'Total Bookings',   val:stats.total,       ico:'📋', cls:'teal'   },
          { label:'Awaiting Assignment', val:stats.pending,  ico:'⏳', cls:'amber'  },
          { label:'Assigned to Staff', val:stats.assigned,   ico:'🔗', cls:'purple' },
          { label:'Confirmed Visits',  val:stats.confirmed,  ico:'✅', cls:'teal'   },
          { label:'Completed',         val:stats.completed,  ico:'🏁', cls:'blue'   },
          { label:'Verified Staff',    val:stats.verifiedStaff, ico:'👨‍⚕️', cls:'teal' },
          { label:'Staff Awaiting Verification', val:stats.pendingStaff, ico:'🔍', cls:'red' },
          { label:'Patients',          val:stats.patients,   ico:'👥', cls:'blue'   },
        ].map(s => (
          <div key={s.label} className={`stat ${s.cls}`}>
            <div className="stat-ico">{s.ico}</div>
            <div className="stat-val">{s.val}</div>
            <div className="stat-lbl">{s.label}</div>
          </div>
        ))}
      </div>

      <div className="ca" style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:20 }}>
        {/* Urgent pending bookings */}
        <div className="card">
          <div className="card-h">
            <span className="card-t">🚨 Unassigned Requests</span>
            {stats.pending > 0 && <span className="badge b-amber">{stats.pending} pending</span>}
          </div>
          <div className="tbl-wrap">
            <table>
              <thead><tr><th>Patient</th><th>Dzongkhag</th><th>Urgency</th><th></th></tr></thead>
              <tbody>
                {pendingBooks.slice(0,6).map(b => (
                  <tr key={b.id}>
                    <td><strong>{b.patient_name}</strong></td>
                    <td>{b.dzongkhag}</td>
                    <td><span className={`urg urg-${b.urgency}`}>{b.urgency}</span></td>
                    <td><button className="btn btn-primary btn-sm" onClick={() => { setAssignModal(b); setSelectedStaff(''); setAssignNote('') }}>Assign</button></td>
                  </tr>
                ))}
                {pendingBooks.length === 0 && <tr><td colSpan={4} style={{ textAlign:'center', color:'var(--t3)', padding:32 }}>All requests assigned ✓</td></tr>}
              </tbody>
            </table>
          </div>
        </div>

        {/* Staff pending verification */}
        <div className="card">
          <div className="card-h">
            <span className="card-t">🔍 Staff Awaiting Verification</span>
            {stats.pendingStaff > 0 && <span className="badge b-red">{stats.pendingStaff} pending</span>}
          </div>
          <div className="tbl-wrap">
            <table>
              <thead><tr><th>Name</th><th>Type</th><th>Phone</th><th></th></tr></thead>
              <tbody>
                {pendingStaff.slice(0,6).map(s => (
                  <tr key={s.id}>
                    <td><strong>{s.profiles?.full_name}</strong></td>
                    <td style={{ textTransform:'capitalize' }}>{s.staff_type}</td>
                    <td>{s.phone}</td>
                    <td><button className="btn btn-amber btn-sm" onClick={() => { setVerifyModal(s); setAdminNote('') }}>Review</button></td>
                  </tr>
                ))}
                {pendingStaff.length === 0 && <tr><td colSpan={4} style={{ textAlign:'center', color:'var(--t3)', padding:32 }}>No pending verifications ✓</td></tr>}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Assign Modal */}
      {assignModal && <AssignModal booking={assignModal} staff={verifiedStaff} selectedStaff={selectedStaff} setSelectedStaff={setSelectedStaff} note={assignNote} setNote={setAssignNote} onConfirm={assign} onClose={() => setAssignModal(null)} />}
      {verifyModal && <VerifyModal s={verifyModal} note={adminNote} setNote={setAdminNote} onVerify={verify} onClose={() => setVerifyModal(null)} />}
    </div>
  )

  // ============================================================
  // ALL BOOKINGS
  // ============================================================
  if (page === 'bookings') return (
    <div>
      <div className="ph">
        <h1 className="ph-title">All Bookings</h1>
        <p className="ph-sub">Every home visit request across Bhutan</p>
      </div>
      <div className="ca">
        <div style={{ display:'flex', gap:7, marginBottom:18, flexWrap:'wrap' }}>
          {['all','pending','assigned','confirmed','completed','rejected','cancelled'].map(f => (
            <button key={f} className={`btn btn-sm ${bookFilter===f?'btn-primary':'btn-secondary'}`}
              onClick={() => setBookFilter(f)} style={{ textTransform:'capitalize' }}>{f}</button>
          ))}
        </div>
        <div className="card">
          <div className="tbl-wrap">
            <table>
              <thead>
                <tr>
                  <th>Patient</th><th>Phone</th><th>Location</th><th>Date / Time</th>
                  <th>Urgency</th><th>Status</th><th>Assigned Staff</th><th>Action</th>
                </tr>
              </thead>
              <tbody>
                {filteredBooks.map(b => (
                  <tr key={b.id}>
                    <td>
                      <strong>{b.patient_name}</strong>
                      <div style={{ fontSize:11, color:'var(--t3)', maxWidth:180, overflow:'hidden', textOverflow:'ellipsis', whiteSpace:'nowrap', marginTop:2 }}>{b.symptoms}</div>
                    </td>
                    <td>{b.patient_phone}</td>
                    <td><div>{b.dzongkhag}</div><div style={{ fontSize:11, color:'var(--t3)' }}>{b.address}</div></td>
                    <td style={{ fontSize:12 }}>{new Date(b.preferred_date).toLocaleDateString()}<br /><span style={{ color:'var(--t3)' }}>{b.preferred_time}</span></td>
                    <td><span className={`urg urg-${b.urgency}`}>{b.urgency}</span></td>
                    <td><span className={`badge ${SB[b.status]}`}>● {b.status}</span></td>
                    <td style={{ fontSize:12 }}>
                      {b.health_staff?.profiles?.full_name
                        ? <span>{b.health_staff.profiles.full_name}<br /><span style={{ color:'var(--t3)', fontSize:11, textTransform:'capitalize' }}>{b.health_staff.staff_type}</span></span>
                        : <span style={{ color:'var(--t3)' }}>—</span>}
                    </td>
                    <td>
                      <div style={{ display:'flex', gap:6 }}>
                        <button className="btn btn-ghost btn-sm" onClick={() => setDetailModal(b)}>View</button>
                        {b.status === 'pending' && (
                          <button className="btn btn-primary btn-sm" onClick={() => { setAssignModal(b); setSelectedStaff(''); setAssignNote('') }}>Assign</button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
                {filteredBooks.length === 0 && <tr><td colSpan={8} style={{ textAlign:'center', color:'var(--t3)', padding:40 }}>No bookings found</td></tr>}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {assignModal && <AssignModal booking={assignModal} staff={verifiedStaff} selectedStaff={selectedStaff} setSelectedStaff={setSelectedStaff} note={assignNote} setNote={setAssignNote} onConfirm={assign} onClose={() => setAssignModal(null)} />}
      {detailModal && <DetailModal b={detailModal} onClose={() => setDetailModal(null)} />}
    </div>
  )

  // ============================================================
  // ASSIGN (dedicated tab - unassigned only)
  // ============================================================
  if (page === 'assign') return (
    <div>
      <div className="ph">
        <h1 className="ph-title">Assign Staff</h1>
        <p className="ph-sub">Review pending requests and assign verified health professionals</p>
      </div>
      <div className="ca">
        {pendingBooks.length === 0 ? (
          <div className="empty"><div className="empty-ico">🎉</div><div className="empty-t">All requests assigned!</div><div className="empty-s">No pending bookings waiting for assignment</div></div>
        ) : (
          <div style={{ display:'flex', flexDirection:'column', gap:14 }}>
            {[...pendingBooks].sort((a,b) => ({ emergency:0, urgent:1, normal:2 })[a.urgency] - ({ emergency:0, urgent:1, normal:2 })[b.urgency]).map(b => (
              <div className="bk-card" key={b.id} style={{ borderLeft:'3px solid var(--amber)' }}>
                <div className="bk-card-h">
                  <div>
                    <div className="bk-name">{b.patient_name} — {b.dzongkhag}</div>
                    <div className="bk-date">Submitted {new Date(b.created_at).toLocaleDateString()} · Preferred: {new Date(b.preferred_date).toLocaleDateString()} {b.preferred_time}</div>
                  </div>
                  <div className="bk-tags">
                    <span className={`urg urg-${b.urgency}`}>{b.urgency}</span>
                    <span className="badge b-amber">● pending</span>
                  </div>
                </div>
                <div className="bk-symp"><strong>Symptoms</strong>{b.symptoms}</div>
                <div className="bk-meta">
                  <div className="bk-meta-i"><span>📍</span><span>{b.address}{b.landmark?`, near ${b.landmark}`:''}, {b.dzongkhag}</span></div>
                  <div className="bk-meta-i"><span>📞</span><span>{b.patient_phone}</span></div>
                </div>
                <div className="bk-act">
                  <button className="btn btn-primary btn-sm" onClick={() => { setAssignModal(b); setSelectedStaff(''); setAssignNote('') }}>
                    🔗 Assign Health Professional
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {assignModal && <AssignModal booking={assignModal} staff={verifiedStaff} selectedStaff={selectedStaff} setSelectedStaff={setSelectedStaff} note={assignNote} setNote={setAssignNote} onConfirm={assign} onClose={() => setAssignModal(null)} />}
    </div>
  )

  // ============================================================
  // HEALTH STAFF
  // ============================================================
  if (page === 'staff') return (
    <div>
      <div className="ph">
        <h1 className="ph-title">Health Staff</h1>
        <p className="ph-sub">Manage and verify registered health professionals</p>
      </div>
      <div className="ca">
        <div className="card">
          <div className="tbl-wrap">
            <table>
              <thead>
                <tr><th>Name</th><th>Type</th><th>Qualification</th><th>License No.</th><th>Phone</th><th>Available</th><th>Status</th><th>Action</th></tr>
              </thead>
              <tbody>
                {data.staff.map(s => (
                  <tr key={s.id}>
                    <td><strong>{s.profiles?.full_name}</strong><div style={{ fontSize:11, color:'var(--t3)' }}>{s.profiles?.email}</div></td>
                    <td style={{ textTransform:'capitalize' }}>{s.staff_type}</td>
                    <td>{s.qualification}</td>
                    <td style={{ fontSize:12 }}>{s.license_number}</td>
                    <td>{s.phone}</td>
                    <td><span className={`badge ${s.is_available?'b-teal':'b-grey'}`}>{s.is_available?'Yes':'No'}</span></td>
                    <td><span className={`badge ${VB[s.verification_status]}`}>{s.verification_status}</span></td>
                    <td><button className="btn btn-secondary btn-sm" onClick={() => { setVerifyModal(s); setAdminNote(s.admin_notes||'') }}>Review</button></td>
                  </tr>
                ))}
                {data.staff.length === 0 && <tr><td colSpan={8} style={{ textAlign:'center', color:'var(--t3)', padding:40 }}>No staff registered yet</td></tr>}
              </tbody>
            </table>
          </div>
        </div>
      </div>
      {verifyModal && <VerifyModal s={verifyModal} note={adminNote} setNote={setAdminNote} onVerify={verify} onClose={() => setVerifyModal(null)} />}
    </div>
  )

  // ============================================================
  // PATIENTS
  // ============================================================
  if (page === 'patients') return (
    <div>
      <div className="ph">
        <h1 className="ph-title">Patients</h1>
        <p className="ph-sub">All registered patient accounts</p>
      </div>
      <div className="ca">
        <div className="card">
          <div className="tbl-wrap">
            <table>
              <thead><tr><th>Name</th><th>Email</th><th>Phone</th><th>Joined</th><th>Total Bookings</th></tr></thead>
              <tbody>
                {data.patients.map(p => (
                  <tr key={p.id}>
                    <td><strong>{p.full_name}</strong></td>
                    <td style={{ fontSize:13 }}>{p.email}</td>
                    <td>{p.phone||'—'}</td>
                    <td style={{ fontSize:12 }}>{new Date(p.created_at).toLocaleDateString()}</td>
                    <td><span className="badge b-blue">{data.bookings.filter(b=>b.patient_id===p.id).length}</span></td>
                  </tr>
                ))}
                {data.patients.length === 0 && <tr><td colSpan={5} style={{ textAlign:'center', color:'var(--t3)', padding:40 }}>No patients registered yet</td></tr>}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  )

  return null
}

// ============================================================
// ASSIGN MODAL
// ============================================================
function AssignModal({ booking, staff, selectedStaff, setSelectedStaff, note, setNote, onConfirm, onClose }) {
  return (
    <div className="overlay" onClick={onClose}>
      <div className="modal" onClick={e => e.stopPropagation()} style={{ maxWidth:520 }}>
        <div className="modal-h">
          <h3 className="modal-t">🔗 Assign Health Professional</h3>
          <button className="modal-x" onClick={onClose}>×</button>
        </div>

        <div style={{ background:'var(--bg2)', borderRadius:'var(--rs)', padding:'12px 14px', marginBottom:18 }}>
          <div style={{ fontSize:14, fontWeight:700, color:'var(--t1)', marginBottom:6 }}>{booking.patient_name} — {booking.dzongkhag}</div>
          <div style={{ fontSize:12.5, color:'var(--t2)', marginBottom:4 }}><strong style={{ color:'var(--t3)' }}>Symptoms:</strong> {booking.symptoms}</div>
          <div style={{ fontSize:12.5, color:'var(--t2)' }}><strong style={{ color:'var(--t3)' }}>Address:</strong> {booking.address}{booking.landmark?`, near ${booking.landmark}`:''}</div>
          <div style={{ fontSize:12.5, color:'var(--t2)' }}><strong style={{ color:'var(--t3)' }}>Preferred:</strong> {new Date(booking.preferred_date).toLocaleDateString()} · {booking.preferred_time}</div>
        </div>

        <div className="fg" style={{ marginBottom:14 }}>
          <label className="flbl">Assign to Health Professional</label>
          {staff.length === 0 ? (
            <div className="alert alert-err">⚠ No verified & available health staff at the moment. Verify staff first.</div>
          ) : (
            <select className="fsel" value={selectedStaff} onChange={e => setSelectedStaff(e.target.value)}>
              <option value="">— Select a health professional —</option>
              {staff.map(s => (
                <option key={s.id} value={s.id}>
                  {s.profiles?.full_name} · {s.staff_type} · {s.qualification}{s.specialization ? ` (${s.specialization})` : ''}
                </option>
              ))}
            </select>
          )}
        </div>

        <div className="fg">
          <label className="flbl">Note to staff (optional)</label>
          <textarea className="ftxt" value={note} onChange={e => setNote(e.target.value)} style={{ minHeight:75 }}
            placeholder="Any special instructions or context for the health professional..." />
        </div>

        <div className="modal-act">
          <button className="btn btn-secondary" onClick={onClose}>Cancel</button>
          <button className="btn btn-primary" onClick={onConfirm} disabled={!selectedStaff}>
            ✓ Assign & Notify
          </button>
        </div>
      </div>
    </div>
  )
}

// ============================================================
// VERIFY MODAL
// ============================================================
function VerifyModal({ s, note, setNote, onVerify, onClose }) {
  return (
    <div className="overlay" onClick={onClose}>
      <div className="modal" onClick={e => e.stopPropagation()} style={{ maxWidth:460 }}>
        <div className="modal-h">
          <h3 className="modal-t">👨‍⚕️ Verify Staff Member</h3>
          <button className="modal-x" onClick={onClose}>×</button>
        </div>

        <div style={{ display:'flex', flexDirection:'column', gap:9, marginBottom:18 }}>
          {[
            ['Name', s.profiles?.full_name], ['Email', s.profiles?.email],
            ['Type', s.staff_type], ['Qualification', s.qualification],
            ['Specialization', s.specialization||'—'], ['License No.', s.license_number],
            ['Phone', s.phone], ['Experience', `${s.years_experience} years`],
            ['Current Status', s.verification_status],
          ].map(([k,v]) => (
            <div key={k} style={{ display:'flex', justifyContent:'space-between', padding:'7px 0', borderBottom:'1px solid var(--border)', fontSize:13.5 }}>
              <span style={{ color:'var(--t2)', fontWeight:600 }}>{k}</span>
              <span style={{ color:'var(--t1)', textTransform:'capitalize' }}>{v}</span>
            </div>
          ))}
        </div>

        <div className="alert alert-info" style={{ marginBottom:14 }}>
          📞 Call <strong>{s.phone}</strong> to verify this staff member's credentials before approving.
        </div>

        <div className="fg">
          <label className="flbl">Admin Note (optional)</label>
          <textarea className="ftxt" value={note} onChange={e => setNote(e.target.value)} style={{ minHeight:70 }}
            placeholder="Notes about verification call or decision..." />
        </div>

        <div className="modal-act">
          <button className="btn btn-secondary" onClick={onClose}>Close</button>
          <button className="btn btn-danger"    onClick={() => onVerify('rejected')}>Reject</button>
          <button className="btn btn-primary"   onClick={() => onVerify('verified')}>✓ Verify & Approve</button>
        </div>
      </div>
    </div>
  )
}

// ============================================================
// DETAIL MODAL
// ============================================================
function DetailModal({ b, onClose }) {
  return (
    <div className="overlay" onClick={onClose}>
      <div className="modal" onClick={e => e.stopPropagation()}>
        <div className="modal-h">
          <h3 className="modal-t">Booking Details</h3>
          <button className="modal-x" onClick={onClose}>×</button>
        </div>
        {[
          ['Patient', b.patient_name], ['Phone', b.patient_phone],
          ['Dzongkhag', b.dzongkhag], ['Address', b.address],
          ['Landmark', b.landmark||'—'], ['Symptoms', b.symptoms],
          ['Preferred Date', new Date(b.preferred_date).toLocaleDateString()],
          ['Preferred Time', b.preferred_time], ['Urgency', b.urgency], ['Status', b.status],
          ['Admin Note', b.admin_notes||'—'], ['Staff Note', b.staff_notes||'—'],
        ].map(([k,v]) => (
          <div key={k} style={{ display:'flex', gap:12, padding:'8px 0', borderBottom:'1px solid var(--border)', fontSize:13.5 }}>
            <span style={{ color:'var(--t2)', fontWeight:600, minWidth:120, flexShrink:0 }}>{k}</span>
            <span style={{ color:'var(--t1)' }}>{v}</span>
          </div>
        ))}
        <div className="modal-act">
          <button className="btn btn-secondary" onClick={onClose}>Close</button>
        </div>
      </div>
    </div>
  )
}

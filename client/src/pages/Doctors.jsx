import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../api';
import { Alert, Field, Loading, Table, formData, useLoad } from '../components/ui.jsx';

const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

function Booking({ doctor, onClose }) {
  const [date, setDate] = useState('');
  const [slots, setSlots] = useState([]);
  const [error, setError] = useState('');
  const navigate = useNavigate();
  const loadSlots = (d) => api(`/doctors/${doctor._id}/slots?date=${d}`).then(setSlots).catch((e) => setError(e.message));
  useEffect(() => { setSlots([]); if (date) loadSlots(date); }, [date]);

  const submit = async (e) => {
    const body = formData(e);
    try {
      await api('/appointments', 'POST', { ...body, doctorId: doctor._id });
      navigate('/appointments');
    } catch (err) { setError(err.message); loadSlots(date); }
  };

  return (
    <div className="card border-primary mb-4">
      <form className="card-body row g-3" onSubmit={submit}>
        <h2 className="h5">Book with {doctor.userId.name}</h2>
        <Alert text={error} />
        <Field label="Date" name="appointmentDate" type="date" required value={date}
          onChange={(e) => { setDate(e.target.value); setError(''); }} />
        <Field label={date && !slots.length ? 'Time (no free slots on this day)' : 'Time'} name="appointmentTime" options={slots} required />
        <Field className="col-12" label="Reason for visit" name="reason" required maxLength={300} />
        <div className="col-12 d-flex gap-2">
          <button className="btn btn-primary">Confirm booking</button>
          <button type="button" className="btn btn-outline-secondary" onClick={onClose}>Close</button>
        </div>
      </form>
    </div>
  );
}

const Profile = ({ d }) => (
  <>
    <p className="mb-1 text-primary">{d.specialization} · {d.department}</p>
    <p className="mb-1">Consultation fee: ₹{d.fees}</p>
    <p className="small text-muted">{d.availableDays.join(', ')} · {d.startTime}–{d.endTime}</p>
  </>
);

export function Doctors() {
  const { data, error } = useLoad('/doctors');
  const [selected, setSelected] = useState(null);
  const [search, setSearch] = useState('');
  if (!data) return <Loading error={error} />;
  const list = data.filter((d) => `${d.userId.name} ${d.department} ${d.specialization}`.toLowerCase().includes(search.toLowerCase()));
  return (
    <>
      <h1 className="h3 mb-3">Our doctors</h1>
      <input className="form-control mb-3" placeholder="Search by name or department" value={search} onChange={(e) => setSearch(e.target.value)} />
      {selected && <Booking key={selected._id} doctor={selected} onClose={() => setSelected(null)} />}
      <div className="row g-3">
        {list.map((d) => (
          <div className="col-md-4" key={d._id}>
            <div className="card h-100"><div className="card-body">
              <h2 className="h5">{d.userId.name}</h2>
              <Profile d={d} />
              <button className="btn btn-primary btn-sm" onClick={() => { setSelected(d); window.scrollTo(0, 0); }}>Book appointment</button>
            </div></div>
          </div>
        ))}
        {!list.length && <p className="text-muted">No doctors found.</p>}
      </div>
    </>
  );
}

function DoctorForm({ doctor, onDone }) {
  const [error, setError] = useState('');
  const submit = async (e) => {
    const body = formData(e);
    body.availableDays = new FormData(e.target).getAll('availableDays');
    try {
      await api(doctor._id ? `/doctors/${doctor._id}` : '/doctors', doctor._id ? 'PUT' : 'POST', body);
      onDone(true);
    } catch (err) { setError(err.message); }
  };
  const days = doctor.availableDays || DAYS.slice(0, 6);
  return (
    <div className="card mb-4">
      <form className="card-body row g-3" onSubmit={submit}>
        <h2 className="h5">{doctor._id ? 'Edit doctor' : 'Add doctor'}</h2>
        <Alert text={error} />
        <Field label="Name" name="name" required defaultValue={doctor.userId?.name} />
        <Field label="Email" name="email" type="email" required defaultValue={doctor.userId?.email} />
        {!doctor._id && <Field label="Password (8+ characters)" name="password" type="password" minLength={8} required autoComplete="new-password" />}
        <Field label="Phone" name="phone" defaultValue={doctor.phone} />
        <Field label="Department" name="department" required defaultValue={doctor.department} />
        <Field label="Specialization" name="specialization" required defaultValue={doctor.specialization} />
        <Field className="col-md-4" label="Fee (₹)" name="fees" type="number" min="0" required defaultValue={doctor.fees} />
        <Field className="col-md-4" label="Starts at" name="startTime" type="time" required defaultValue={doctor.startTime || '10:00'} />
        <Field className="col-md-4" label="Ends at" name="endTime" type="time" required defaultValue={doctor.endTime || '17:00'} />
        <fieldset className="col-12">
          <legend className="form-label fs-6">Available days</legend>
          {DAYS.map((d) => (
            <label key={d} className="form-check form-check-inline">
              <input className="form-check-input" type="checkbox" name="availableDays" value={d} defaultChecked={days.includes(d)} /> {d}
            </label>
          ))}
        </fieldset>
        <div className="col-12 d-flex gap-2">
          <button className="btn btn-primary">Save</button>
          <button type="button" className="btn btn-outline-secondary" onClick={() => onDone(false)}>Cancel</button>
        </div>
      </form>
    </div>
  );
}

export function ManageDoctors() {
  const { data, error, reload } = useLoad('/doctors');
  const [editing, setEditing] = useState(null);
  const [problem, setProblem] = useState('');
  if (!data) return <Loading error={error} />;
  const toggle = async (d) => {
    if (d.userId.active && !window.confirm(`Deactivate ${d.userId.name}? Upcoming appointments will be cancelled.`)) return;
    try { await api(`/doctors/${d._id}/active`, 'PATCH', { active: !d.userId.active }); reload(); }
    catch (e) { setProblem(e.message); }
  };
  return (
    <>
      <div className="d-flex justify-content-between mb-3">
        <h1 className="h3">Manage doctors</h1>
        <button className="btn btn-primary" onClick={() => setEditing({})}>+ Add doctor</button>
      </div>
      <Alert text={problem} />
      {editing && <DoctorForm key={editing._id || 'new'} doctor={editing} onDone={(saved) => { setEditing(null); if (saved) reload(); }} />}
      <Table head={['Name', 'Department', 'Specialization', 'Fee', 'Availability', 'Status', 'Actions']} empty="No doctors yet">
        {data.map((d) => (
          <tr key={d._id}>
            <td>{d.userId.name}<div className="small text-muted">{d.userId.email}</div></td>
            <td>{d.department}</td>
            <td>{d.specialization}</td>
            <td>₹{d.fees}</td>
            <td className="small">{d.availableDays.join(', ')}<br />{d.startTime}–{d.endTime}</td>
            <td><span className={`badge text-bg-${d.userId.active ? 'success' : 'secondary'}`}>{d.userId.active ? 'active' : 'inactive'}</span></td>
            <td className="text-nowrap">
              <button className="btn btn-sm btn-outline-primary me-2" onClick={() => setEditing(d)}>Edit</button>
              <button className="btn btn-sm btn-outline-secondary" onClick={() => toggle(d)}>{d.userId.active ? 'Deactivate' : 'Activate'}</button>
            </td>
          </tr>
        ))}
      </Table>
    </>
  );
}

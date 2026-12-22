import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { api } from '../api';
import { Alert, Field, Loading, Table, formData, useLoad } from '../components/ui.jsx';

function PatientForm({ patient, path, onSaved }) {
  const [message, setMessage] = useState({});
  const submit = async (e) => {
    const body = formData(e);
    try {
      await api(path, 'PUT', body);
      setMessage({ type: 'success', text: 'Profile saved' });
      onSaved();
    } catch (err) { setMessage({ text: err.message }); }
  };
  return (
    <form className="card card-body row g-3 mx-0 mb-4" onSubmit={submit}>
      <Alert {...message} />
      <Field label="Name" name="name" required defaultValue={patient.userId.name} />
      <Field label="Email (cannot be changed)" value={patient.userId.email} disabled />
      <Field label="Phone" name="phone" required defaultValue={patient.phone} />
      <Field label="Date of birth" name="dateOfBirth" type="date" required defaultValue={patient.dateOfBirth.slice(0, 10)} />
      <Field label="Gender" name="gender" options={['Male', 'Female', 'Other']} required defaultValue={patient.gender} />
      <Field label="Address" name="address" defaultValue={patient.address} />
      <div className="col-12"><button className="btn btn-primary">Save</button></div>
    </form>
  );
}

export function Profile() {
  const { data, error, reload } = useLoad('/patients/me');
  if (!data) return <Loading error={error} />;
  return <><h1 className="h3 mb-3">My profile</h1><PatientForm patient={data} path="/patients/me" onSaved={reload} /></>;
}

export function Patients() {
  const { data, error, reload } = useLoad('/patients');
  const [problem, setProblem] = useState('');
  if (!data) return <Loading error={error} />;
  const toggle = async (p) => {
    if (p.userId.active && !window.confirm(`Deactivate ${p.userId.name}?`)) return;
    try { await api(`/patients/${p._id}/active`, 'PATCH', { active: !p.userId.active }); reload(); }
    catch (e) { setProblem(e.message); }
  };
  return (
    <>
      <h1 className="h3 mb-3">Patients</h1>
      <Alert text={problem} />
      <Table head={['Name', 'Phone', 'Gender', 'Date of birth', 'Status', 'Actions']} empty="No patients yet">
        {data.map((p) => (
          <tr key={p._id}>
            <td>{p.userId.name}<div className="small text-muted">{p.userId.email}</div></td>
            <td>{p.phone}</td>
            <td>{p.gender}</td>
            <td>{p.dateOfBirth.slice(0, 10)}</td>
            <td><span className={`badge text-bg-${p.userId.active ? 'success' : 'secondary'}`}>{p.userId.active ? 'active' : 'inactive'}</span></td>
            <td className="text-nowrap">
              <Link className="btn btn-sm btn-outline-primary me-2" to={`/patients/${p._id}`}>View / Edit</Link>
              <button className="btn btn-sm btn-outline-secondary" onClick={() => toggle(p)}>{p.userId.active ? 'Deactivate' : 'Activate'}</button>
            </td>
          </tr>
        ))}
      </Table>
    </>
  );
}

export function PatientDetail() {
  const { id } = useParams();
  const { data, error, reload } = useLoad(`/patients/${id}`);
  // Only the admin may edit; the server enforces this too.
  const me = useLoad('/auth/me').data;
  if (!data || !me) return <Loading error={error} />;
  const { patient, history } = data;
  return (
    <>
      <h1 className="h3 mb-3">{patient.userId.name}</h1>
      {me.user.role === 'admin' ? <PatientForm patient={patient} path={`/patients/${id}`} onSaved={reload} /> : (
        <div className="card card-body mb-4">
          {patient.gender}, born {patient.dateOfBirth.slice(0, 10)} · {patient.phone} · {patient.address || 'No address'}
        </div>
      )}
      <h2 className="h5">Consultation history</h2>
      <Table head={['Date', 'Doctor', 'Diagnosis', 'Prescription (demo)']} empty="No consultations yet">
        {history.map((c) => (
          <tr key={c._id}>
            <td>{c.appointmentId.appointmentDate}</td>
            <td>{c.doctorId.userId.name}</td>
            <td>{c.diagnosis}</td>
            <td>{c.prescription || '—'}</td>
          </tr>
        ))}
      </Table>
    </>
  );
}

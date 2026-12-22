import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { api } from '../api';
import { Alert, Field, Loading, Status, Table, formData, useLoad } from '../components/ui.jsx';

function Actions({ a, user, reload, onError }) {
  const change = async (status) => {
    if (status !== 'approved' && !window.confirm(`Mark this appointment as ${status}?`)) return;
    try { await api(`/appointments/${a._id}/status`, 'PATCH', { status }); reload(); }
    catch (e) { onError(e.message); }
  };
  const staff = user.role !== 'patient';
  return (
    <div className="d-flex gap-2 flex-wrap">
      <Link className="btn btn-sm btn-outline-primary" to={`/appointments/${a._id}`}>View</Link>
      {staff && a.status === 'pending' && <>
        <button className="btn btn-sm btn-success" onClick={() => change('approved')}>Approve</button>
        <button className="btn btn-sm btn-outline-danger" onClick={() => change('rejected')}>Reject</button>
      </>}
      {user.role !== 'doctor' && ['pending', 'approved'].includes(a.status) &&
        <button className="btn btn-sm btn-outline-secondary" onClick={() => change('cancelled')}>Cancel</button>}
    </div>
  );
}

export function Appointments({ user }) {
  const [status, setStatus] = useState('');
  const [problem, setProblem] = useState('');
  const { data, error, reload } = useLoad(`/appointments?status=${status}`);
  if (!data) return <Loading error={error} />;
  return (
    <>
      <div className="d-flex justify-content-between mb-3">
        <h1 className="h3">{user.role === 'admin' ? 'All appointments' : 'My appointments'}</h1>
        <select className="form-select w-auto" aria-label="Filter by status" value={status} onChange={(e) => setStatus(e.target.value)}>
          <option value="">All statuses</option>
          {['pending', 'approved', 'completed', 'rejected', 'cancelled'].map((s) => <option key={s}>{s}</option>)}
        </select>
      </div>
      <Alert text={problem || error} />
      <Table head={['Date', 'Time', 'Patient', 'Doctor', 'Reason', 'Status', 'Actions']} empty="No appointments found">
        {data.map((a) => (
          <tr key={a._id}>
            <td className="text-nowrap">{a.appointmentDate}</td>
            <td className="text-nowrap">{a.appointmentTime}</td>
            <td>{a.patientId.userId.name}</td>
            <td>{a.doctorId.userId.name}</td>
            <td>{a.reason}</td>
            <td><Status value={a.status} /></td>
            <td><Actions a={a} user={user} reload={reload} onError={setProblem} /></td>
          </tr>
        ))}
      </Table>
    </>
  );
}

export function AppointmentDetail({ user }) {
  const { id } = useParams();
  const { data, error, reload } = useLoad(`/appointments/${id}`);
  const [message, setMessage] = useState({});
  if (!data) return <Loading error={error} />;
  const { appointment: a, consultation: c } = data;

  const save = async (e) => {
    const body = formData(e);
    try {
      await api(`/appointments/${id}/consultation`, 'PUT', body);
      setMessage({ type: 'success', text: 'Consultation saved' });
      reload();
    } catch (err) { setMessage({ text: err.message }); }
  };

  return (
    <>
      <h1 className="h3 mb-3">Appointment details</h1>
      <div className="card mb-4"><div className="card-body">
        <p className="mb-1"><b>Patient:</b> {a.patientId.userId.name} ({a.patientId.gender}, born {a.patientId.dateOfBirth.slice(0, 10)})</p>
        <p className="mb-1"><b>Contact:</b> {a.patientId.phone} · {a.patientId.userId.email}</p>
        <p className="mb-1"><b>Doctor:</b> {a.doctorId.userId.name}, {a.doctorId.specialization}</p>
        <p className="mb-1"><b>When:</b> {a.appointmentDate}, {a.appointmentTime}</p>
        <p className="mb-2"><b>Reason:</b> {a.reason}</p>
        <Status value={a.status} />
        {user.role === 'doctor' && !['rejected', 'cancelled'].includes(a.status) &&
          <Link className="ms-3" to={`/patients/${a.patientId._id}`}>Patient history</Link>}
      </div></div>

      <Alert {...message} />
      {user.role === 'doctor' && ['approved', 'completed'].includes(a.status) ? (
        <form className="card card-body row g-3 mx-0" onSubmit={save}>
          <h2 className="h5">Consultation</h2>
          <Field className="col-12" label="Consultation notes" name="notes" as="textarea" rows="3" required defaultValue={c?.notes} />
          <Field className="col-12" label="Diagnosis" name="diagnosis" required defaultValue={c?.diagnosis} />
          <Field className="col-12" label="Prescription (demo only)" name="prescription" as="textarea" rows="3" defaultValue={c?.prescription} />
          <div className="col-12"><button className="btn btn-primary">Save and mark completed</button></div>
        </form>
      ) : c && (
        <div className="card card-body">
          <h2 className="h5">Consultation</h2>
          <p><b>Notes:</b> {c.notes}</p>
          <p><b>Diagnosis:</b> {c.diagnosis}</p>
          <p className="mb-0"><b>Prescription (demo only):</b> {c.prescription || '—'}</p>
        </div>
      )}
    </>
  );
}

import { Loading, Status, Table, useLoad } from '../components/ui.jsx';

export default function Dashboard() {
  const { data, error } = useLoad('/dashboard');
  if (!data) return <Loading error={error} />;
  const cards = [
    ['Registered patients', data.patients, 'primary'], ['Doctors', data.doctors, 'info'],
    ['Appointments', data.appointments, 'dark'], ['Pending', data.pending, 'warning'], ['Completed', data.completed, 'success']
  ];
  return (
    <>
      <h1 className="h3 mb-3">Admin dashboard</h1>
      <div className="row row-cols-2 row-cols-md-5 g-3 mb-4">
        {cards.map(([label, value, color]) => (
          <div className="col" key={label}>
            <div className={`card h-100 border-${color} border-2`}><div className="card-body">
              <div className="display-6">{value}</div><div className="text-muted">{label}</div>
            </div></div>
          </div>
        ))}
      </div>
      <h2 className="h5">Recent appointments</h2>
      <Table head={['Patient', 'Doctor', 'Date', 'Time', 'Status']} empty="No appointments yet">
        {data.recent.map((a) => (
          <tr key={a._id}>
            <td>{a.patientId.userId.name}</td><td>{a.doctorId.userId.name}</td>
            <td>{a.appointmentDate}</td><td>{a.appointmentTime}</td><td><Status value={a.status} /></td>
          </tr>
        ))}
      </Table>
    </>
  );
}

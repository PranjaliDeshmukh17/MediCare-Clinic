import { useEffect, useState } from 'react';
import { Link, NavLink, Navigate, Route, Routes, useNavigate } from 'react-router-dom';
import { api } from './api';
import { Loading } from './components/ui.jsx';
import { Login, Register } from './pages/Auth.jsx';
import { Doctors, ManageDoctors } from './pages/Doctors.jsx';
import { Appointments, AppointmentDetail } from './pages/Appointments.jsx';
import { Profile, Patients, PatientDetail } from './pages/Patients.jsx';
import Dashboard from './pages/Dashboard.jsx';

const MENU = {
  admin: [['/dashboard', 'Dashboard'], ['/manage-doctors', 'Doctors'], ['/patients', 'Patients'], ['/appointments', 'Appointments']],
  doctor: [['/appointments', 'My appointments']],
  patient: [['/doctors', 'Find a doctor'], ['/appointments', 'My appointments'], ['/profile', 'My profile']]
};

export default function App() {
  const [user, setUser] = useState(null);
  const [ready, setReady] = useState(!localStorage.getItem('token'));
  const navigate = useNavigate();

  useEffect(() => {
    if (ready) return;
    api('/auth/me').then((d) => setUser(d.user)).catch(() => {}).finally(() => setReady(true));
  }, [ready]);

  const login = ({ token, user }) => {
    localStorage.setItem('token', token);
    setUser(user);
    navigate(MENU[user.role][0][0]);
  };
  const logout = () => {
    localStorage.removeItem('token');
    setUser(null);
    navigate('/login');
  };

  if (!ready) return <Loading />;
  const home = user ? MENU[user.role][0][0] : '/login';
  // Protected route: needs a login and the right role.
  const guard = (element, ...roles) =>
    !user ? <Navigate to="/login" replace /> : roles.includes(user.role) ? element : <Navigate to={home} replace />;

  return (
    <>
      <nav className="navbar navbar-dark bg-primary mb-4">
        <div className="container gap-2">
          <Link className="navbar-brand fw-bold" to={home}>✚ MediCare</Link>
          {user && (
            <>
              <div className="nav nav-pills me-auto">
                {MENU[user.role].map(([to, label]) => (
                  <NavLink key={to} to={to} className={({ isActive }) => `nav-link text-white ${isActive ? 'bg-white bg-opacity-25' : ''}`}>{label}</NavLink>
                ))}
              </div>
              <span className="navbar-text text-white">{user.name} ({user.role})</span>
              <button className="btn btn-outline-light btn-sm" onClick={logout}>Logout</button>
            </>
          )}
        </div>
      </nav>
      <main className="container pb-5">
        <Routes>
          <Route path="/login" element={user ? <Navigate to={home} replace /> : <Login onLogin={login} />} />
          <Route path="/register" element={user ? <Navigate to={home} replace /> : <Register onLogin={login} />} />
          <Route path="/dashboard" element={guard(<Dashboard />, 'admin')} />
          <Route path="/manage-doctors" element={guard(<ManageDoctors />, 'admin')} />
          <Route path="/patients" element={guard(<Patients />, 'admin')} />
          <Route path="/patients/:id" element={guard(<PatientDetail />, 'admin', 'doctor')} />
          <Route path="/doctors" element={guard(<Doctors />, 'patient')} />
          <Route path="/profile" element={guard(<Profile />, 'patient')} />
          <Route path="/appointments" element={guard(<Appointments user={user} />, 'admin', 'doctor', 'patient')} />
          <Route path="/appointments/:id" element={guard(<AppointmentDetail user={user} />, 'admin', 'doctor', 'patient')} />
          <Route path="*" element={<Navigate to={home} replace />} />
        </Routes>
      </main>
    </>
  );
}

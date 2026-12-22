import { useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api';
import { Alert, Field, formData } from '../components/ui.jsx';

function AuthForm({ title, path, onLogin, children, footer }) {
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const submit = async (e) => {
    const body = formData(e);
    setBusy(true);
    try { onLogin(await api(path, 'POST', body)); }
    catch (err) { setError(err.message); setBusy(false); }
  };
  return (
    <div className="card shadow-sm mx-auto" style={{ maxWidth: 640 }}>
      <form className="card-body p-4 row g-3" onSubmit={submit}>
        <h1 className="h4">{title}</h1>
        <Alert text={error} />
        {children}
        <div className="col-12"><button className="btn btn-primary w-100" disabled={busy}>{title}</button></div>
        <div className="col-12 text-center">{footer}</div>
      </form>
    </div>
  );
}

export const Login = ({ onLogin }) => (
  <AuthForm title="Login" path="/auth/login" onLogin={onLogin}
    footer={<>New patient? <Link to="/register">Register here</Link></>}>
    <Field className="col-12" label="Email" name="email" type="email" required autoComplete="email" />
    <Field className="col-12" label="Password" name="password" type="password" required autoComplete="current-password" />
  </AuthForm>
);

export const Register = ({ onLogin }) => (
  <AuthForm title="Register" path="/auth/register" onLogin={onLogin}
    footer={<>Already registered? <Link to="/login">Login</Link></>}>
    <Field label="Full name" name="name" required />
    <Field label="Email" name="email" type="email" required />
    <Field label="Password (8+ characters)" name="password" type="password" minLength={8} required />
    <Field label="Phone" name="phone" type="tel" required />
    <Field label="Date of birth" name="dateOfBirth" type="date" required />
    <Field label="Gender" name="gender" options={['Male', 'Female', 'Other']} required />
    <Field className="col-12" label="Address" name="address" />
  </AuthForm>
);

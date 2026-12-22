import { useCallback, useEffect, useState } from 'react';
import { api } from '../api';

// Loads data from the API and lets a page reload it after changes.
export function useLoad(path) {
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const reload = useCallback(() => {
    api(path).then((d) => { setData(d); setError(''); }).catch((e) => setError(e.message));
  }, [path]);
  useEffect(() => { reload(); }, [reload]);
  return { data, error, reload };
}

export const Alert = ({ text, type = 'danger' }) =>
  text ? <div className={`alert alert-${type}`} role="alert">{text}</div> : null;

export const Loading = ({ error }) =>
  error ? <Alert text={error} /> : <div className="text-center py-5"><div className="spinner-border text-primary" role="status" /></div>;

export function Field({ label, as = 'input', options, className = 'col-md-6', ...props }) {
  const Tag = options ? 'select' : as;
  return (
    <div className={className}>
      <label className="form-label w-100">{label}
        <Tag className={options ? 'form-select mt-1' : 'form-control mt-1'} {...props}>
          {options && [<option key="" value="">Select…</option>,
            ...options.map((o) => <option key={o.value ?? o} value={o.value ?? o}>{o.label ?? o}</option>)]}
        </Tag>
      </label>
    </div>
  );
}

const COLORS = { pending: 'warning', approved: 'primary', completed: 'success', rejected: 'danger', cancelled: 'secondary' };
export const Status = ({ value }) => <span className={`badge text-bg-${COLORS[value]}`}>{value}</span>;

export const Table = ({ head, children, empty }) => (
  <div className="table-responsive bg-white border rounded">
    <table className="table table-hover align-middle mb-0">
      <thead><tr>{head.map((h) => <th key={h}>{h}</th>)}</tr></thead>
      <tbody>{children.length ? children : <tr><td colSpan={head.length} className="text-center text-muted py-4">{empty}</td></tr>}</tbody>
    </table>
  </div>
);

// Reads all named inputs of a submitted form.
export const formData = (event) => {
  event.preventDefault();
  return Object.fromEntries(new FormData(event.target));
};

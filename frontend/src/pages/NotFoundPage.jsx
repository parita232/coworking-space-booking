import { Link } from 'react-router-dom';

export default function NotFoundPage() {
  return (
    <div className="container page auth-page">
      <div className="card auth-card" style={{ textAlign: 'center' }}>
        <h1>404</h1>
        <p className="hint">Page not found</p>
        <Link to="/" className="btn btn-primary">Go to Home</Link>
      </div>
    </div>
  );
}

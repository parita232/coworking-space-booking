// Reusable alert box for errors and success messages

export default function Alert({ type = 'error', message, errors = [] }) {
  if (!message && errors.length === 0) return null;

  return (
    <div className={`alert alert-${type}`}>
      {message && <p>{message}</p>}
      {errors.length > 0 && (
        <ul className="error-list">
          {errors.map((err) => (
            <li key={err.field}>{err.message}</li>
          ))}
        </ul>
      )}
    </div>
  );
}

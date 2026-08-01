import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { cancelBooking, getMyBookings } from '../api/api';
import Loading from '../components/Loading';
import { formatDateTime, STATUS_COLORS } from '../utils/format';

export default function MyBookingsPage() {
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [statusFilter, setStatusFilter] = useState('');

  const loadBookings = async () => {
    setLoading(true);
    setError('');
    try {
      const params = statusFilter ? { status: statusFilter } : {};
      const json = await getMyBookings(params);
      setBookings(json.data.bookings);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadBookings();
  }, [statusFilter]);

  const handleCancel = async (id) => {
    if (!window.confirm('Cancel this booking?')) return;
    try {
      await cancelBooking(id);
      loadBookings();
    } catch (err) {
      setError(err.message);
    }
  };

  const canCancel = (booking) => {
    const isFuture = new Date(booking.startTime) > new Date();
    return isFuture && ['pending', 'approved'].includes(booking.status);
  };

  return (
    <div className="container page">
      <header className="page-header">
        <h1>My Bookings</h1>
        <p>View and manage your booking requests</p>
      </header>

      <div className="filter-bar">
        <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
          <option value="">All statuses</option>
          <option value="pending">Pending</option>
          <option value="approved">Approved</option>
          <option value="rejected">Rejected</option>
          <option value="cancelled">Cancelled</option>
        </select>
      </div>

      {error && <div className="alert alert-error">{error}</div>}

      {loading ? (
        <Loading />
      ) : bookings.length === 0 ? (
        <p className="empty">
          No bookings yet. <Link to="/">Browse spaces</Link> to make one.
        </p>
      ) : (
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Space</th>
                <th>Start</th>
                <th>End</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {bookings.map((b) => (
                <tr key={b._id}>
                  <td>{b.space?.name || 'Unknown'}</td>
                  <td>{formatDateTime(b.startTime)}</td>
                  <td>{formatDateTime(b.endTime)}</td>
                  <td>
                    <span className="status-badge" style={{ background: STATUS_COLORS[b.status] }}>
                      {b.status}
                    </span>
                  </td>
                  <td>
                    {canCancel(b) && (
                      <button type="button" className="btn btn-danger btn-sm" onClick={() => handleCancel(b._id)}>
                        Cancel
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

import { useEffect, useState } from 'react';
import { getAllBookings, reviewBooking } from '../../api/api';
import Loading from '../../components/Loading';
import { formatDateTime, STATUS_COLORS } from '../../utils/format';

export default function AdminBookingsPage() {
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [statusFilter, setStatusFilter] = useState('pending');

  const loadBookings = async () => {
    setLoading(true);
    setError('');
    try {
      const params = statusFilter ? { status: statusFilter } : {};
      const json = await getAllBookings(params);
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

  const handleReview = async (id, action) => {
    let rejectionReason = '';
    if (action === 'reject') {
      rejectionReason = window.prompt('Rejection reason (required):') || '';
      if (!rejectionReason.trim()) {
        setError('Rejection reason is required');
        return;
      }
    }
    try {
      await reviewBooking(id, action, rejectionReason);
      loadBookings();
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <div className="container page">
      <header className="page-header">
        <h1>All Bookings</h1>
        <p>Review and manage booking requests</p>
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
        <p className="empty">No bookings found.</p>
      ) : (
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Member</th>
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
                  <td>{b.user?.name || b.user?.email}</td>
                  <td>{b.space?.name}</td>
                  <td>{formatDateTime(b.startTime)}</td>
                  <td>{formatDateTime(b.endTime)}</td>
                  <td>
                    <span className="status-badge" style={{ background: STATUS_COLORS[b.status] }}>
                      {b.status}
                    </span>
                  </td>
                  <td className="actions">
                    {b.status === 'pending' && (
                      <>
                        <button type="button" className="btn btn-primary btn-sm" onClick={() => handleReview(b._id, 'approve')}>
                          Approve
                        </button>
                        <button type="button" className="btn btn-danger btn-sm" onClick={() => handleReview(b._id, 'reject')}>
                          Reject
                        </button>
                      </>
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

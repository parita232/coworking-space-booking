import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { createBooking, getAvailability, getSpace } from '../api/api';
import { useAuth } from '../context/AuthContext';
import Loading from '../components/Loading';
import { formatTime, nowHHMM, SPACE_TYPE_LABELS, todayISO, toISO, toISODate } from '../utils/format';

export default function SpaceDetailPage() {
  const { id } = useParams();
  const { isLoggedIn } = useAuth();

  const [space, setSpace] = useState(null);
  const [availability, setAvailability] = useState(null);
  const [selectedDate, setSelectedDate] = useState(todayISO());
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  // Booking form
  const [startTime, setStartTime] = useState('09:00');
  const [endTime, setEndTime] = useState('10:00');
  const [notes, setNotes] = useState('');
  const [booking, setBooking] = useState(false);

  useEffect(() => {
    async function loadSpace() {
      setLoading(true);
      setError('');
      try {
        const json = await getSpace(id);
        setSpace(json.data.space);
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    }
    loadSpace();
  }, [id]);

  useEffect(() => {
    async function loadAvailability() {
      if (!selectedDate) return;
      try {
        const json = await getAvailability(id, toISODate(selectedDate));
        // Keep the fetched date alongside the data so the maintenance guard
        // never acts on stale data from a previously selected day.
        setAvailability({ ...json.data, forDate: selectedDate });
      } catch (err) {
        setError(err.message);
      }
    }
    loadAvailability();
  }, [id, selectedDate]);

  const handleBook = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    const today = todayISO();
    // Guard against an empty or past date before hitting the API
    if (!selectedDate || selectedDate < today) {
      setError('Please pick a valid date (today or a future date).');
      return;
    }
    // Guard against picking a time slot that has already passed today
    if (selectedDate === today && startTime <= nowHHMM()) {
      setError('Start time cannot be in the past. Please pick a future time.');
      return;
    }
    // Guard against an end time that is not after the start time
    if (endTime <= startTime) {
      setError('End time must be after start time.');
      return;
    }
    // Guard against booking during a maintenance window
    if (maintenanceOverlap) {
      setError(
        `This space is under maintenance ${formatTime(maintenanceOverlap.startTime)} – ${formatTime(maintenanceOverlap.endTime)}. Please pick a different time.`
      );
      return;
    }
    setBooking(true);
    try {
      await createBooking({
        spaceId: id,
        startTime: toISO(selectedDate, startTime),
        endTime: toISO(selectedDate, endTime),
        notes,
      });
      setSuccess('Booking request submitted! Admin will review it.');
      setNotes('');
      const json = await getAvailability(id, new Date(selectedDate).toISOString());
      setAvailability(json.data);
    } catch (err) {
      setError(err.message);
    } finally {
      setBooking(false);
    }
  };

  if (loading) return <Loading />;
  if (!space) return <div className="container page"><p className="alert alert-error">{error || 'Space not found'}</p></div>;

  const occupiedSlots = [
    ...(availability?.bookings || []).map((b) => ({ ...b, kind: 'booking' })),
    ...(availability?.maintenanceBlocks || []).map((b) => ({ ...b, kind: 'maintenance' })),
  ];

  // Maintenance block overlapping the currently selected time range, if any.
  // Only trust availability data that matches the currently selected date
  // (avoids stale-data warnings right after switching days).
  const maintenanceOverlap = (() => {
    const blocks = availability?.maintenanceBlocks || [];
    if (!selectedDate || !startTime || !endTime || blocks.length === 0) return null;
    if (availability?.forDate !== selectedDate) return null;
    try {
      const start = new Date(toISO(selectedDate, startTime));
      const end = new Date(toISO(selectedDate, endTime));
      return (
        blocks.find((b) => new Date(b.startTime) < end && new Date(b.endTime) > start) || null
      );
    } catch {
      return null;
    }
  })();

  return (
    <div className="container page">
      <Link to="/" className="back-link">&larr; Back to spaces</Link>

      <div className="detail-header">
        <h1>{space.name}</h1>
        <span className="badge">{SPACE_TYPE_LABELS[space.type]}</span>
      </div>

      <p>{space.description}</p>
      <p><strong>Capacity:</strong> {space.capacity}</p>
      {space.amenities?.length > 0 && (
        <p><strong>Amenities:</strong> {space.amenities.join(', ')}</p>
      )}

      <section className="card">
        <h2>Availability Calendar</h2>
        <label>
          Pick a date:{' '}
          <input
            type="date"
            value={selectedDate}
            min={todayISO()}
            onChange={(e) => setSelectedDate(e.target.value)}
          />
        </label>

        {occupiedSlots.length === 0 ? (
          <p className="empty">No bookings or maintenance on this day.</p>
        ) : (
          <ul className="slot-list">
            {occupiedSlots.map((slot) => (
              <li key={slot._id} className={slot.kind === 'maintenance' ? 'maintenance' : ''}>
                {slot.kind === 'maintenance' ? 'Maintenance' : `Booking (${slot.status})`}:{' '}
                {formatTime(slot.startTime)} – {formatTime(slot.endTime)}
                {slot.reason && ` — ${slot.reason}`}
              </li>
            ))}
          </ul>
        )}
      </section>

      {isLoggedIn ? (
        <section className="card">
          <h2>Book This Space</h2>
          {error && <div className="alert alert-error">{error}</div>}
          {success && <div className="alert alert-success">{success}</div>}
          {maintenanceOverlap && (
            <div className="alert alert-warning">
              This space is under maintenance {formatTime(maintenanceOverlap.startTime)} –{' '}
              {formatTime(maintenanceOverlap.endTime)} on this day. You can't book during this
              window — please pick a different time.
            </div>
          )}

          <form className="form" onSubmit={handleBook}>
            <div className="form-row">
              <label>
                Start time
                <input
                  type="time"
                  value={startTime}
                  min={selectedDate === todayISO() ? nowHHMM() : undefined}
                  onChange={(e) => setStartTime(e.target.value)}
                  required
                />
              </label>
              <label>
                End time
                <input
                  type="time"
                  value={endTime}
                  min={startTime}
                  onChange={(e) => setEndTime(e.target.value)}
                  required
                />
              </label>
            </div>
            <label>
              Notes (optional)
              <textarea value={notes} onChange={(e) => setNotes(e.target.value)} rows={2} />
            </label>
            <button type="submit" className="btn btn-primary" disabled={booking || !!maintenanceOverlap}>
              {booking ? 'Submitting...' : 'Request Booking'}
            </button>
          </form>
        </section>
      ) : (
        <p className="hint">
          <Link to="/login">Login</Link> or <Link to="/register">Register</Link> to book this space.
        </p>
      )}
    </div>
  );
}

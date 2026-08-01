import { useEffect, useState } from 'react';
import { createMaintenanceBlock, deleteMaintenanceBlock, getMaintenanceBlocks, getSpaces } from '../../api/api';
import Loading from '../../components/Loading';
import { formatDateTime, nowHHMM, toISO, todayISO } from '../../utils/format';

export default function AdminMaintenancePage() {
  const [blocks, setBlocks] = useState([]);
  const [spaces, setSpaces] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  const [form, setForm] = useState({
    spaceId: '',
    date: todayISO(),
    startTime: '09:00',
    endTime: '17:00',
    reason: '',
  });

  const loadData = async () => {
    setLoading(true);
    setError('');
    try {
      const [blocksJson, spacesJson] = await Promise.all([
        getMaintenanceBlocks(),
        getSpaces({ limit: 50 }),
      ]);
      setBlocks(blocksJson.data.blocks);
      setSpaces(spacesJson.data.spaces);
      if (!form.spaceId && spacesJson.data.spaces.length > 0) {
        setForm((f) => ({ ...f, spaceId: spacesJson.data.spaces[0]._id }));
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    const today = todayISO();
    // Guard against an empty or past date before hitting the API
    if (!form.date || form.date < today) {
      setError('Please pick a valid date (today or a future date).');
      return;
    }
    // Guard against picking a start time that has already passed today
    if (form.date === today && form.startTime <= nowHHMM()) {
      setError('Start time cannot be in the past. Please pick a future time.');
      return;
    }
    // Guard against an end time that is not after the start time
    if (form.endTime <= form.startTime) {
      setError('End time must be after start time.');
      return;
    }
    setSaving(true);
    try {
      await createMaintenanceBlock({
        spaceId: form.spaceId,
        startTime: toISO(form.date, form.startTime),
        endTime: toISO(form.date, form.endTime),
        reason: form.reason,
      });
      setForm((f) => ({ ...f, reason: '' }));
      loadData();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Remove this maintenance block?')) return;
    try {
      await deleteMaintenanceBlock(id);
      loadData();
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <div className="container page">
      <header className="page-header">
        <h1>Maintenance Blocks</h1>
        <p>Block spaces during maintenance or cleaning</p>
      </header>

      {error && <div className="alert alert-error">{error}</div>}

      <section className="card">
        <h2>Add Maintenance Block</h2>
        <form className="form" onSubmit={handleSubmit}>
          <label>
            Space
            <select value={form.spaceId} onChange={(e) => setForm({ ...form, spaceId: e.target.value })} required>
              {spaces.map((s) => (
                <option key={s._id} value={s._id}>{s.name}</option>
              ))}
            </select>
          </label>
          <div className="form-row">
            <label>
              Date
              <input
                type="date"
                value={form.date}
                min={todayISO()}
                onChange={(e) => setForm({ ...form, date: e.target.value })}
                required
              />
            </label>
            <label>
              Start time
              <input
                type="time"
                value={form.startTime}
                min={form.date === todayISO() ? nowHHMM() : undefined}
                onChange={(e) => setForm({ ...form, startTime: e.target.value })}
                required
              />
            </label>
            <label>
              End time
              <input
                type="time"
                value={form.endTime}
                min={form.startTime}
                onChange={(e) => setForm({ ...form, endTime: e.target.value })}
                required
              />
            </label>
          </div>
          <label>
            Reason (optional)
            <input value={form.reason} onChange={(e) => setForm({ ...form, reason: e.target.value })} placeholder="AC repair, cleaning..." />
          </label>
          <button type="submit" className="btn btn-primary" disabled={saving}>
            {saving ? 'Saving...' : 'Add Block'}
          </button>
        </form>
      </section>

      {loading ? (
        <Loading />
      ) : blocks.length === 0 ? (
        <p className="empty">No maintenance blocks scheduled.</p>
      ) : (
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Space</th>
                <th>Start</th>
                <th>End</th>
                <th>Reason</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {blocks.map((b) => (
                <tr key={b._id}>
                  <td>{b.space?.name || 'Unknown'}</td>
                  <td>{formatDateTime(b.startTime)}</td>
                  <td>{formatDateTime(b.endTime)}</td>
                  <td>{b.reason || '-'}</td>
                  <td>
                    <button type="button" className="btn btn-danger btn-sm" onClick={() => handleDelete(b._id)}>
                      Delete
                    </button>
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

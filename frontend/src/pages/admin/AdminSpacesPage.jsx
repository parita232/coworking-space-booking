import { useEffect, useRef, useState } from 'react';
import { createSpace, deleteSpace, getSpaces, updateSpace } from '../../api/api';
import Loading from '../../components/Loading';
import { SPACE_TYPE_LABELS } from '../../utils/format';

const EMPTY_FORM = {
  name: '',
  type: 'desk',
  capacity: 1,
  description: '',
  amenities: '',
};

const PAGE_SIZE = 10;

export default function AdminSpacesPage() {
  const [spaces, setSpaces] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, totalPages: 1 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [form, setForm] = useState(EMPTY_FORM);
  const [editingId, setEditingId] = useState(null);
  const [saving, setSaving] = useState(false);
  const formRef = useRef(null);

  const loadSpaces = async (page = 1) => {
    setLoading(true);
    setError('');
    try {
      const json = await getSpaces({ page, limit: PAGE_SIZE });
      setSpaces(json.data.spaces);
      // Backend echoes page/limit as strings — normalize to numbers so
      // arithmetic like pagination.page + 1 works ("1" + 1 === "11"!).
      setPagination({
        page: Number(json.data.pagination.page),
        totalPages: Number(json.data.pagination.totalPages),
      });
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadSpaces(1);
  }, []);

  const startEdit = (space) => {
    setEditingId(space._id);
    setSuccess('');
    setForm({
      name: space.name,
      type: space.type,
      capacity: space.capacity,
      description: space.description || '',
      amenities: (space.amenities || []).join(', '),
    });
    // Bring the populated form into view so the admin can see it's ready to edit
    formRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const resetForm = () => {
    setEditingId(null);
    setForm(EMPTY_FORM);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError('');
    setSuccess('');
    try {
      const payload = {
        name: form.name,
        type: form.type,
        capacity: Number(form.capacity),
        description: form.description,
        amenities: form.amenities
          .split(',')
          .map((a) => a.trim())
          .filter(Boolean),
      };

      // Capture the target page before resetForm() clears the editing state
      const targetPage = editingId ? pagination.page : 1;

      if (editingId) {
        await updateSpace(editingId, payload);
        setSuccess('Space updated successfully.');
      } else {
        await createSpace(payload);
        setSuccess('Space created successfully.');
      }

      resetForm();
      loadSpaces(targetPage);
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Deactivate this space?')) return;
    setError('');
    setSuccess('');
    try {
      await deleteSpace(id);
      // If the last item on a page was removed, step back one page
      if (spaces.length === 1 && pagination.page > 1) {
        loadSpaces(pagination.page - 1);
      } else {
        loadSpaces(pagination.page);
      }
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <div className="container page">
      <header className="page-header">
        <h1>Manage Spaces</h1>
        <p>Create, edit, or deactivate desks and meeting rooms</p>
      </header>

      {error && <div className="alert alert-error">{error}</div>}
      {success && <div className="alert alert-success">{success}</div>}

      <section className="card" ref={formRef}>
        <h2>{editingId ? 'Edit Space' : 'Add New Space'}</h2>
        <form className="form" onSubmit={handleSubmit}>
          <div className="form-row">
            <label>
              Name
              <input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required />
            </label>
            <label>
              Type
              <select value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })}>
                <option value="desk">Desk</option>
                <option value="meeting_room">Meeting Room</option>
              </select>
            </label>
            <label>
              Capacity
              <input type="number" min="1" value={form.capacity} onChange={(e) => setForm({ ...form, capacity: e.target.value })} required />
            </label>
          </div>
          <label>
            Description
            <textarea value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} rows={2} />
          </label>
          <label>
            Amenities (comma separated)
            <input value={form.amenities} onChange={(e) => setForm({ ...form, amenities: e.target.value })} placeholder="Monitor, Whiteboard" />
          </label>
          <div className="form-actions">
            <button type="submit" className="btn btn-primary" disabled={saving}>
              {saving ? 'Saving...' : editingId ? 'Update Space' : 'Create Space'}
            </button>
            {editingId && (
              <button type="button" className="btn btn-outline" onClick={resetForm}>Cancel Edit</button>
            )}
          </div>
        </form>
      </section>

      {loading ? (
        <Loading />
      ) : spaces.length === 0 ? (
        <p className="empty">No spaces found.</p>
      ) : (
        <>
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Type</th>
                  <th>Capacity</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {spaces.map((s) => (
                  <tr key={s._id}>
                    <td>{s.name}</td>
                    <td>{SPACE_TYPE_LABELS[s.type]}</td>
                    <td>{s.capacity}</td>
                    <td className="actions">
                      <button type="button" className="btn btn-outline btn-sm" onClick={() => startEdit(s)}>Edit</button>
                      <button type="button" className="btn btn-danger btn-sm" onClick={() => handleDelete(s._id)}>Deactivate</button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {pagination.totalPages > 1 && (
            <div className="pagination">
              <button
                type="button"
                className="btn btn-outline"
                disabled={pagination.page <= 1}
                onClick={() => loadSpaces(pagination.page - 1)}
              >
                Previous
              </button>
              <span>
                Page {pagination.page} of {pagination.totalPages}
              </span>
              <button
                type="button"
                className="btn btn-outline"
                disabled={pagination.page >= pagination.totalPages}
                onClick={() => loadSpaces(pagination.page + 1)}
              >
                Next
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
}

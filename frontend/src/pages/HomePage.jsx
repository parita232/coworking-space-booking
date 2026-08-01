import { useEffect, useState } from 'react';
import { getSpaces } from '../api/api';
import SpaceCard from '../components/SpaceCard';
import Loading from '../components/Loading';
import { toISODate } from '../utils/format';

export default function HomePage() {
  const [spaces, setSpaces] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, totalPages: 1 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Filter state
  const [search, setSearch] = useState('');
  const [type, setType] = useState('');
  const [minCapacity, setMinCapacity] = useState('');
  const [date, setDate] = useState('');

  const loadSpaces = async (page = 1) => {
    setLoading(true);
    setError('');
    try {
      const params = { page, limit: 9 };
      if (search) params.search = search;
      if (type) params.type = type;
      if (minCapacity) params.minCapacity = minCapacity;
      if (date) params.date = toISODate(date);

      const json = await getSpaces(params);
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

  const handleSearch = (e) => {
    e.preventDefault();
    loadSpaces(1);
  };

  return (
    <div className="container page">
      <header className="page-header">
        <h1>Browse Co-working Spaces</h1>
        <p>Find desks and meeting rooms available for booking</p>
      </header>

      <form className="filter-bar" onSubmit={handleSearch}>
        <input
          type="text"
          placeholder="Search by name..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        <select value={type} onChange={(e) => setType(e.target.value)}>
          <option value="">All types</option>
          <option value="desk">Desk</option>
          <option value="meeting_room">Meeting Room</option>
        </select>
        <input
          type="number"
          min="1"
          placeholder="Min capacity"
          value={minCapacity}
          onChange={(e) => setMinCapacity(e.target.value)}
        />
        <input
          type="date"
          value={date}
          onChange={(e) => setDate(e.target.value)}
          title="Show only spaces free on this day"
        />
        <button type="submit" className="btn btn-primary">Search</button>
      </form>

      {error && <div className="alert alert-error">{error}</div>}

      {loading ? (
        <Loading />
      ) : spaces.length === 0 ? (
        <p className="empty">No spaces found. Try different filters.</p>
      ) : (
        <>
          <div className="space-grid">
            {spaces.map((space) => (
              <SpaceCard key={space._id} space={space} />
            ))}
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

import { Link } from 'react-router-dom';
import { SPACE_TYPE_LABELS } from '../utils/format';

export default function SpaceCard({ space }) {
  return (
    <Link to={`/spaces/${space._id}`} className="space-card">
      <div className="space-card-header">
        <h3>{space.name}</h3>
        <span className="badge">{SPACE_TYPE_LABELS[space.type] || space.type}</span>
      </div>
      <p className="space-desc">{space.description || 'No description'}</p>
      <div className="space-meta">
        <span>Capacity: {space.capacity}</span>
        {space.amenities?.length > 0 && (
          <span>{space.amenities.slice(0, 2).join(', ')}</span>
        )}
      </div>
    </Link>
  );
}

import { Link, NavLink } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function Navbar() {
  const { user, logout, isAdmin, isLoggedIn } = useAuth();

  return (
    <nav className="navbar">
      <div className="container nav-inner">
        <Link to="/" className="logo">
          CoWork Book
        </Link>

        <div className="nav-links">
          <NavLink to="/" end>Browse Spaces</NavLink>

          {isLoggedIn && (
            <NavLink to="/my-bookings">My Bookings</NavLink>
          )}

          {isAdmin && (
            <>
              <NavLink to="/admin/spaces">Manage Spaces</NavLink>
              <NavLink to="/admin/bookings">All Bookings</NavLink>
              <NavLink to="/admin/maintenance">Maintenance</NavLink>
            </>
          )}
        </div>

        <div className="nav-auth">
          {isLoggedIn ? (
            <>
              <span className="user-name">
                {user.name} ({user.role})
              </span>
              <button type="button" className="btn btn-outline" onClick={logout}>
                Logout
              </button>
            </>
          ) : (
            <>
              <Link to="/login" className="btn btn-outline">Login</Link>
              <Link to="/register" className="btn btn-primary">Register</Link>
            </>
          )}
        </div>
      </div>
    </nav>
  );
}

import React from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { logout, selectUser } from '../../store/slices/authSlice';
import { selectSidebarOpen, toggleSidebar } from '../../store/slices/uiSlice';

const NAV_ITEMS = [
  { to: '/dashboard', icon: '📊', label: 'Dashboard' },
  { to: '/orders',    icon: '📦', label: 'Orders' },
  { to: '/orders/new',icon: '➕', label: 'New Order' },
  { to: '/bulk',      icon: '🗂️', label: 'Bulk Orders' },
];

export function Sidebar() {
  const open = useSelector(selectSidebarOpen);
  const user = useSelector(selectUser);
  const dispatch = useDispatch();

  const navLinkStyle = ({ isActive }) => ({
    display: 'flex',
    alignItems: 'center',
    gap: open ? 12 : 0,
    padding: open ? '10px 16px' : '10px',
    borderRadius: 10,
    textDecoration: 'none',
    color: isActive ? '#4F46E5' : '#6B7280',
    background: isActive ? '#EEF2FF' : 'transparent',
    fontWeight: isActive ? 700 : 500,
    fontSize: '0.9rem',
    transition: 'all 0.15s',
    justifyContent: open ? 'flex-start' : 'center',
    whiteSpace: 'nowrap',
    overflow: 'hidden',
  });

  return (
    <aside
      style={{
        width: open ? 220 : 64,
        minHeight: '100vh',
        background: '#fff',
        borderRight: '1px solid #F3F4F6',
        display: 'flex',
        flexDirection: 'column',
        padding: '16px 12px',
        transition: 'width 0.2s ease',
        flexShrink: 0,
      }}
    >
      {/* Logo */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: 10,
          padding: '8px 4px 24px',
          overflow: 'hidden',
        }}
      >
        <span style={{ fontSize: '1.5rem', flexShrink: 0 }}>🚚</span>
        {open && (
          <span style={{ fontWeight: 800, fontSize: '1rem', color: '#111827', whiteSpace: 'nowrap' }}>
            CourierHub
          </span>
        )}
      </div>

      {/* Nav */}
      <nav style={{ display: 'flex', flexDirection: 'column', gap: 4, flex: 1 }}>
        {NAV_ITEMS.map((item) => (
          <NavLink key={item.to} to={item.to} style={navLinkStyle} end={item.to === '/dashboard'}>
            <span style={{ fontSize: '1.1rem', flexShrink: 0 }}>{item.icon}</span>
            {open && item.label}
          </NavLink>
        ))}
      </nav>

      {/* User info */}
      {user && open && (
        <div
          style={{
            borderTop: '1px solid #F3F4F6',
            paddingTop: 12,
            fontSize: '0.8rem',
            color: '#6B7280',
          }}
        >
          <div style={{ fontWeight: 600, color: '#374151', marginBottom: 2 }}>{user.name}</div>
          <div style={{ textTransform: 'uppercase', fontSize: '0.7rem', color: '#9CA3AF' }}>
            {user.role}
          </div>
        </div>
      )}
    </aside>
  );
}

export function Topbar({ title }) {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const open = useSelector(selectSidebarOpen);

  const handleLogout = async () => {
    await dispatch(logout());
    navigate('/login');
  };

  return (
    <header
      style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        padding: '0 24px',
        height: 60,
        background: '#fff',
        borderBottom: '1px solid #F3F4F6',
        position: 'sticky',
        top: 0,
        zIndex: 100,
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
        <button
          onClick={() => dispatch(toggleSidebar())}
          style={{
            background: 'none', border: 'none', cursor: 'pointer',
            fontSize: '1.2rem', color: '#6B7280', padding: 4,
          }}
        >
          {open ? '◀' : '▶'}
        </button>
        <h1 style={{ margin: 0, fontSize: '1.1rem', fontWeight: 700, color: '#111827' }}>
          {title}
        </h1>
      </div>

      <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
        <a
          href="http://localhost:5000/api-docs"
          target="_blank"
          rel="noreferrer"
          style={{
            fontSize: '0.8rem', color: '#6B7280',
            textDecoration: 'none', padding: '6px 12px',
            border: '1px solid #E5E7EB', borderRadius: 8,
          }}
        >
          API Docs ↗
        </a>
        <button
          onClick={handleLogout}
          style={{
            background: 'none', border: '1.5px solid #E5E7EB',
            borderRadius: 8, cursor: 'pointer',
            padding: '6px 14px', fontSize: '0.8rem',
            color: '#374151', fontWeight: 600,
          }}
        >
          Logout
        </button>
      </div>
    </header>
  );
}

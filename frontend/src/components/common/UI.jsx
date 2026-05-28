import React from 'react';

export function Spinner({ size = 24, color = '#4F46E5' }) {
  return (
    <div
      style={{
        width: size,
        height: size,
        border: `3px solid #E5E7EB`,
        borderTopColor: color,
        borderRadius: '50%',
        animation: 'spin 0.7s linear infinite',
      }}
    />
  );
}

export function Button({
  children,
  variant = 'primary',
  size = 'md',
  loading = false,
  disabled = false,
  fullWidth = false,
  onClick,
  type = 'button',
  style = {},
}) {
  const base = {
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    border: 'none',
    borderRadius: 8,
    cursor: disabled || loading ? 'not-allowed' : 'pointer',
    fontWeight: 600,
    transition: 'all 0.15s',
    width: fullWidth ? '100%' : 'auto',
    opacity: disabled || loading ? 0.6 : 1,
  };

  const sizes = {
    sm: { padding: '6px 12px', fontSize: '0.8rem' },
    md: { padding: '10px 20px', fontSize: '0.875rem' },
    lg: { padding: '14px 28px', fontSize: '1rem' },
  };

  const variants = {
    primary:   { background: '#4F46E5', color: '#fff' },
    secondary: { background: '#F3F4F6', color: '#374151' },
    danger:    { background: '#EF4444', color: '#fff' },
    ghost:     { background: 'transparent', color: '#4F46E5', border: '1.5px solid #4F46E5' },
    success:   { background: '#22C55E', color: '#fff' },
  };

  return (
    <button
      type={type}
      onClick={onClick}
      disabled={disabled || loading}
      style={{ ...base, ...sizes[size], ...variants[variant], ...style }}
    >
      {loading && <Spinner size={16} color={variant === 'primary' ? '#fff' : '#4F46E5'} />}
      {children}
    </button>
  );
}

export function Card({ children, style = {}, padding = '24px' }) {
  return (
    <div
      style={{
        background: '#fff',
        borderRadius: 12,
        boxShadow: '0 1px 3px rgba(0,0,0,0.08), 0 1px 2px rgba(0,0,0,0.06)',
        padding,
        ...style,
      }}
    >
      {children}
    </div>
  );
}

export function Input({ label, error, required, style = {}, ...props }) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
      {label && (
        <label style={{ fontSize: '0.8rem', fontWeight: 600, color: '#374151' }}>
          {label} {required && <span style={{ color: '#EF4444' }}>*</span>}
        </label>
      )}
      <input
        style={{
          padding: '9px 12px',
          borderRadius: 8,
          border: `1.5px solid ${error ? '#EF4444' : '#E5E7EB'}`,
          fontSize: '0.875rem',
          outline: 'none',
          transition: 'border-color 0.15s',
          ...style,
        }}
        {...props}
      />
      {error && <span style={{ color: '#EF4444', fontSize: '0.75rem' }}>{error}</span>}
    </div>
  );
}

export function Select({ label, error, required, options = [], style = {}, ...props }) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
      {label && (
        <label style={{ fontSize: '0.8rem', fontWeight: 600, color: '#374151' }}>
          {label} {required && <span style={{ color: '#EF4444' }}>*</span>}
        </label>
      )}
      <select
        style={{
          padding: '9px 12px',
          borderRadius: 8,
          border: `1.5px solid ${error ? '#EF4444' : '#E5E7EB'}`,
          fontSize: '0.875rem',
          background: '#fff',
          ...style,
        }}
        {...props}
      >
        {options.map((opt) => (
          <option key={opt.value} value={opt.value}>{opt.label}</option>
        ))}
      </select>
      {error && <span style={{ color: '#EF4444', fontSize: '0.75rem' }}>{error}</span>}
    </div>
  );
}

export function EmptyState({ icon = '📦', title, description, action }) {
  return (
    <div style={{ textAlign: 'center', padding: '60px 20px', color: '#6B7280' }}>
      <div style={{ fontSize: '3rem', marginBottom: 16 }}>{icon}</div>
      <h3 style={{ margin: '0 0 8px', color: '#374151', fontSize: '1.1rem' }}>{title}</h3>
      {description && <p style={{ margin: '0 0 24px', fontSize: '0.875rem' }}>{description}</p>}
      {action}
    </div>
  );
}

export function Pagination({ pagination, onPageChange }) {
  if (!pagination || pagination.total_pages <= 1) return null;
  const { page, total_pages, total, limit } = pagination;

  return (
    <div
      style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        padding: '12px 0',
        fontSize: '0.8rem',
        color: '#6B7280',
      }}
    >
      <span>
        Showing {(page - 1) * limit + 1}–{Math.min(page * limit, total)} of {total} orders
      </span>
      <div style={{ display: 'flex', gap: 4 }}>
        <Button
          variant="secondary"
          size="sm"
          disabled={page <= 1}
          onClick={() => onPageChange(page - 1)}
        >
          ← Prev
        </Button>
        {Array.from({ length: Math.min(5, total_pages) }, (_, i) => {
          const p = Math.max(1, page - 2) + i;
          if (p > total_pages) return null;
          return (
            <Button
              key={p}
              variant={p === page ? 'primary' : 'secondary'}
              size="sm"
              onClick={() => onPageChange(p)}
            >
              {p}
            </Button>
          );
        })}
        <Button
          variant="secondary"
          size="sm"
          disabled={page >= total_pages}
          onClick={() => onPageChange(page + 1)}
        >
          Next →
        </Button>
      </div>
    </div>
  );
}

export function Modal({ isOpen, onClose, title, children, width = 540 }) {
  if (!isOpen) return null;
  return (
    <div
      style={{
        position: 'fixed', inset: 0, zIndex: 1000,
        background: 'rgba(0,0,0,0.45)',
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        padding: 16,
      }}
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <div
        style={{
          background: '#fff', borderRadius: 16,
          width: '100%', maxWidth: width,
          maxHeight: '90vh', overflow: 'auto',
          boxShadow: '0 20px 60px rgba(0,0,0,0.2)',
        }}
      >
        <div style={{
          display: 'flex', alignItems: 'center', justifyContent: 'space-between',
          padding: '20px 24px', borderBottom: '1px solid #F3F4F6',
        }}>
          <h3 style={{ margin: 0, fontSize: '1.1rem', fontWeight: 700, color: '#111827' }}>{title}</h3>
          <button
            onClick={onClose}
            style={{
              background: 'none', border: 'none', cursor: 'pointer',
              fontSize: '1.25rem', color: '#9CA3AF', padding: 4,
            }}
          >✕</button>
        </div>
        <div style={{ padding: 24 }}>{children}</div>
      </div>
    </div>
  );
}

export function LoadingOverlay({ message = 'Loading...' }) {
  return (
    <div style={{
      position: 'absolute', inset: 0, background: 'rgba(255,255,255,0.8)',
      display: 'flex', flexDirection: 'column', alignItems: 'center',
      justifyContent: 'center', gap: 12, zIndex: 10, borderRadius: 12,
    }}>
      <Spinner size={32} />
      <span style={{ color: '#6B7280', fontSize: '0.875rem' }}>{message}</span>
    </div>
  );
}

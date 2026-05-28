import React from 'react';

const STATUS_CONFIG = {
  PENDING:          { label: 'Pending',          bg: '#FEF3C7', color: '#92400E', dot: '#F59E0B' },
  CREATED:          { label: 'Created',           bg: '#DBEAFE', color: '#1E40AF', dot: '#3B82F6' },
  PICKED_UP:        { label: 'Picked Up',         bg: '#EDE9FE', color: '#5B21B6', dot: '#8B5CF6' },
  IN_TRANSIT:       { label: 'In Transit',        bg: '#E0F2FE', color: '#0C4A6E', dot: '#0EA5E9' },
  OUT_FOR_DELIVERY: { label: 'Out for Delivery',  bg: '#FFF7ED', color: '#9A3412', dot: '#F97316' },
  DELIVERED:        { label: 'Delivered',         bg: '#DCFCE7', color: '#166534', dot: '#22C55E' },
  CANCELLED:        { label: 'Cancelled',         bg: '#F3F4F6', color: '#374151', dot: '#9CA3AF' },
  FAILED:           { label: 'Failed',            bg: '#FEE2E2', color: '#991B1B', dot: '#EF4444' },
  RETURN_IN_TRANSIT:{ label: 'Return Transit',    bg: '#FEF9C3', color: '#713F12', dot: '#EAB308' },
  RETURNED:         { label: 'Returned',          bg: '#F3E8FF', color: '#6B21A8', dot: '#A855F7' },
};

export default function StatusBadge({ status, size = 'sm' }) {
  const config = STATUS_CONFIG[status] || { label: status, bg: '#F3F4F6', color: '#374151', dot: '#9CA3AF' };
  const padding = size === 'sm' ? '2px 10px' : '4px 14px';
  const fontSize = size === 'sm' ? '0.75rem' : '0.875rem';

  return (
    <span
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: 6,
        padding,
        borderRadius: 20,
        backgroundColor: config.bg,
        color: config.color,
        fontSize,
        fontWeight: 600,
        whiteSpace: 'nowrap',
      }}
    >
      <span
        style={{
          width: size === 'sm' ? 6 : 8,
          height: size === 'sm' ? 6 : 8,
          borderRadius: '50%',
          backgroundColor: config.dot,
          flexShrink: 0,
        }}
      />
      {config.label}
    </span>
  );
}

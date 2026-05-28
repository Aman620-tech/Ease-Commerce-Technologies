import React, { useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { useNavigate } from 'react-router-dom';
import { fetchOrders, selectOrders, selectOrdersLoading, selectOrdersPagination } from '../store/slices/ordersSlice';
import AppLayout from '../components/layout/AppLayout';
import StatusBadge from '../components/common/StatusBadge';
import { Card, Spinner, Button } from '../components/common/UI';
import { format } from 'date-fns';

const STAT_CONFIG = [
  { key: 'total',    label: 'Total Orders',    icon: '📦', color: '#4F46E5', bg: '#EEF2FF' },
  { key: 'active',   label: 'Active Shipments',icon: '🚚', color: '#0891B2', bg: '#ECFEFF' },
  { key: 'delivered',label: 'Delivered',        icon: '✅', color: '#16A34A', bg: '#DCFCE7' },
  { key: 'failed',   label: 'Failed',           icon: '❌', color: '#DC2626', bg: '#FEE2E2' },
];

function StatCard({ stat, value, loading }) {
  return (
    <Card style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
      <div
        style={{
          width: 52, height: 52, borderRadius: 12,
          background: stat.bg, display: 'flex',
          alignItems: 'center', justifyContent: 'center',
          fontSize: '1.4rem', flexShrink: 0,
        }}
      >
        {stat.icon}
      </div>
      <div>
        <div style={{ fontSize: '0.8rem', color: '#6B7280', fontWeight: 500 }}>{stat.label}</div>
        <div style={{ fontSize: '1.75rem', fontWeight: 800, color: '#111827', lineHeight: 1.2 }}>
          {loading ? '—' : value.toLocaleString()}
        </div>
      </div>
    </Card>
  );
}

export default function DashboardPage() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const orders = useSelector(selectOrders);
  const loading = useSelector(selectOrdersLoading);
  const pagination = useSelector(selectOrdersPagination);

  useEffect(() => {
    dispatch(fetchOrders({ page: 1, limit: 10, sort_by: 'created_at', sort_dir: 'DESC' }));
  }, [dispatch]);

  const stats = {
    total: pagination.total || 0,
    active: orders.filter((o) => ['IN_TRANSIT', 'PICKED_UP', 'OUT_FOR_DELIVERY'].includes(o.status)).length,
    delivered: orders.filter((o) => o.status === 'DELIVERED').length,
    failed: orders.filter((o) => o.status === 'FAILED').length,
  };

  return (
    <AppLayout title="Dashboard">
      {/* Stats Grid */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
          gap: 16,
          marginBottom: 24,
        }}
      >
        {STAT_CONFIG.map((s) => (
          <StatCard key={s.key} stat={s} value={stats[s.key]} loading={loading} />
        ))}
      </div>

      {/* Recent Orders */}
      <Card>
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            marginBottom: 20,
          }}
        >
          <h2 style={{ margin: 0, fontSize: '1rem', fontWeight: 700, color: '#111827' }}>
            Recent Orders
          </h2>
          <Button variant="ghost" size="sm" onClick={() => navigate('/orders')}>
            View All →
          </Button>
        </div>

        {loading ? (
          <div style={{ display: 'flex', justifyContent: 'center', padding: 40 }}>
            <Spinner size={32} />
          </div>
        ) : (
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.875rem' }}>
              <thead>
                <tr style={{ borderBottom: '2px solid #F3F4F6' }}>
                  {['Order ID', 'Courier', 'AWB', 'Status', 'Created', ''].map((h) => (
                    <th
                      key={h}
                      style={{
                        padding: '10px 12px', textAlign: 'left',
                        fontWeight: 600, color: '#6B7280', whiteSpace: 'nowrap',
                      }}
                    >
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {orders.slice(0, 8).map((order) => (
                  <tr
                    key={order.id}
                    style={{
                      borderBottom: '1px solid #F9FAFB',
                      cursor: 'pointer',
                      transition: 'background 0.1s',
                    }}
                    onMouseEnter={(e) => (e.currentTarget.style.background = '#F9FAFB')}
                    onMouseLeave={(e) => (e.currentTarget.style.background = 'transparent')}
                    onClick={() => navigate(`/orders/${order.id}`)}
                  >
                    <td style={{ padding: '12px', fontWeight: 600, color: '#4F46E5' }}>
                      {order.internal_order_id}
                    </td>
                    <td style={{ padding: '12px' }}>
                      <span style={{
                        background: '#F3F4F6', padding: '3px 10px',
                        borderRadius: 6, fontSize: '0.75rem', fontWeight: 600,
                      }}>
                        {order.courier_partner}
                      </span>
                    </td>
                    <td style={{ padding: '12px', color: '#6B7280', fontFamily: 'monospace' }}>
                      {order.awb_number || '—'}
                    </td>
                    <td style={{ padding: '12px' }}>
                      <StatusBadge status={order.status} />
                    </td>
                    <td style={{ padding: '12px', color: '#9CA3AF', fontSize: '0.8rem' }}>
                      {format(new Date(order.created_at), 'dd MMM, HH:mm')}
                    </td>
                    <td style={{ padding: '12px' }}>
                      <Button
                        variant="ghost" size="sm"
                        onClick={(e) => { e.stopPropagation(); navigate(`/orders/${order.id}`); }}
                      >
                        View
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {orders.length === 0 && (
              <div style={{ textAlign: 'center', padding: '40px', color: '#9CA3AF' }}>
                No orders yet. <span
                  style={{ color: '#4F46E5', cursor: 'pointer', fontWeight: 600 }}
                  onClick={() => navigate('/orders/new')}
                >Create your first order →</span>
              </div>
            )}
          </div>
        )}
      </Card>
    </AppLayout>
  );
}

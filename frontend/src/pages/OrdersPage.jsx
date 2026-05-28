import React, { useEffect, useCallback, useRef } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { useNavigate } from 'react-router-dom';
import {
  fetchOrders, setFilters, clearFilters,
  selectOrders, selectOrdersLoading,
  selectOrdersPagination, selectOrdersFilters,
} from '../store/slices/ordersSlice';
import AppLayout from '../components/layout/AppLayout';
import StatusBadge from '../components/common/StatusBadge';
import { Card, Button, Input, Select, Pagination, Spinner, EmptyState } from '../components/common/UI';
import { format } from 'date-fns';

const STATUSES = [
  { value: '', label: 'All Statuses' },
  ...['PENDING','CREATED','PICKED_UP','IN_TRANSIT','OUT_FOR_DELIVERY',
      'DELIVERED','CANCELLED','FAILED','RETURN_IN_TRANSIT','RETURNED']
    .map((s) => ({ value: s, label: s.replace(/_/g, ' ') })),
];

const COURIERS = [
  { value: '', label: 'All Couriers' },
  { value: 'urbanebolt', label: 'UrbaneBolt' },
  { value: 'mockcourier', label: 'MockCourier' },
];

export default function OrdersPage() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const orders = useSelector(selectOrders);
  const loading = useSelector(selectOrdersLoading);
  const pagination = useSelector(selectOrdersPagination);
  const filters = useSelector(selectOrdersFilters);

  const searchTimerRef = useRef(null);

  const load = useCallback(
    (page = 1) => {
      dispatch(fetchOrders({
        page,
        limit: 20,
        ...filters,
        courier_partner: filters.courier_partner || undefined,
        status: filters.status || undefined,
        search: filters.search || undefined,
      }));
    },
    [dispatch, filters],
  );

  useEffect(() => { load(1); }, [filters.status, filters.courier_partner, filters.sort_by, filters.sort_dir]);

  const handleSearchChange = (e) => {
    const val = e.target.value;
    dispatch(setFilters({ search: val }));
    clearTimeout(searchTimerRef.current);
    searchTimerRef.current = setTimeout(() => load(1), 500);
  };

  const handleSort = (field) => {
    if (filters.sort_by === field) {
      dispatch(setFilters({ sort_dir: filters.sort_dir === 'ASC' ? 'DESC' : 'ASC' }));
    } else {
      dispatch(setFilters({ sort_by: field, sort_dir: 'DESC' }));
    }
  };

  const SortIcon = ({ field }) => {
    if (filters.sort_by !== field) return <span style={{ color: '#D1D5DB' }}>↕</span>;
    return <span style={{ color: '#4F46E5' }}>{filters.sort_dir === 'ASC' ? '↑' : '↓'}</span>;
  };

  return (
    <AppLayout title="Orders">
      {/* Toolbar */}
      <div style={{ display: 'flex', gap: 12, marginBottom: 16, flexWrap: 'wrap', alignItems: 'flex-end' }}>
        <div style={{ flex: 1, minWidth: 200 }}>
          <Input
            placeholder="Search by order ID, AWB..."
            value={filters.search}
            onChange={handleSearchChange}
          />
        </div>

        <Select
          options={STATUSES}
          value={filters.status}
          onChange={(e) => dispatch(setFilters({ status: e.target.value }))}
          style={{ width: 160 }}
        />

        <Select
          options={COURIERS}
          value={filters.courier_partner}
          onChange={(e) => dispatch(setFilters({ courier_partner: e.target.value }))}
          style={{ width: 150 }}
        />

        <Button variant="secondary" size="md" onClick={() => { dispatch(clearFilters()); load(1); }}>
          Clear
        </Button>

        <Button onClick={() => navigate('/orders/new')}>
          + New Order
        </Button>

        <Button variant="secondary" onClick={() => navigate('/bulk')}>
          🗂️ Bulk
        </Button>
      </div>

      {/* Table */}
      <Card padding="0">
        {loading && orders.length === 0 ? (
          <div style={{ display: 'flex', justifyContent: 'center', padding: 60 }}>
            <Spinner size={36} />
          </div>
        ) : orders.length === 0 ? (
          <EmptyState
            title="No orders found"
            description="Try adjusting your filters or create a new order."
            action={<Button onClick={() => navigate('/orders/new')}>Create Order</Button>}
          />
        ) : (
          <>
            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.875rem' }}>
                <thead>
                  <tr style={{ borderBottom: '2px solid #F3F4F6', background: '#FAFAFA' }}>
                    {[
                      { label: 'Order ID', field: null },
                      { label: 'Courier', field: null },
                      { label: 'AWB Number', field: null },
                      { label: 'Status', field: 'status' },
                      { label: 'Created', field: 'created_at' },
                      { label: 'Updated', field: 'updated_at' },
                      { label: '', field: null },
                    ].map(({ label, field }) => (
                      <th
                        key={label}
                        onClick={() => field && handleSort(field)}
                        style={{
                          padding: '12px 16px', textAlign: 'left',
                          fontWeight: 600, color: '#6B7280',
                          cursor: field ? 'pointer' : 'default',
                          userSelect: 'none', whiteSpace: 'nowrap',
                        }}
                      >
                        {label} {field && <SortIcon field={field} />}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {orders.map((order, idx) => (
                    <tr
                      key={order.id}
                      onClick={() => navigate(`/orders/${order.id}`)}
                      style={{
                        borderBottom: '1px solid #F9FAFB',
                        cursor: 'pointer',
                        background: idx % 2 === 0 ? '#fff' : '#FAFAFA',
                        transition: 'background 0.1s',
                      }}
                      onMouseEnter={(e) => (e.currentTarget.style.background = '#EEF2FF')}
                      onMouseLeave={(e) => (e.currentTarget.style.background = idx % 2 === 0 ? '#fff' : '#FAFAFA')}
                    >
                      <td style={{ padding: '13px 16px' }}>
                        <span style={{ fontWeight: 700, color: '#4F46E5' }}>
                          {order.internal_order_id}
                        </span>
                      </td>
                      <td style={{ padding: '13px 16px' }}>
                        <span style={{
                          background: '#F3F4F6', padding: '3px 10px',
                          borderRadius: 6, fontSize: '0.75rem', fontWeight: 600, color: '#374151',
                        }}>
                          {order.courier_partner}
                        </span>
                      </td>
                      <td style={{ padding: '13px 16px', fontFamily: 'monospace', color: '#6B7280', fontSize: '0.8rem' }}>
                        {order.awb_number || '—'}
                      </td>
                      <td style={{ padding: '13px 16px' }}>
                        <StatusBadge status={order.status} />
                      </td>
                      <td style={{ padding: '13px 16px', color: '#9CA3AF', fontSize: '0.8rem', whiteSpace: 'nowrap' }}>
                        {format(new Date(order.created_at), 'dd MMM yy, HH:mm')}
                      </td>
                      <td style={{ padding: '13px 16px', color: '#9CA3AF', fontSize: '0.8rem', whiteSpace: 'nowrap' }}>
                        {format(new Date(order.updated_at), 'dd MMM yy, HH:mm')}
                      </td>
                      <td style={{ padding: '13px 16px' }}>
                        <Button
                          variant="ghost" size="sm"
                          onClick={(e) => { e.stopPropagation(); navigate(`/orders/${order.id}`); }}
                        >
                          View →
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div style={{ padding: '8px 16px', borderTop: '1px solid #F3F4F6' }}>
              <Pagination
                pagination={pagination}
                onPageChange={(p) => load(p)}
              />
            </div>
          </>
        )}
      </Card>
    </AppLayout>
  );
}

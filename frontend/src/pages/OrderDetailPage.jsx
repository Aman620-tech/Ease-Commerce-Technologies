import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import {
  fetchOrder, trackOrder, cancelOrder,
  selectSelectedOrder, selectOrdersLoading, selectOrdersSubmitting,
  selectTrackingData,
} from '../store/slices/ordersSlice';
import AppLayout from '../components/layout/AppLayout';
import StatusBadge from '../components/common/StatusBadge';
import { Card, Button, Spinner, Modal, Input } from '../components/common/UI';
import { format } from 'date-fns';
import toast from 'react-hot-toast';

function InfoRow({ label, value }) {
  return (
    <div style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 0', borderBottom: '1px solid #F9FAFB' }}>
      <span style={{ color: '#6B7280', fontSize: '0.85rem' }}>{label}</span>
      <span style={{ fontWeight: 600, fontSize: '0.85rem', color: '#111827', maxWidth: '60%', textAlign: 'right' }}>
        {value || '—'}
      </span>
    </div>
  );
}

function AddressBlock({ title, contact }) {
  if (!contact) return null;
  const { name, phone, email, address } = contact;
  return (
    <div>
      <h4 style={{ margin: '0 0 12px', color: '#374151', fontSize: '0.9rem' }}>{title}</h4>
      <div style={{ fontSize: '0.85rem', color: '#6B7280', lineHeight: 1.6 }}>
        <div style={{ fontWeight: 700, color: '#111827' }}>{name}</div>
        <div>{phone}{email ? ` · ${email}` : ''}</div>
        {address && (
          <div>
            {address.line1}{address.line2 ? `, ${address.line2}` : ''}, {address.city}, {address.state} – {address.pincode}
          </div>
        )}
      </div>
    </div>
  );
}

function TrackingTimeline({ events = [] }) {
  if (!events.length) return (
    <div style={{ textAlign: 'center', padding: '24px', color: '#9CA3AF', fontSize: '0.875rem' }}>
      No tracking events yet
    </div>
  );

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 0 }}>
      {events.map((evt, i) => (
        <div key={i} style={{ display: 'flex', gap: 16 }}>
          {/* Timeline line */}
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', width: 24, flexShrink: 0 }}>
            <div style={{
              width: 12, height: 12, borderRadius: '50%',
              background: i === 0 ? '#4F46E5' : '#D1D5DB',
              border: `2px solid ${i === 0 ? '#4F46E5' : '#E5E7EB'}`,
              flexShrink: 0, marginTop: 2,
            }} />
            {i < events.length - 1 && (
              <div style={{ width: 2, flex: 1, background: '#E5E7EB', minHeight: 24 }} />
            )}
          </div>

          {/* Event details */}
          <div style={{ paddingBottom: 20 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4 }}>
              <StatusBadge status={evt.status} size="sm" />
              {evt.location && (
                <span style={{ fontSize: '0.75rem', color: '#9CA3AF' }}>📍 {evt.location}</span>
              )}
            </div>
            {evt.description && (
              <div style={{ fontSize: '0.85rem', color: '#374151', marginBottom: 2 }}>{evt.description}</div>
            )}
            <div style={{ fontSize: '0.75rem', color: '#9CA3AF' }}>
              {evt.timestamp ? format(new Date(evt.timestamp), 'dd MMM yyyy, HH:mm:ss') : ''}
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

export default function OrderDetailPage() {
  const { order_id } = useParams();
  const dispatch = useDispatch();
  const navigate = useNavigate();

  const order = useSelector(selectSelectedOrder);
  const loading = useSelector(selectOrdersLoading);
  const submitting = useSelector(selectOrdersSubmitting);
  const trackingData = useSelector(selectTrackingData(order_id));

  const [cancelModal, setCancelModal] = useState(false);
  const [cancelReason, setCancelReason] = useState('');
  const [trackingLoading, setTrackingLoading] = useState(false);

  useEffect(() => {
    dispatch(fetchOrder(order_id));
  }, [order_id, dispatch]);

  const handleTrack = async () => {
    setTrackingLoading(true);
    try {
      await dispatch(trackOrder(order_id)).unwrap();
      toast.success('Tracking refreshed');
    } catch {
      toast.error('Failed to fetch tracking');
    } finally {
      setTrackingLoading(false);
    }
  };

  const handleCancel = async () => {
    try {
      await dispatch(cancelOrder({ orderId: order_id, reason: cancelReason || 'Customer request' })).unwrap();
      toast.success('Order cancelled');
      setCancelModal(false);
    } catch (err) {
      toast.error(err?.message || 'Cancel failed');
    }
  };

  if (loading || !order) {
    return (
      <AppLayout title="Order Details">
        <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: 300 }}>
          <Spinner size={40} />
        </div>
      </AppLayout>
    );
  }

  const trackingEvents = trackingData?.tracking_history || order.tracking_history || [];
  const canCancel = !['DELIVERED', 'CANCELLED', 'RETURNED'].includes(order.status);

  return (
    <AppLayout title="Order Details">
      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 16, marginBottom: 24 }}>
        <Button variant="secondary" size="sm" onClick={() => navigate('/orders')}>
          ← Back
        </Button>
        <div style={{ flex: 1 }}>
          <h2 style={{ margin: 0, fontSize: '1.25rem', fontWeight: 800, color: '#111827' }}>
            {order.internal_order_id}
          </h2>
          <div style={{ fontSize: '0.8rem', color: '#9CA3AF', marginTop: 2 }}>
            ID: {order.id}
          </div>
        </div>
        <StatusBadge status={order.status} size="md" />
        {canCancel && (
          <Button variant="danger" size="sm" onClick={() => setCancelModal(true)}>
            Cancel Order
          </Button>
        )}
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20, marginBottom: 20 }}>
        {/* Shipment Info */}
        <Card>
          <h3 style={{ margin: '0 0 16px', fontSize: '0.95rem', fontWeight: 700 }}>Shipment Info</h3>
          <InfoRow label="Courier Partner" value={order.courier_partner} />
          <InfoRow label="Courier Order ID" value={order.courier_order_id} />
          <InfoRow label="AWB Number" value={order.awb_number} />
          <InfoRow label="Status" value={order.status} />
          <InfoRow label="Created" value={format(new Date(order.created_at), 'dd MMM yyyy, HH:mm')} />
          <InfoRow label="Updated" value={format(new Date(order.updated_at), 'dd MMM yyyy, HH:mm')} />
        </Card>

        {/* Package Info */}
        <Card>
          <h3 style={{ margin: '0 0 16px', fontSize: '0.95rem', fontWeight: 700 }}>Package Details</h3>
          <InfoRow label="Weight" value={order.package_details?.weight ? `${order.package_details.weight} kg` : null} />
          <InfoRow label="Declared Value" value={order.package_details?.declaredValue ? `₹${order.package_details.declaredValue}` : null} />
          <InfoRow label="Description" value={order.package_details?.description} />
          <InfoRow label="Items Count" value={order.package_details?.itemsCount} />
        </Card>
      </div>

      {/* Sender / Receiver */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20, marginBottom: 20 }}>
        <Card>
          <AddressBlock title="📤 Sender" contact={order.sender} />
        </Card>
        <Card>
          <AddressBlock title="📥 Receiver" contact={order.receiver} />
        </Card>
      </div>

      {/* Tracking */}
      <Card>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 20 }}>
          <h3 style={{ margin: 0, fontSize: '0.95rem', fontWeight: 700 }}>📍 Tracking Timeline</h3>
          <Button
            variant="ghost" size="sm"
            loading={trackingLoading}
            onClick={handleTrack}
          >
            Refresh Tracking
          </Button>
        </div>
        <TrackingTimeline events={trackingEvents} />
      </Card>

      {/* Cancel Modal */}
      <Modal isOpen={cancelModal} onClose={() => setCancelModal(false)} title="Cancel Order">
        <p style={{ margin: '0 0 16px', color: '#6B7280', fontSize: '0.875rem' }}>
          This will cancel the shipment with the courier. This action may be irreversible.
        </p>
        <Input
          label="Reason (optional)"
          placeholder="e.g. Customer requested cancellation"
          value={cancelReason}
          onChange={(e) => setCancelReason(e.target.value)}
          style={{ marginBottom: 20 }}
        />
        <div style={{ display: 'flex', gap: 12 }}>
          <Button variant="secondary" fullWidth onClick={() => setCancelModal(false)}>
            Keep Order
          </Button>
          <Button variant="danger" fullWidth loading={submitting} onClick={handleCancel}>
            Confirm Cancel
          </Button>
        </div>
      </Modal>
    </AppLayout>
  );
}

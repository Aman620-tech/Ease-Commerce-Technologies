import React, { useState, useEffect, useRef } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import {
  submitBulkOrders, pollBatchStatus,
  selectActiveBatch, selectBulkSubmitting, selectBulkPolling,
} from '../store/slices/bulkSlice';
import AppLayout from '../components/layout/AppLayout';
import { Card, Button, Spinner } from '../components/common/UI';
import StatusBadge from '../components/common/StatusBadge';
import toast from 'react-hot-toast';

const SAMPLE_ORDERS = Array.from({ length: 5 }, (_, i) => ({
  internal_order_id: `BULK-TEST-${Date.now()}-${i + 1}`,
  courier_partner: i % 2 === 0 ? 'mockcourier' : 'urbanebolt',
  sender: {
    name: 'Test Sender', phone: '9876543210',
    address: { line1: '42 MG Road', city: 'Mumbai', state: 'Maharashtra', pincode: '400001' },
  },
  receiver: {
    name: `Customer ${i + 1}`, phone: '9123456780',
    address: { line1: `${i + 1} Park Street`, city: 'Delhi', state: 'Delhi', pincode: '110001' },
  },
  package: { weight: 0.5 + i * 0.1, declared_value: 500 + i * 100, description: 'Test package' },
  payment_mode: 'PREPAID',
}));

function ProgressBar({ percent, status }) {
  const color = status === 'COMPLETED' ? '#22C55E' : status === 'PARTIAL' ? '#F59E0B' : '#4F46E5';
  return (
    <div style={{ background: '#F3F4F6', borderRadius: 8, height: 10, overflow: 'hidden' }}>
      <div style={{
        width: `${percent}%`, height: '100%', borderRadius: 8,
        background: color, transition: 'width 0.4s ease',
      }} />
    </div>
  );
}

export default function BulkOrdersPage() {
  const dispatch = useDispatch();
  const activeBatch = useSelector(selectActiveBatch);
  const submitting = useSelector(selectBulkSubmitting);
  const polling = useSelector(selectBulkPolling);

  const [jsonInput, setJsonInput] = useState(JSON.stringify(SAMPLE_ORDERS, null, 2));
  const [parseError, setParseError] = useState('');
  const [filter, setFilter] = useState('all');
  const pollIntervalRef = useRef(null);

  // ── Auto-poll while batch is in progress ────────────────────────────────────
  useEffect(() => {
    if (activeBatch && ['QUEUED', 'PROCESSING'].includes(activeBatch.status)) {
      pollIntervalRef.current = setInterval(() => {
        dispatch(pollBatchStatus(activeBatch.batch_id));
      }, 3000);
    } else {
      clearInterval(pollIntervalRef.current);
    }
    return () => clearInterval(pollIntervalRef.current);
  }, [activeBatch?.status, activeBatch?.batch_id, dispatch]);

  const handleSubmit = async () => {
    setParseError('');
    let orders;
    try {
      orders = JSON.parse(jsonInput);
      if (!Array.isArray(orders)) throw new Error('Must be a JSON array');
      if (orders.length === 0) throw new Error('Array cannot be empty');
      if (orders.length > 100) throw new Error('Maximum 100 orders per batch');
    } catch (e) {
      setParseError(e.message);
      return;
    }

    try {
      await dispatch(submitBulkOrders(orders)).unwrap();
      toast.success('Batch submitted! Processing in background...');
    } catch (err) {
      toast.error(err?.message || 'Failed to submit batch');
    }
  };

  const loadSample = () => {
    const fresh = SAMPLE_ORDERS.map((o, i) => ({
      ...o,
      internal_order_id: `BULK-${Date.now()}-${i + 1}`,
    }));
    setJsonInput(JSON.stringify(fresh, null, 2));
    setParseError('');
  };

  const filteredResults = activeBatch?.results?.filter((r) => {
    if (filter === 'success') return r.success;
    if (filter === 'failed') return !r.success;
    return true;
  }) || [];

  const BATCH_STATUS_COLOR = {
    QUEUED: '#F59E0B', PROCESSING: '#3B82F6', COMPLETED: '#22C55E', PARTIAL: '#F97316', FAILED: '#EF4444',
  };

  return (
    <AppLayout title="Bulk Orders">
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20, alignItems: 'start' }}>

        {/* ── Left: Submit panel ── */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <Card>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
              <h3 style={{ margin: 0, fontSize: '1rem', fontWeight: 700 }}>📋 Batch Payload (JSON)</h3>
              <Button variant="secondary" size="sm" onClick={loadSample}>
                Load Sample (5 orders)
              </Button>
            </div>

            <div style={{
              background: '#1E1E2E', borderRadius: 10, padding: 4,
              marginBottom: 12, position: 'relative',
            }}>
              <textarea
                value={jsonInput}
                onChange={(e) => { setJsonInput(e.target.value); setParseError(''); }}
                style={{
                  width: '100%', minHeight: 340, background: 'transparent',
                  border: 'none', color: '#E2E8F0', fontFamily: 'monospace',
                  fontSize: '0.78rem', lineHeight: 1.5, outline: 'none',
                  resize: 'vertical', padding: 12, boxSizing: 'border-box',
                }}
                spellCheck={false}
              />
            </div>

            {parseError && (
              <div style={{
                background: '#FEE2E2', border: '1px solid #FECACA',
                borderRadius: 8, padding: '8px 12px',
                color: '#991B1B', fontSize: '0.8rem', marginBottom: 12,
              }}>
                ⚠️ {parseError}
              </div>
            )}

            <div style={{
              background: '#F0FDF4', borderRadius: 8, padding: '10px 14px',
              fontSize: '0.8rem', color: '#166534', marginBottom: 16,
            }}>
              💡 Max 100 orders per batch · Each order can use a different courier · Duplicate order IDs are automatically handled
            </div>

            <Button fullWidth size="lg" loading={submitting} onClick={handleSubmit}>
              🚀 Submit Batch
            </Button>
          </Card>

          {/* Schema hint */}
          <Card>
            <h4 style={{ margin: '0 0 10px', fontSize: '0.85rem', fontWeight: 700, color: '#374151' }}>
              Required Fields per Order
            </h4>
            <ul style={{ margin: 0, paddingLeft: 20, fontSize: '0.8rem', color: '#6B7280', lineHeight: 2 }}>
              <li><code>internal_order_id</code> — unique idempotency key</li>
              <li><code>courier_partner</code> — <code>urbanebolt</code> or <code>mockcourier</code></li>
              <li><code>sender.name</code>, <code>sender.phone</code>, <code>sender.address</code></li>
              <li><code>receiver.name</code>, <code>receiver.phone</code>, <code>receiver.address.pincode</code></li>
              <li><code>package.weight</code> — in kg</li>
            </ul>
          </Card>
        </div>

        {/* ── Right: Batch status panel ── */}
        <div>
          {!activeBatch ? (
            <Card>
              <div style={{ textAlign: 'center', padding: '48px 24px', color: '#9CA3AF' }}>
                <div style={{ fontSize: '3rem', marginBottom: 12 }}>🗂️</div>
                <div style={{ fontWeight: 600, marginBottom: 8, color: '#374151' }}>No active batch</div>
                <div style={{ fontSize: '0.85rem' }}>Submit a batch to see real-time progress here</div>
              </div>
            </Card>
          ) : (
            <Card>
              {/* Batch header */}
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 20 }}>
                <div>
                  <div style={{ fontSize: '0.75rem', color: '#9CA3AF', marginBottom: 4 }}>Batch ID</div>
                  <div style={{ fontFamily: 'monospace', fontWeight: 700, fontSize: '0.9rem', color: '#111827' }}>
                    {activeBatch.batch_id}
                  </div>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  {['QUEUED', 'PROCESSING'].includes(activeBatch.status) && (
                    <Spinner size={16} />
                  )}
                  <span style={{
                    padding: '4px 12px', borderRadius: 20, fontWeight: 700,
                    fontSize: '0.8rem', background: `${BATCH_STATUS_COLOR[activeBatch.status]}22`,
                    color: BATCH_STATUS_COLOR[activeBatch.status],
                  }}>
                    {activeBatch.status}
                  </span>
                </div>
              </div>

              {/* Progress */}
              <div style={{ marginBottom: 20 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8, fontSize: '0.8rem' }}>
                  <span style={{ color: '#6B7280' }}>Progress</span>
                  <span style={{ fontWeight: 700 }}>{activeBatch.progress_percent ?? 0}%</span>
                </div>
                <ProgressBar percent={activeBatch.progress_percent ?? 0} status={activeBatch.status} />
              </div>

              {/* Stats */}
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 12, marginBottom: 20 }}>
                {[
                  { label: 'Total', value: activeBatch.total_orders, color: '#374151' },
                  { label: '✅ Succeeded', value: activeBatch.succeeded, color: '#16A34A' },
                  { label: '❌ Failed', value: activeBatch.failed, color: '#DC2626' },
                ].map((s) => (
                  <div key={s.label} style={{
                    background: '#F9FAFB', borderRadius: 8,
                    padding: '12px', textAlign: 'center',
                  }}>
                    <div style={{ fontSize: '1.5rem', fontWeight: 800, color: s.color }}>{s.value}</div>
                    <div style={{ fontSize: '0.75rem', color: '#9CA3AF' }}>{s.label}</div>
                  </div>
                ))}
              </div>

              {/* Per-order results */}
              <div>
                <div style={{ display: 'flex', gap: 8, marginBottom: 12 }}>
                  {['all', 'success', 'failed'].map((f) => (
                    <button
                      key={f}
                      onClick={() => setFilter(f)}
                      style={{
                        padding: '4px 12px', borderRadius: 20, fontSize: '0.75rem',
                        fontWeight: 600, cursor: 'pointer', border: 'none',
                        background: filter === f ? '#4F46E5' : '#F3F4F6',
                        color: filter === f ? '#fff' : '#6B7280',
                      }}
                    >
                      {f.charAt(0).toUpperCase() + f.slice(1)}
                    </button>
                  ))}
                </div>

                <div style={{ maxHeight: 320, overflowY: 'auto' }}>
                  {filteredResults.map((r, i) => (
                    <div key={i} style={{
                      display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between',
                      padding: '10px 0', borderBottom: '1px solid #F9FAFB', gap: 8,
                    }}>
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <div style={{
                          fontWeight: 700, fontSize: '0.85rem', color: '#374151',
                          overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap',
                        }}>
                          {r.internal_order_id}
                        </div>
                        {!r.success && r.error && (
                          <div style={{ fontSize: '0.75rem', color: '#EF4444', marginTop: 2 }}>
                            {r.error}
                          </div>
                        )}
                        {r.success && r.order_id && (
                          <div style={{ fontSize: '0.75rem', color: '#9CA3AF', marginTop: 2, fontFamily: 'monospace' }}>
                            {r.order_id}
                          </div>
                        )}
                      </div>
                      <span style={{
                        fontSize: '0.75rem', fontWeight: 700, flexShrink: 0,
                        color: r.success ? '#16A34A' : '#DC2626',
                      }}>
                        {r.success ? '✅ OK' : '❌ Failed'}
                      </span>
                    </div>
                  ))}
                  {filteredResults.length === 0 && (
                    <div style={{ textAlign: 'center', padding: '24px', color: '#9CA3AF', fontSize: '0.85rem' }}>
                      {activeBatch.status === 'QUEUED' ? 'Processing...' : 'No results yet'}
                    </div>
                  )}
                </div>
              </div>
            </Card>
          )}
        </div>
      </div>
    </AppLayout>
  );
}

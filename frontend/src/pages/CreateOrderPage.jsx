import React, { useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { useNavigate } from 'react-router-dom';
import { createOrder, selectOrdersSubmitting } from '../store/slices/ordersSlice';
import AppLayout from '../components/layout/AppLayout';
import { Card, Button, Input, Select } from '../components/common/UI';
import toast from 'react-hot-toast';

const COURIER_OPTIONS = [
  { value: '', label: 'Select courier...' },
  { value: 'urbanebolt', label: 'UrbaneBolt' },
  { value: 'mockcourier', label: 'MockCourier (Test)' },
];

const PAYMENT_OPTIONS = [
  { value: 'PREPAID', label: 'Prepaid' },
  { value: 'COD', label: 'Cash on Delivery' },
];

const initialAddress = { line1: '', line2: '', city: '', state: '', pincode: '' };
const initialContact = { name: '', phone: '', email: '', address: { ...initialAddress } };

export default function CreateOrderPage() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const submitting = useSelector(selectOrdersSubmitting);

  const [form, setForm] = useState({
    internal_order_id: `ORD-${Date.now()}`,
    courier_partner: '',
    sender: { ...initialContact, address: { ...initialAddress } },
    receiver: { ...initialContact, address: { ...initialAddress } },
    package: { weight: '', declared_value: '', description: '', items_count: 1 },
    payment_mode: 'PREPAID',
    cod_amount: 0,
  });

  const [errors, setErrors] = useState({});

  const setNested = (path, value) => {
    const keys = path.split('.');
    setForm((prev) => {
      const next = { ...prev };
      let ref = next;
      for (let i = 0; i < keys.length - 1; i++) {
        ref[keys[i]] = { ...ref[keys[i]] };
        ref = ref[keys[i]];
      }
      ref[keys[keys.length - 1]] = value;
      return next;
    });
    // Clear error for this field
    setErrors((prev) => {
      const next = { ...prev };
      delete next[path];
      return next;
    });
  };

  const validate = () => {
    const errs = {};
    if (!form.internal_order_id) errs['internal_order_id'] = 'Required';
    if (!form.courier_partner) errs['courier_partner'] = 'Required';
    if (!form.sender.name) errs['sender.name'] = 'Required';
    if (!form.sender.phone || !/^[6-9]\d{9}$/.test(form.sender.phone)) errs['sender.phone'] = 'Valid 10-digit mobile required';
    if (!form.sender.address.line1) errs['sender.address.line1'] = 'Required';
    if (!form.sender.address.city) errs['sender.address.city'] = 'Required';
    if (!form.sender.address.state) errs['sender.address.state'] = 'Required';
    if (!form.sender.address.pincode) errs['sender.address.pincode'] = 'Required';
    if (!form.receiver.name) errs['receiver.name'] = 'Required';
    if (!form.receiver.phone || !/^[6-9]\d{9}$/.test(form.receiver.phone)) errs['receiver.phone'] = 'Valid 10-digit mobile required';
    if (!form.receiver.address.pincode) errs['receiver.address.pincode'] = 'Required';
    if (!form.package.weight || isNaN(form.package.weight)) errs['package.weight'] = 'Valid weight required';
    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validate()) {
      toast.error('Please fix validation errors');
      return;
    }

    try {
      const result = await dispatch(createOrder({
        ...form,
        package: {
          ...form.package,
          weight: parseFloat(form.package.weight),
          declared_value: parseFloat(form.package.declared_value) || undefined,
          items_count: parseInt(form.package.items_count) || 1,
        },
        cod_amount: parseFloat(form.cod_amount) || 0,
      })).unwrap();

      toast.success('Order created successfully!');
      navigate(`/orders/${result.id}`);
    } catch (err) {
      toast.error(err?.message || 'Failed to create order');
    }
  };

  const SectionHeader = ({ children }) => (
    <h3 style={{
      margin: '0 0 16px', padding: '0 0 10px',
      borderBottom: '1px solid #F3F4F6',
      fontSize: '0.95rem', fontWeight: 700, color: '#374151',
    }}>{children}</h3>
  );

  const grid2 = { display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 };

  return (
    <AppLayout title="Create Order">
      <div style={{ maxWidth: 820, margin: '0 auto' }}>
        <form onSubmit={handleSubmit}>
          {/* Basic Info */}
          <Card style={{ marginBottom: 20 }}>
            <SectionHeader>📋 Order Details</SectionHeader>
            <div style={grid2}>
              <Input
                label="Internal Order ID"
                value={form.internal_order_id}
                onChange={(e) => setNested('internal_order_id', e.target.value)}
                error={errors['internal_order_id']}
                required
              />
              <Select
                label="Courier Partner"
                options={COURIER_OPTIONS}
                value={form.courier_partner}
                onChange={(e) => setNested('courier_partner', e.target.value)}
                error={errors['courier_partner']}
                required
              />
            </div>
          </Card>

          {/* Sender */}
          <Card style={{ marginBottom: 20 }}>
            <SectionHeader>📤 Sender Details</SectionHeader>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 16, marginBottom: 16 }}>
              <Input label="Name" value={form.sender.name} onChange={(e) => setNested('sender.name', e.target.value)} error={errors['sender.name']} required />
              <Input label="Phone" value={form.sender.phone} onChange={(e) => setNested('sender.phone', e.target.value)} error={errors['sender.phone']} placeholder="9876543210" required />
              <Input label="Email" type="email" value={form.sender.email} onChange={(e) => setNested('sender.email', e.target.value)} />
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr 1fr 1fr', gap: 16 }}>
              <Input label="Address Line 1" value={form.sender.address.line1} onChange={(e) => setNested('sender.address.line1', e.target.value)} error={errors['sender.address.line1']} required />
              <Input label="City" value={form.sender.address.city} onChange={(e) => setNested('sender.address.city', e.target.value)} error={errors['sender.address.city']} required />
              <Input label="State" value={form.sender.address.state} onChange={(e) => setNested('sender.address.state', e.target.value)} error={errors['sender.address.state']} required />
              <Input label="Pincode" value={form.sender.address.pincode} onChange={(e) => setNested('sender.address.pincode', e.target.value)} error={errors['sender.address.pincode']} required />
            </div>
          </Card>

          {/* Receiver */}
          <Card style={{ marginBottom: 20 }}>
            <SectionHeader>📥 Receiver Details</SectionHeader>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 16, marginBottom: 16 }}>
              <Input label="Name" value={form.receiver.name} onChange={(e) => setNested('receiver.name', e.target.value)} error={errors['receiver.name']} required />
              <Input label="Phone" value={form.receiver.phone} onChange={(e) => setNested('receiver.phone', e.target.value)} error={errors['receiver.phone']} placeholder="9876543210" required />
              <Input label="Email" type="email" value={form.receiver.email} onChange={(e) => setNested('receiver.email', e.target.value)} />
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr 1fr 1fr', gap: 16 }}>
              <Input label="Address Line 1" value={form.receiver.address.line1} onChange={(e) => setNested('receiver.address.line1', e.target.value)} />
              <Input label="City" value={form.receiver.address.city} onChange={(e) => setNested('receiver.address.city', e.target.value)} />
              <Input label="State" value={form.receiver.address.state} onChange={(e) => setNested('receiver.address.state', e.target.value)} />
              <Input label="Pincode" value={form.receiver.address.pincode} onChange={(e) => setNested('receiver.address.pincode', e.target.value)} error={errors['receiver.address.pincode']} required />
            </div>
          </Card>

          {/* Package + Payment */}
          <Card style={{ marginBottom: 24 }}>
            <SectionHeader>📦 Package & Payment</SectionHeader>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 16, marginBottom: 16 }}>
              <Input label="Weight (kg)" type="number" step="0.01" min="0.01" value={form.package.weight} onChange={(e) => setNested('package.weight', e.target.value)} error={errors['package.weight']} required />
              <Input label="Declared Value (₹)" type="number" value={form.package.declared_value} onChange={(e) => setNested('package.declared_value', e.target.value)} />
              <Input label="Items Count" type="number" min="1" value={form.package.items_count} onChange={(e) => setNested('package.items_count', e.target.value)} />
              <Input label="Description" value={form.package.description} onChange={(e) => setNested('package.description', e.target.value)} />
            </div>
            <div style={grid2}>
              <Select
                label="Payment Mode"
                options={PAYMENT_OPTIONS}
                value={form.payment_mode}
                onChange={(e) => setNested('payment_mode', e.target.value)}
              />
              {form.payment_mode === 'COD' && (
                <Input
                  label="COD Amount (₹)"
                  type="number"
                  min="0"
                  value={form.cod_amount}
                  onChange={(e) => setNested('cod_amount', e.target.value)}
                />
              )}
            </div>
          </Card>

          {/* Actions */}
          <div style={{ display: 'flex', gap: 12, justifyContent: 'flex-end' }}>
            <Button variant="secondary" type="button" onClick={() => navigate('/orders')}>
              Cancel
            </Button>
            <Button type="submit" loading={submitting} size="lg">
              🚀 Create Order
            </Button>
          </div>
        </form>
      </div>
    </AppLayout>
  );
}

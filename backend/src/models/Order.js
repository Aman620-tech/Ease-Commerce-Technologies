module.exports = (sequelize, DataTypes) => {
  const Order = sequelize.define(
    'Order',
    {
      id: {
        type: DataTypes.UUID,
        defaultValue: DataTypes.UUIDV4,
        primaryKey: true,
      },
      // Caller-supplied idempotency key — unique per order
      internal_order_id: {
        type: DataTypes.STRING(100),
        allowNull: false,
        unique: true,
        comment: 'Caller-provided idempotency key; e.g. ORD-20240101-001',
      },
      // Which courier handled this order
      courier_partner: {
        type: DataTypes.STRING(50),
        allowNull: false,
        comment: 'e.g. urbanebolt, delhivery, mockcourier',
      },
      // Identifiers returned by the courier
      courier_order_id: {
        type: DataTypes.STRING(200),
        allowNull: true,
        comment: "Courier's own order/shipment ID",
      },
      awb_number: {
        type: DataTypes.STRING(100),
        allowNull: true,
        comment: 'Air Waybill / tracking number from courier',
      },
      // Shipment lifecycle state
      status: {
        type: DataTypes.ENUM(
          'PENDING',
          'CREATED',
          'PICKED_UP',
          'IN_TRANSIT',
          'OUT_FOR_DELIVERY',
          'DELIVERED',
          'CANCELLED',
          'FAILED',
          'RETURN_IN_TRANSIT',
          'RETURNED',
        ),
        defaultValue: 'PENDING',
        allowNull: false,
      },
      // Full audit trail — stored as JSONB for efficient querying
      request_payload: {
        type: DataTypes.JSONB,
        allowNull: true,
        comment: 'Exact payload sent to courier API',
      },
      response_payload: {
        type: DataTypes.JSONB,
        allowNull: true,
        comment: 'Exact response received from courier API',
      },
      error_details: {
        type: DataTypes.JSONB,
        allowNull: true,
        comment: 'Stored on failure for reconciliation',
      },
      // Batch processing linkage
      batch_id: {
        type: DataTypes.UUID,
        allowNull: true,
        references: { model: 'bulk_batches', key: 'id' },
        comment: 'Set when order was created via bulk endpoint',
      },
      // Normalized shipment details stored on our side
      sender: {
        type: DataTypes.JSONB,
        allowNull: true,
      },
      receiver: {
        type: DataTypes.JSONB,
        allowNull: true,
      },
      package_details: {
        type: DataTypes.JSONB,
        allowNull: true,
      },
      metadata: {
        type: DataTypes.JSONB,
        allowNull: true,
        defaultValue: {},
        comment: 'Extra courier-agnostic fields',
      },
    },
    {
      tableName: 'orders',
      indexes: [
        { unique: true, fields: ['internal_order_id'] },
        { fields: ['courier_partner'] },
        { fields: ['status'] },
        { fields: ['awb_number'] },
        { fields: ['batch_id'] },
        { fields: ['created_at'] },
      ],
    },
  );

  Order.associate = (models) => {
    Order.hasMany(models.TrackingHistory, {
      foreignKey: 'order_id',
      as: 'tracking_history',
      onDelete: 'CASCADE',
    });
    Order.belongsTo(models.BulkBatch, {
      foreignKey: 'batch_id',
      as: 'batch',
    });
  };

  return Order;
};

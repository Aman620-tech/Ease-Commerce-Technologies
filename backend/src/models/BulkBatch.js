module.exports = (sequelize, DataTypes) => {
  const BulkBatch = sequelize.define(
    'BulkBatch',
    {
      id: {
        type: DataTypes.UUID,
        defaultValue: DataTypes.UUIDV4,
        primaryKey: true,
      },
      batch_id: {
        type: DataTypes.STRING(100),
        allowNull: false,
        unique: true,
        comment: 'Human-readable batch reference: BATCH-<timestamp>-<random>',
      },
      total_orders: {
        type: DataTypes.INTEGER,
        allowNull: false,
        defaultValue: 0,
      },
      processed: {
        type: DataTypes.INTEGER,
        defaultValue: 0,
        comment: 'Orders that have been attempted (success + failure)',
      },
      succeeded: {
        type: DataTypes.INTEGER,
        defaultValue: 0,
      },
      failed: {
        type: DataTypes.INTEGER,
        defaultValue: 0,
      },
      status: {
        type: DataTypes.ENUM('QUEUED', 'PROCESSING', 'COMPLETED', 'PARTIAL'),
        defaultValue: 'QUEUED',
        comment: 'PARTIAL = some succeeded, some failed; COMPLETED = all succeeded',
      },
      results: {
        type: DataTypes.JSONB,
        defaultValue: [],
        comment: 'Array of { internal_order_id, success, order_id?, error? }',
      },
      submitted_by: {
        type: DataTypes.UUID,
        allowNull: true,
        comment: 'User ID that submitted this batch',
      },
    },
    {
      tableName: 'bulk_batches',
      indexes: [
        { unique: true, fields: ['batch_id'] },
        { fields: ['status'] },
        { fields: ['created_at'] },
      ],
    },
  );

  BulkBatch.associate = (models) => {
    BulkBatch.hasMany(models.Order, {
      foreignKey: 'batch_id',
      as: 'orders',
    });
  };

  return BulkBatch;
};

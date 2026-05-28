module.exports = (sequelize, DataTypes) => {
  const TrackingHistory = sequelize.define(
    'TrackingHistory',
    {
      id: {
        type: DataTypes.UUID,
        defaultValue: DataTypes.UUIDV4,
        primaryKey: true,
      },
      order_id: {
        type: DataTypes.UUID,
        allowNull: false,
        references: { model: 'orders', key: 'id' },
        onDelete: 'CASCADE',
      },
      status: {
        type: DataTypes.STRING(50),
        allowNull: false,
        comment: 'Normalized status string (matches Order.status ENUM)',
      },
      courier_status: {
        type: DataTypes.STRING(100),
        allowNull: true,
        comment: "Raw status string returned by the courier (before normalization)",
      },
      location: {
        type: DataTypes.STRING(255),
        allowNull: true,
      },
      description: {
        type: DataTypes.TEXT,
        allowNull: true,
        comment: 'Human-readable status description from courier',
      },
      courier_timestamp: {
        type: DataTypes.DATE,
        allowNull: true,
        comment: "Timestamp as reported by the courier (may differ from created_at)",
      },
      raw_payload: {
        type: DataTypes.JSONB,
        allowNull: true,
        comment: 'Complete raw event payload from courier for debugging',
      },
    },
    {
      tableName: 'tracking_history',
      updatedAt: false, // Append-only: we only ever insert, never update
      indexes: [
        { fields: ['order_id'] },
        { fields: ['status'] },
        { fields: ['courier_timestamp'] },
        { fields: ['created_at'] },
      ],
    },
  );

  // ── Associations ────────────────────────────────────────────────────────────
  TrackingHistory.associate = (models) => {
    TrackingHistory.belongsTo(models.Order, {
      foreignKey: 'order_id',
      as: 'order',
    });
  };

  return TrackingHistory;
};

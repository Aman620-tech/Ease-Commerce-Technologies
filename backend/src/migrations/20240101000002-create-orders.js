'use strict';

module.exports = {
  async up(queryInterface, Sequelize) {
    // ── bulk_batches (must exist before orders FK) ─────────────────────────────
    await queryInterface.createTable('bulk_batches', {
      id: {
        type: Sequelize.UUID,
        defaultValue: Sequelize.UUIDV4,
        primaryKey: true,
      },
      batch_id: {
        type: Sequelize.STRING(100),
        allowNull: false,
        unique: true,
      },
      total_orders: {
        type: Sequelize.INTEGER,
        defaultValue: 0,
      },
      processed: {
        type: Sequelize.INTEGER,
        defaultValue: 0,
      },
      succeeded: {
        type: Sequelize.INTEGER,
        defaultValue: 0,
      },
      failed: {
        type: Sequelize.INTEGER,
        defaultValue: 0,
      },
      status: {
        type: Sequelize.ENUM('QUEUED', 'PROCESSING', 'COMPLETED', 'PARTIAL'),
        defaultValue: 'QUEUED',
      },
      results: {
        type: Sequelize.JSONB,
        defaultValue: [],
      },
      submitted_by: {
        type: Sequelize.UUID,
        allowNull: true,
      },
      created_at: {
        type: Sequelize.DATE,
        allowNull: false,
        defaultValue: Sequelize.literal('CURRENT_TIMESTAMP'),
      },
      updated_at: {
        type: Sequelize.DATE,
        allowNull: false,
        defaultValue: Sequelize.literal('CURRENT_TIMESTAMP'),
      },
    });

    await queryInterface.addIndex('bulk_batches', ['batch_id'], { unique: true });
    await queryInterface.addIndex('bulk_batches', ['status']);

    // ── orders ─────────────────────────────────────────────────────────────────
    await queryInterface.createTable('orders', {
      id: {
        type: Sequelize.UUID,
        defaultValue: Sequelize.UUIDV4,
        primaryKey: true,
      },
      internal_order_id: {
        type: Sequelize.STRING(100),
        allowNull: false,
        unique: true,
      },
      courier_partner: {
        type: Sequelize.STRING(50),
        allowNull: false,
      },
      courier_order_id: {
        type: Sequelize.STRING(200),
        allowNull: true,
      },
      awb_number: {
        type: Sequelize.STRING(100),
        allowNull: true,
      },
      status: {
        type: Sequelize.ENUM(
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
      },
      request_payload: {
        type: Sequelize.JSONB,
        allowNull: true,
      },
      response_payload: {
        type: Sequelize.JSONB,
        allowNull: true,
      },
      error_details: {
        type: Sequelize.JSONB,
        allowNull: true,
      },
      batch_id: {
        type: Sequelize.UUID,
        allowNull: true,
        references: { model: 'bulk_batches', key: 'id' },
        onDelete: 'SET NULL',
      },
      sender: {
        type: Sequelize.JSONB,
        allowNull: true,
      },
      receiver: {
        type: Sequelize.JSONB,
        allowNull: true,
      },
      package_details: {
        type: Sequelize.JSONB,
        allowNull: true,
      },
      metadata: {
        type: Sequelize.JSONB,
        defaultValue: {},
      },
      created_at: {
        type: Sequelize.DATE,
        allowNull: false,
        defaultValue: Sequelize.literal('CURRENT_TIMESTAMP'),
      },
      updated_at: {
        type: Sequelize.DATE,
        allowNull: false,
        defaultValue: Sequelize.literal('CURRENT_TIMESTAMP'),
      },
    });

    await queryInterface.addIndex('orders', ['internal_order_id'], { unique: true });
    await queryInterface.addIndex('orders', ['courier_partner']);
    await queryInterface.addIndex('orders', ['status']);
    await queryInterface.addIndex('orders', ['awb_number']);
    await queryInterface.addIndex('orders', ['batch_id']);
    await queryInterface.addIndex('orders', ['created_at']);
  },

  async down(queryInterface) {
    await queryInterface.dropTable('orders');
    await queryInterface.dropTable('bulk_batches');
    await queryInterface.sequelize.query('DROP TYPE IF EXISTS "enum_orders_status"');
    await queryInterface.sequelize.query('DROP TYPE IF EXISTS "enum_bulk_batches_status"');
  },
};

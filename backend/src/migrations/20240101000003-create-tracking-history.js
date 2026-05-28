'use strict';

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable('tracking_history', {
      id: {
        type: Sequelize.UUID,
        defaultValue: Sequelize.UUIDV4,
        primaryKey: true,
      },
      order_id: {
        type: Sequelize.UUID,
        allowNull: false,
        references: { model: 'orders', key: 'id' },
        onDelete: 'CASCADE',
      },
      status: {
        type: Sequelize.STRING(50),
        allowNull: false,
      },
      courier_status: {
        type: Sequelize.STRING(100),
        allowNull: true,
      },
      location: {
        type: Sequelize.STRING(255),
        allowNull: true,
      },
      description: {
        type: Sequelize.TEXT,
        allowNull: true,
      },
      courier_timestamp: {
        type: Sequelize.DATE,
        allowNull: true,
      },
      raw_payload: {
        type: Sequelize.JSONB,
        allowNull: true,
      },
      // No updated_at — this is append-only
      created_at: {
        type: Sequelize.DATE,
        allowNull: false,
        defaultValue: Sequelize.literal('CURRENT_TIMESTAMP'),
      },
    });

    await queryInterface.addIndex('tracking_history', ['order_id']);
    await queryInterface.addIndex('tracking_history', ['status']);
    await queryInterface.addIndex('tracking_history', ['created_at']);

    // Prevent future UPDATEs at the DB level (belt-and-suspenders for append-only)
    await queryInterface.sequelize.query(`
      CREATE RULE no_update_tracking AS ON UPDATE TO tracking_history DO INSTEAD NOTHING;
    `);
  },

  async down(queryInterface) {
    await queryInterface.sequelize.query('DROP RULE IF EXISTS no_update_tracking ON tracking_history');
    await queryInterface.dropTable('tracking_history');
  },
};

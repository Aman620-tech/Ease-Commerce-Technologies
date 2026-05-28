'use strict';
const bcrypt = require('bcryptjs');
const { v4: uuidv4 } = require('uuid');

module.exports = {
  async up(queryInterface) {
    const password = await bcrypt.hash('Admin@123!', 12);

    await queryInterface.bulkInsert('users', [
      {
        id: uuidv4(),
        name: 'Platform Admin',
        email: 'admin@courierplatform.com',
        password,
        role: 'admin',
        is_active: true,
        created_at: new Date(),
        updated_at: new Date(),
      },
      {
        id: uuidv4(),
        name: 'Developer User',
        email: 'developer@courierplatform.com',
        password: await bcrypt.hash('Dev@123!', 12),
        role: 'developer',
        is_active: true,
        created_at: new Date(),
        updated_at: new Date(),
      },
    ]);
  },

  async down(queryInterface) {
    await queryInterface.bulkDelete('users', {
      email: ['admin@courierplatform.com', 'developer@courierplatform.com'],
    });
  },
};

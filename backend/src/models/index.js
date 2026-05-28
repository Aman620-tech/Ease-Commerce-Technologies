const { Sequelize, DataTypes } = require('sequelize');
const path = require('path');
const fs = require('fs');
const dbConfig = require('../config/database');
const env = require('../config/env');
const logger = require('../config/logger');

const config = dbConfig[env.NODE_ENV];

const sequelize = new Sequelize(config.database, config.username, config.password, config);

const db = { sequelize, Sequelize };

// ── Auto-import all model files in this directory ─────────────────────────────
fs
  .readdirSync(__dirname)
  .filter((file) => file !== 'index.js' && file.endsWith('.js'))
  .forEach((file) => {
    const model = require(path.join(__dirname, file));
    // Each model file exports a factory function: (sequelize, DataTypes) => Model
    if (typeof model === 'function') {
      const instance = model(sequelize, DataTypes);
      db[instance.name] = instance;
    }
  });

// ── Register associations ─────────────────────────────────────────────────────
Object.keys(db).forEach((modelName) => {
  if (db[modelName].associate) {
    db[modelName].associate(db);
  }
});

// ── Test connection on startup ────────────────────────────────────────────────
async function testConnection() {
  try {
    await sequelize.authenticate();
    logger.info('PostgreSQL connection established successfully');
  } catch (err) {
    logger.error('Unable to connect to PostgreSQL', { error: err.message });
    throw err;
  }
}

db.testConnection = testConnection;

module.exports = db;

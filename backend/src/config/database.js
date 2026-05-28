const env = require('./env');

const baseConfig = {
  username: env.DB.USER,
  password: env.DB.PASSWORD,
  database: env.DB.NAME,
  host: env.DB.HOST,
  port: env.DB.PORT,
  dialect: 'postgres',
  logging: env.IS_DEVELOPMENT ? (msg) => require('./logger').debug(msg) : false,
  pool: {
    max: env.DB.POOL.MAX,
    min: env.DB.POOL.MIN,
    acquire: env.DB.POOL.ACQUIRE,
    idle: env.DB.POOL.IDLE,
  },
  define: {
    underscored: true,
    timestamps: true,
    createdAt: 'created_at',
    updatedAt: 'updated_at',
  },
};

module.exports = {
  development: baseConfig,
  test: {
    ...baseConfig,
    database: `${env.DB.NAME}_test`,
    logging: false,
  },
  production: {
    ...baseConfig,
    logging: false,
    dialectOptions: {
      ssl: {
        require: true,
        rejectUnauthorized: false,
      },
    },
  },
};

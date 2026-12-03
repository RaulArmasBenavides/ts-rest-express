import { Sequelize } from 'sequelize';

const db = new Sequelize(
  process.env.DB_NAME ?? 'spring',
  process.env.DB_USER ?? 'sa',
  process.env.DB_PASSWORD ?? 'sasasa',
  {
    host: process.env.DB_HOST ?? 'localhost',
    port: Number(process.env.DB_PORT ?? 3306),
    dialect: 'mysql',
    logging: false,
  },
);

export default db;

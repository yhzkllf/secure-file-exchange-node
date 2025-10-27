// models/index.js
const { Sequelize } = require('sequelize');
const path = require('path');

const sequelize = new Sequelize({
  dialect: 'sqlite',
  storage: path.join(__dirname, '../database.sqlite') // Path ke file DB
});

const db = {};

// Impor model
db.User = require('./user')(sequelize, Sequelize.DataTypes);
db.File = require('./file')(sequelize, Sequelize.DataTypes);
db.ReportData = require('./reportData')(sequelize, Sequelize.DataTypes);
db.Share = require('./share')(sequelize, Sequelize.DataTypes);

// Definisikan asosiasi antar model
Object.keys(db).forEach(modelName => {
  if (db[modelName].associate) {
    db[modelName].associate(db);
  }
});

db.sequelize = sequelize;
db.Sequelize = Sequelize;

module.exports = db;
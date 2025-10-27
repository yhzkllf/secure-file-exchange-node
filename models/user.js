// models/user.js
const bcrypt = require('bcryptjs');

module.exports = (sequelize, DataTypes) => {
  const User = sequelize.define('User', {
    username: {
      type: DataTypes.STRING,
      allowNull: false,
      unique: true
    },
    passwordHash: {
      type: DataTypes.STRING,
      allowNull: false
    }
  });

  // Method untuk set password (hashing)
  User.prototype.setPassword = async function(password) {
    this.passwordHash = await bcrypt.hash(password, 10);
  };

  // Method untuk cek password
  User.prototype.checkPassword = async function(password) {
    return bcrypt.compare(password, this.passwordHash);
  };

  User.associate = (models) => {
    User.hasMany(models.File, { foreignKey: 'uploaderId', as: 'files' });
    User.hasMany(models.Share, { foreignKey: 'sharedWithUserId', as: 'sharedFiles' });
  };

  return User;
};
// models/share.js
module.exports = (sequelize, DataTypes) => {
  const Share = sequelize.define('Share', {
    fileId: {
      type: DataTypes.INTEGER,
      allowNull: false,
      references: {
        model: 'Files',
        key: 'id'
      }
    },
    sharedWithUserId: {
      type: DataTypes.INTEGER,
      allowNull: false,
      references: {
        model: 'Users',
        key: 'id'
      }
    }
  }, {
    indexes: [
      // Tambahkan unique constraint
      { unique: true, fields: ['fileId', 'sharedWithUserId'] }
    ]
  });

  Share.associate = (models) => {
    Share.belongsTo(models.File, { foreignKey: 'fileId', as: 'fileShared' });
    Share.belongsTo(models.User, { foreignKey: 'sharedWithUserId', as: 'userSharedWith' });
  };

  return Share;
};
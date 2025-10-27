// models/reportData.js
module.exports = (sequelize, DataTypes) => {
  const ReportData = sequelize.define('ReportData', {
    fileId: {
      type: DataTypes.INTEGER,
      allowNull: false,
      references: {
        model: 'Files', // Nama tabel files
        key: 'id'
      }
    },
    encryptedContent: { // JSON report terenkripsi (sebagai hex string)
      type: DataTypes.TEXT,
      allowNull: false
    }
  });

  ReportData.associate = (models) => {
    ReportData.belongsTo(models.File, { foreignKey: 'fileId', as: 'file' });
  };

  return ReportData;
};
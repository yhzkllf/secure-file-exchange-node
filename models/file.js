// models/file.js
module.exports = (sequelize, DataTypes) => {
  const File = sequelize.define('File', {
    originalFilename: {
      type: DataTypes.STRING,
      allowNull: false
    },
    storedFilename: { // Gunakan UUID
      type: DataTypes.STRING,
      allowNull: false,
      unique: true
    },
    uploaderId: {
      type: DataTypes.INTEGER,
      allowNull: false,
      references: {
        model: 'Users', // Nama tabel users
        key: 'id'
      }
    },
    algorithm: { // 'AES', 'DES', 'RC4'
      type: DataTypes.STRING,
      allowNull: false
    },
    // --- Manajemen Kunci Sederhana (HANYA UNTUK TUGAS) ---
    encryptionKey: { // Disimpan sebagai hex
      type: DataTypes.STRING(128),
      allowNull: false
    },
    ivOrNonce: { // Disimpan sebagai hex
      type: DataTypes.STRING(64),
      allowNull: true
    }
  });

  File.associate = (models) => {
    File.belongsTo(models.User, { foreignKey: 'uploaderId', as: 'uploader' });
    File.hasOne(models.ReportData, { foreignKey: 'fileId', as: 'reportData' });
    File.hasMany(models.Share, { foreignKey: 'fileId', as: 'shares' });
  };

  return File;
};
// routes/files.js
const express = require('express');
const multer = require('multer');
const path = require('path');
const fs = require('fs').promises; // Gunakan fs promises
const { v4: uuidv4 } = require('uuid');
const { Op } = require('sequelize');
const { File, User, ReportData, Share } = require('../models');
const { generateKey, generateIv, encryptData, decryptData } = require('../utils/cryptoUtils');
const ExcelJS = require('exceljs'); // Atau 'xlsx' untuk membaca excel

const router = express.Router();

// Middleware autentikasi sederhana
const isAuthenticated = (req, res, next) => {
    if (req.session.userId) {
        return next();
    }
    res.status(401).json({ error: 'Akses ditolak. Silakan login.' });
};

// Konfigurasi Multer untuk menyimpan file ke memori
const storage = multer.memoryStorage();
const upload = multer({ storage: storage });

// Direktori Upload
const UPLOAD_DIR = path.join(__dirname, '../uploads');

// Pastikan direktori uploads ada
fs.mkdir(UPLOAD_DIR, { recursive: true }).catch(console.error);

// Rute untuk mengambil daftar file pengguna (milik sendiri & dibagikan)
router.get('/myfiles', isAuthenticated, async (req, res) => {
    const userId = req.session.userId;
    try {
        // Ambil file yang diupload oleh user
        const ownedFiles = await File.findAll({
            where: { uploaderId: userId },
            order: [['createdAt', 'DESC']], // Urutkan berdasarkan terbaru
            attributes: ['id', 'originalFilename', 'algorithm', 'createdAt'] // Hanya ambil data yg perlu
        });

        // Ambil file yang dibagikan ke user
        const sharedFiles = await Share.findAll({
            where: { sharedWithUserId: userId },
            include: [{
                model: File,
                as: 'fileShared',
                attributes: ['id', 'originalFilename', 'algorithm', 'createdAt'],
                include: [{ // Sertakan info uploader
                     model: User,
                     as: 'uploader',
                     attributes: ['username']
                }]
            }],
             order: [['createdAt', 'DESC']],
        });

        // Gabungkan dan format hasilnya
        const files = [
            ...ownedFiles.map(f => ({ ...f.toJSON(), isOwner: true })),
            ...sharedFiles.map(s => ({
                 ...s.fileShared.toJSON(),
                 isOwner: false,
                 sharedBy: s.fileShared.uploader.username // Tambahkan info siapa yg share
             }))
        ];

        // Sortir lagi gabungan berdasarkan tanggal (opsional jika order di query cukup)
        files.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));


        res.status(200).json({ files });

    } catch (error) {
        console.error('Error fetching user files:', error);
        res.status(500).json({ error: 'Gagal mengambil daftar file' });
    }
});

// Upload File (Req 2)
router.post('/upload', isAuthenticated, upload.single('file'), async (req, res) => {
    if (!req.file) {
        return res.status(400).json({ error: 'File diperlukan' });
    }
    const algorithm = req.body.algorithm || 'AES'; // Default AES
    const userId = req.session.userId;

    try {
        // 1. Generate Kunci & IV
        const key = generateKey(algorithm);
        const iv = generateIv(algorithm);

        // 2. Enkripsi data file
        const encryptedData = encryptData(req.file.buffer, algorithm, key, iv);

        // 3. Simpan file terenkripsi ke disk
        const storedFilename = uuidv4();
        const filePath = path.join(UPLOAD_DIR, storedFilename);
        await fs.writeFile(filePath, encryptedData);

        // 4. Simpan metadata ke DB
        const keyHex = key.toString('hex');
        const ivHex = iv ? iv.toString('hex') : null;

        const newFile = await File.create({
            originalFilename: req.file.originalname,
            storedFilename: storedFilename,
            uploaderId: userId,
            algorithm: algorithm.toUpperCase(),
            encryptionKey: keyHex,
            ivOrNonce: ivHex
        });

        // 5. Jika Excel, baca, enkripsi, dan simpan ke DB ReportData
        if (req.file.mimetype === 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' || req.file.mimetype === 'application/vnd.ms-excel') {
             const workbook = new ExcelJS.Workbook();
             await workbook.xlsx.load(req.file.buffer);
             const worksheet = workbook.worksheets[0]; // Ambil sheet pertama
             const reportJsonData = [];
             // Asumsikan baris pertama adalah header
             const headers = worksheet.getRow(1).values.slice(1); // Ambil header, abaikan kolom pertama jika kosong
             worksheet.eachRow((row, rowNumber) => {
                 if (rowNumber > 1) { // Mulai dari baris kedua
                     const rowData = {};
                     row.values.slice(1).forEach((value, index) => {
                        if (headers[index]){ // Pastikan header ada
                           rowData[headers[index]] = value;
                        }
                     });
                     reportJsonData.push(rowData);
                 }
             });

             const reportJsonString = JSON.stringify(reportJsonData);
             const encryptedReportJson = encryptData(Buffer.from(reportJsonString, 'utf-8'), algorithm, key, iv);

             await ReportData.create({
                 fileId: newFile.id,
                 encryptedContent: encryptedReportJson.toString('hex') // Simpan sebagai hex
             });
        }


        res.status(201).json({ message: 'File berhasil diupload dan dienkripsi', fileId: newFile.id });

    } catch (error) {
        console.error('Error upload file:', error);
        res.status(500).json({ error: 'Terjadi kesalahan server saat upload' });
    }
});


// Share File (Req 3)
router.post('/share', isAuthenticated, async (req, res) => {
    const { fileId, usernameToShareWith } = req.body;
    const userId = req.session.userId;

    if (!fileId || !usernameToShareWith) {
        return res.status(400).json({ error: 'fileId dan username penerima diperlukan' });
    }

    try {
        // Cari file dan pastikan user adalah pemilik
        const fileToShare = await File.findByPk(fileId);
        if (!fileToShare || fileToShare.uploaderId !== userId) {
            return res.status(404).json({ error: 'File tidak ditemukan atau Anda bukan pemilik' });
        }

        // Cari user penerima
        const userToShareWith = await User.findOne({ where: { username: usernameToShareWith } });
        if (!userToShareWith) {
            return res.status(404).json({ error: 'User penerima tidak ditemukan' });
        }
        if (userToShareWith.id === userId) {
             return res.status(400).json({ error: 'Tidak bisa berbagi file dengan diri sendiri' });
        }


        // Buat record share (akan gagal jika sudah ada karena unique constraint)
        await Share.create({
            fileId: fileId,
            sharedWithUserId: userToShareWith.id
        });

        res.status(200).json({ message: `File berhasil dibagikan dengan ${usernameToShareWith}` });

    } catch (error) {
        if (error.name === 'SequelizeUniqueConstraintError') {
            return res.status(400).json({ error: 'File sudah dibagikan dengan user ini' });
        }
        console.error('Error sharing file:', error);
        res.status(500).json({ error: 'Terjadi kesalahan server saat berbagi file' });
    }
});

// Download File (Req 4)
router.get('/download/:fileId', isAuthenticated, async (req, res) => {
    const fileId = req.params.fileId;
    const userId = req.session.userId;

    try {
        // Cari file
        const file = await File.findByPk(fileId);
        if (!file) {
            return res.status(404).json({ error: 'File tidak ditemukan' });
        }

        // Cek permission: pemilik atau dibagikan?
        const isOwner = file.uploaderId === userId;
        const isShared = await Share.findOne({
            where: { fileId: fileId, sharedWithUserId: userId }
        });

        if (!isOwner && !isShared) {
            return res.status(403).json({ error: 'Akses ditolak' });
        }

        // --- Akses Diberikan: Lakukan Dekripsi ---

        // 1. Ambil Kunci/IV dari DB (konversi dari hex ke Buffer)
        const key = Buffer.from(file.encryptionKey, 'hex');
        const iv = file.ivOrNonce ? Buffer.from(file.ivOrNonce, 'hex') : null;
        const algorithm = file.algorithm;

        // 2. Baca file terenkripsi dari disk
        const filePath = path.join(UPLOAD_DIR, file.storedFilename);
        const encryptedData = await fs.readFile(filePath);

        // 3. Dekripsi data
        const decryptedData = decryptData(encryptedData, algorithm, key, iv);

        // 4. Kirim file ke user
        res.setHeader('Content-Disposition', `attachment; filename="${file.originalFilename}"`);
        // Tentukan Content-Type berdasarkan ekstensi file atau simpan di DB
        res.setHeader('Content-Type', 'application/octet-stream'); // Default
        res.send(decryptedData);

    } catch (error) {
        console.error('Error download file:', error);
        // Mungkin terjadi jika kunci salah atau file rusak
        if (error.code === 'ENOENT') {
           return res.status(404).json({ error: 'File fisik tidak ditemukan di server' });
        }
        res.status(500).json({ error: 'Gagal mendekripsi atau mengambil file' });
    }
});


module.exports = router;
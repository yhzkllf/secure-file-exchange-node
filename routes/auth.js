// routes/auth.js
const express = require('express');
const { User } = require('../models');
const router = express.Router();

// Registrasi
router.post('/register', async (req, res) => {
    const { username, password } = req.body;
    if (!username || !password) {
        return res.status(400).json({ error: 'Username dan password diperlukan' });
    }
    try {
        const existingUser = await User.findOne({ where: { username } });
        if (existingUser) {
            return res.status(400).json({ error: 'Username sudah ada' });
        }
        const newUser = User.build({ username });
        await newUser.setPassword(password); // Hashing password
        await newUser.save();
        res.status(201).json({ message: 'Registrasi berhasil' });
    } catch (error) {
        console.error('Error registrasi:', error);
        res.status(500).json({ error: 'Terjadi kesalahan server' });
    }
});

// Login
router.post('/login', async (req, res) => {
    const { username, password } = req.body;
    if (!username || !password) {
        return res.status(400).json({ error: 'Username dan password diperlukan' });
    }
    try {
        const user = await User.findOne({ where: { username } });
        if (!user || !(await user.checkPassword(password))) {
            return res.status(401).json({ error: 'Username atau password salah' });
        }
        // Simpan user ID di session
        req.session.userId = user.id;
        res.status(200).json({ message: 'Login berhasil' });
    } catch (error) {
        console.error('Error login:', error);
        res.status(500).json({ error: 'Terjadi kesalahan server' });
    }
});

// Logout
router.post('/logout', (req, res) => {
    req.session.destroy(err => {
        if (err) {
            return res.status(500).json({ error: 'Gagal logout' });
        }
        res.status(200).json({ message: 'Logout berhasil' });
    });
});

module.exports = router;
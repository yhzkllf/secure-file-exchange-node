// server.js
const express = require('express');
const session = require('express-session');
const path = require('path');
const db = require('./models'); // Impor model Sequelize
const authRoutes = require('./routes/auth');
const fileRoutes = require('./routes/files');

const app = express();
const port = process.env.PORT || 3000;

// Middleware
app.use(express.json()); // Untuk parse JSON body
app.use(express.urlencoded({ extended: true })); // Untuk parse URL-encoded body
app.use(session({
    secret: 'ganti-dengan-kunci-rahasia-yang-kuat', // Ganti di file config
    resave: false,
    saveUninitialized: true,
    cookie: { secure: process.env.NODE_ENV === 'production' } // Gunakan secure cookie di production
}));

// Setup view engine jika menggunakan template (misal EJS atau Handlebars)
// app.set('view engine', 'ejs');
// app.set('views', path.join(__dirname, 'views'));

app.use(express.static(path.join(__dirname, 'public')));

// Rute
app.use('/auth', authRoutes);
app.use('/files', fileRoutes);

//app.get('/', (req, res) => {
    //res.send('Selamat datang di Secure File Exchange!');
//});

// Sinkronisasi Database dan Mulai Server
db.sequelize.sync() // { force: true } untuk reset DB
    .then(() => {
        console.log('Database synced');
        app.listen(port, () => {
            console.log(`Server berjalan di http://localhost:${port}`);
        });
    })
    .catch(err => {
        console.error('Gagal sinkronisasi database:', err);
    });
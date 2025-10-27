// public/scripts/dashboard.js

const uploadForm = document.getElementById('upload-form');
const fileInput = document.getElementById('file-input');
const algorithmSelect = document.getElementById('algorithm-select');
const fileList = document.getElementById('file-list');
const logoutButton = document.getElementById('logout-button');
const messagesDiv = document.getElementById('messages');

// Elemen Modal Share
const shareModal = document.getElementById('share-modal');
const shareFilename = document.getElementById('share-filename');
const shareFileIdInput = document.getElementById('share-file-id');
const shareUsernameInput = document.getElementById('share-username');
const shareSubmitButton = document.getElementById('share-submit-button');
const shareMessage = document.getElementById('share-message');
const closeButton = document.querySelector('.close-button');


// Fungsi untuk menampilkan pesan
function showMessage(text, type = 'info') {
    messagesDiv.textContent = text;
    messagesDiv.className = `message ${type}`; // type bisa 'success' atau 'error'
    messagesDiv.style.display = 'block';
    // Sembunyikan pesan setelah beberapa detik
    setTimeout(() => {
        messagesDiv.textContent = '';
        messagesDiv.style.display = 'none';
    }, 5000);
}

// Fungsi untuk menampilkan pesan di modal share
function showShareMessage(text, type = 'info') {
    shareMessage.textContent = text;
    shareMessage.className = `message ${type}`;
    shareMessage.style.display = 'block';
     setTimeout(() => {
        shareMessage.textContent = '';
        shareMessage.style.display = 'none';
    }, 4000);
}


// Fungsi untuk memuat daftar file
async function loadFiles() {
    try {
        // PERHATIAN: Frontend tidak bisa langsung tahu user ID session backend.
        // Cara paling mudah adalah backend harus punya endpoint GET /files/myfiles
        // yang secara otomatis mengambil file berdasarkan session user yang aktif.
        // Mari kita asumsikan endpoint itu ada atau kita modifikasi backend.
        // Untuk SEMENTARA, kita coba request tanpa data spesifik, mengandalkan session
        const response = await fetch('/files/myfiles'); // Asumsi endpoint ini ada

        if (!response.ok) {
            if (response.status === 401) { // Jika belum login
                window.location.href = '/index.html'; // Redirect ke login
                return;
            }
            const data = await response.json();
            throw new Error(data.error || 'Gagal memuat file');
        }

        const data = await response.json();
        fileList.innerHTML = ''; // Kosongkan daftar

        if (data.files && data.files.length > 0) {
            data.files.forEach(file => {
                const li = document.createElement('li');
                li.innerHTML = `
                    <span>
                        <strong>${file.originalFilename}</strong> (${file.algorithm})
                        <br>
                        <small>ID: ${file.id}</small>
                    </span>
                    <div>
                        <button class="download-button" data-file-id="${file.id}">Download</button>
                        ${file.isOwner ? `<button class="share-button" data-file-id="${file.id}" data-filename="${file.originalFilename}">Share</button>` : ''}
                    </div>
                `;
                fileList.appendChild(li);
            });
        } else {
            fileList.innerHTML = '<li>Belum ada file yang diupload atau dibagikan.</li>';
        }
    } catch (error) {
        console.error('Error loading files:', error);
        fileList.innerHTML = `<li>Error: ${error.message}</li>`;
        showMessage(`Error: ${error.message}`, 'error');
    }
}


// Event listener untuk tombol download dan share (event delegation)
fileList.addEventListener('click', async (e) => {
    if (e.target.classList.contains('download-button')) {
        const fileId = e.target.getAttribute('data-file-id');
        // Panggil endpoint download
        window.location.href = `/files/download/${fileId}`; // GET request untuk download
    }
    else if (e.target.classList.contains('share-button')) {
        const fileId = e.target.getAttribute('data-file-id');
        const filename = e.target.getAttribute('data-filename');
        openShareModal(fileId, filename);
    }
});


// Handler untuk Upload File
uploadForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const file = fileInput.files[0];
    const algorithm = algorithmSelect.value;

    if (!file) {
        showMessage('Pilih file terlebih dahulu!', 'error');
        return;
    }

    const formData = new FormData();
    formData.append('file', file);
    formData.append('algorithm', algorithm);

    showMessage('Mengupload dan mengenkripsi file...', 'info');

    try {
        const response = await fetch('/files/upload', {
            method: 'POST',
            body: formData, // Tidak perlu set Content-Type, browser akan otomatis
        });

        const data = await response.json();

        if (response.ok) {
            showMessage(data.message || 'Upload berhasil!', 'success');
            uploadForm.reset(); // Kosongkan form
            loadFiles(); // Muat ulang daftar file
        } else {
            throw new Error(data.error || 'Upload gagal');
        }
    } catch (error) {
        console.error('Error uploading file:', error);
        showMessage(`Error: ${error.message}`, 'error');
    }
});

// Handler untuk Logout
logoutButton.addEventListener('click', async () => {
    try {
        const response = await fetch('/auth/logout', { method: 'POST' });
        if (response.ok) {
            window.location.href = '/index.html'; // Redirect ke halaman login
        } else {
             const data = await response.json();
             showMessage(data.error || 'Logout gagal', 'error');
        }
    } catch (error) {
        console.error('Error logging out:', error);
        showMessage('Kesalahan jaringan saat logout.', 'error');
    }
});


// --- Logika Modal Share ---
function openShareModal(fileId, filename) {
    shareFileIdInput.value = fileId;
    shareFilename.textContent = filename;
    shareUsernameInput.value = ''; // Kosongkan input username
    shareMessage.textContent = '';
    shareMessage.style.display = 'none';
    shareModal.style.display = 'block';
}

function closeShareModal() {
    shareModal.style.display = 'none';
}

closeButton.onclick = closeShareModal;

// Klik di luar modal untuk menutup
window.onclick = function(event) {
    if (event.target == shareModal) {
        closeShareModal();
    }
}

shareSubmitButton.onclick = async () => {
    const fileId = shareFileIdInput.value;
    const usernameToShareWith = shareUsernameInput.value;

    if (!usernameToShareWith) {
        showShareMessage('Masukkan username penerima.', 'error');
        return;
    }

    showShareMessage('Membagikan file...', 'info');

     try {
        const response = await fetch('/files/share', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ fileId, usernameToShareWith }),
        });

        const data = await response.json();

        if (response.ok) {
            showShareMessage(data.message, 'success');
            setTimeout(closeShareModal, 1500); // Tutup modal setelah sukses
        } else {
            throw new Error(data.error || 'Gagal membagikan file');
        }
    } catch (error) {
        console.error('Error sharing file:', error);
        showShareMessage(`Error: ${error.message}`, 'error');
    }

};


// Muat daftar file saat halaman dashboard dimuat
loadFiles();
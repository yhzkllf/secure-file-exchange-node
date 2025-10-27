// public/scripts/auth.js

const loginForm = document.getElementById('login-form');
const registerForm = document.getElementById('register-form');
const loginMessage = document.getElementById('login-message');
const registerMessage = document.getElementById('register-message');

// Cek jika sudah login, redirect ke dashboard
// (Implementasi sederhana, idealnya backend yg redirect atau cek sesi)
// if (/* cek cookie atau local storage untuk tanda login */) {
//    window.location.href = '/dashboard.html';
// }


loginForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    loginMessage.textContent = '';
    loginMessage.style.display = 'none';

    const username = loginForm.username.value;
    const password = loginForm.password.value;

    try {
        const response = await fetch('/auth/login', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({ username, password }),
        });

        const data = await response.json();

        if (response.ok) {
            loginMessage.textContent = data.message;
            loginMessage.className = 'message success';
            loginMessage.style.display = 'block';
            // Redirect ke dashboard setelah berhasil login
            window.location.href = '/dashboard.html';
        } else {
            loginMessage.textContent = data.error || 'Login gagal';
            loginMessage.className = 'message error';
            loginMessage.style.display = 'block';
        }
    } catch (error) {
        console.error('Error:', error);
        loginMessage.textContent = 'Terjadi kesalahan jaringan.';
        loginMessage.className = 'message error';
        loginMessage.style.display = 'block';
    }
});


registerForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    registerMessage.textContent = '';
    registerMessage.style.display = 'none';

    const username = registerForm.username.value;
    const password = registerForm.password.value;

    try {
        const response = await fetch('/auth/register', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({ username, password }),
        });

        const data = await response.json();

        if (response.ok) {
            registerMessage.textContent = data.message + ' Silakan login.';
            registerMessage.className = 'message success';
            registerMessage.style.display = 'block';
            registerForm.reset(); // Kosongkan form setelah berhasil
        } else {
            registerMessage.textContent = data.error || 'Registrasi gagal';
            registerMessage.className = 'message error';
            registerMessage.style.display = 'block';
        }
    } catch (error) {
        console.error('Error:', error);
        registerMessage.textContent = 'Terjadi kesalahan jaringan.';
        registerMessage.className = 'message error';
        registerMessage.style.display = 'block';
    }
});
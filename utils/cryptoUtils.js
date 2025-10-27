// utils/cryptoUtils.js
const crypto = require('crypto');

// --- Key/IV Generation ---

function generateKey(algorithm) {
  switch (algorithm.toUpperCase()) {
    case 'AES':
      return crypto.randomBytes(32); // AES-256
    case 'DES':
      // DES sebenarnya menggunakan 56-bit key, tapi API crypto mengharapkan 64-bit (8 bytes),
      // dengan bit paritas diabaikan. Gunakan 'des-ede3-cbc' (Triple DES) jika DES standar tidak tersedia/diinginkan.
      // Untuk DES standar (jika didukung dan diperlukan), gunakan key 8 byte.
      // Jika menggunakan Triple DES, key biasanya 24 byte. Kita pakai DES standar di sini.
      return crypto.randomBytes(8);
    case 'RC4':
      return crypto.randomBytes(16); // Misal 128-bit
    default:
      throw new Error('Unsupported algorithm');
  }
}

function generateIv(algorithm) {
  switch (algorithm.toUpperCase()) {
    case 'AES':
      return crypto.randomBytes(16); // AES block size
    case 'DES':
      return crypto.randomBytes(8);  // DES block size
    case 'RC4':
      return null; // RC4 is a stream cipher, IV not typically used like this in Node's API
    default:
      throw new Error('Unsupported algorithm');
  }
}

// --- Encryption ---

function getCipherAlgorithm(algorithm) {
    // Map nama algoritma umum ke nama yang dikenali Node.js crypto
    switch (algorithm.toUpperCase()) {
        case 'AES': return 'aes-256-cbc'; // Menggunakan AES-256 dengan mode CBC
        case 'DES': return 'des-cbc';     // Menggunakan DES dengan mode CBC
        case 'RC4': return 'rc4';
        default: throw new Error('Unsupported algorithm for cipher');
    }
}

function encryptData(data, algorithm, key, iv) {
  const nodeAlgorithm = getCipherAlgorithm(algorithm);
  let cipher;

  if (algorithm.toUpperCase() === 'RC4') {
    cipher = crypto.createCipheriv(nodeAlgorithm, key, ''); // RC4 di Node.js mungkin tidak menggunakan IV di createCipheriv
  } else {
    cipher = crypto.createCipheriv(nodeAlgorithm, key, iv);
  }

  let encrypted = cipher.update(data);
  encrypted = Buffer.concat([encrypted, cipher.final()]);
  return encrypted;
}

// --- Decryption ---

function decryptData(encryptedData, algorithm, key, iv) {
  const nodeAlgorithm = getCipherAlgorithm(algorithm);
  let decipher;

   if (algorithm.toUpperCase() === 'RC4') {
    decipher = crypto.createDecipheriv(nodeAlgorithm, key, '');
   } else {
     decipher = crypto.createDecipheriv(nodeAlgorithm, key, iv);
   }

  let decrypted = decipher.update(encryptedData);
  decrypted = Buffer.concat([decrypted, decipher.final()]);
  return decrypted;
}

module.exports = {
  generateKey,
  generateIv,
  encryptData,
  decryptData
};
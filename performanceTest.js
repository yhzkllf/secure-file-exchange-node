// performanceTest.js
const crypto = require('crypto');
const fs = require('fs');
const path = require('path');
const { performance } = require('perf_hooks');
const { generateKey, generateIv, encryptData, decryptData } = require('./utils/cryptoUtils');
// Abaikan error jika pandas tidak ada
let pd; try { pd = require('node-pandas'); } catch (e) {}

async function runPerformanceTest(data, dataType, algorithm) {
  try {
    // 1. Key/IV Generation
    const key = generateKey(algorithm);
    const iv = generateIv(algorithm);

    // 2. Encryption
    const startEncrypt = performance.now();
    const encryptedData = encryptData(data, algorithm, key, iv);
    const endEncrypt = performance.now();
    const encryptionTime = (endEncrypt - startEncrypt); // ms

    const ciphertextSize = encryptedData.length;

    // 3. Decryption
    const startDecrypt = performance.now();
    const decryptedData = decryptData(encryptedData, algorithm, key, iv);
    const endDecrypt = performance.now();
    const decryptionTime = (endDecrypt - startDecrypt); // ms

    // 4. Verification
    if (!data.equals(decryptedData)) {
      throw new Error("Decryption result does not match original data.");
    }

    return {
      "Data Type": dataType,
      "Algorithm": algorithm,
      "Original Size (bytes)": data.length,
      "Ciphertext Size (bytes)": ciphertextSize,
      "Encryption Time (ms)": encryptionTime.toFixed(4),
      "Decryption Time (ms)": decryptionTime.toFixed(4)
    };

  } catch (error) {
    return {
      "Data Type": dataType,
      "Algorithm": algorithm,
      "Error": error.message
    };
  }
}

async function main() {
    // --- Create Sample Data ---
    // 1. Numerical Data (~5KB)
    const numericalData = Buffer.from("ProjectA: 150000.75, ProjectB: 300.50, ProjectC: 9999.00".repeat(100), 'utf-8');

    // 2. Spreadsheet (1MB dummy data) - Buat Buffer acak
    const spreadsheetData = crypto.randomBytes(1 * 1024 * 1024); // 1MB

    // 3. Image (5MB dummy data) - Buat Buffer acak
    const imageData = crypto.randomBytes(5 * 1024 * 1024); // 5MB


    const testCases = [
        { data: numericalData, type: "Numerical (5KB)" },
        { data: spreadsheetData, type: "Spreadsheet (1MB)" },
        { data: imageData, type: "Image (5MB)" }
    ];

    const algorithms = ['AES', 'DES', 'RC4'];
    const results = [];

    for (const testCase of testCases) {
        for (const alg of algorithms) {
            console.log(`Testing ${alg} with ${testCase.type}...`);
            const result = await runPerformanceTest(testCase.data, testCase.type, alg);
            results.push(result);
        }
    }

    // --- Print Results Table ---
    console.log("\n--- Performance Comparison Results ---");

    // Gunakan console.table untuk output sederhana
    console.table(results);

    // Atau format manual jika perlu
    // ... (kode formatting manual) ...

    // Jika node-pandas terinstall, coba gunakan
    if (pd) {
        try {
            const df = new pd.DataFrame(results);
            console.log("\nFormatted with node-pandas:");
            console.log(df.toString()); // Atau metode output lain dari pandas
        } catch (e) {
            console.warn("\nCould not format table with node-pandas:", e.message);
        }
    }

}

main().catch(console.error);
require('dotenv').config();
const pool = require('../src/config/db');

const email = (process.argv[2] || '').trim().toLowerCase();
if (!email) {
  console.error('Penggunaan: node scripts/makeAdmin.js <email>');
  process.exit(1);
}

(async () => {
  try {
    const { rows } = await pool.query(
      "UPDATE users SET role = 'admin' WHERE email = $1 RETURNING user_id, name, email, role",
      [email]
    );
    if (!rows[0]) {
      console.error(`Pengguna dengan email "${email}" tidak ditemukan. Silakan daftar atau login Google terlebih dahulu.`);
      process.exitCode = 1;
    } else {
      console.log('Berhasil menetapkan admin:', rows[0]);
    }
  } catch (err) {
    console.error('Gagal:', err.message);
    process.exitCode = 1;
  } finally {
    await pool.end();
  }
})();

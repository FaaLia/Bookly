const pool = require('../config/db');

// GET /api/admin/overview  (admin)
exports.overview = async (_req, res) => {
  try {
    const [books, authors, reviews, users] = await Promise.all([
      pool.query('SELECT COUNT(*)::int AS count FROM books'),
      pool.query('SELECT COUNT(*)::int AS count FROM authors'),
      pool.query('SELECT COUNT(*)::int AS count FROM reviews'),
      pool.query('SELECT COUNT(*)::int AS count FROM users'),
    ]);

    res.json({
      books_count: books.rows[0].count,
      authors_count: authors.rows[0].count,
      reviews_count: reviews.rows[0].count,
      users_count: users.rows[0].count,
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Gagal mengambil ringkasan admin' });
  }
};

// GET /api/admin/users  (admin)
exports.listUsers = async (_req, res) => {
  try {
    const { rows } = await pool.query(
      `SELECT u.user_id, u.name, u.email, u.role, u.auth_provider, u.avatar_url, u.created_at,
              (SELECT COUNT(*)::int FROM reviews r WHERE r.user_id = u.user_id) AS reviews_count
       FROM users u
       ORDER BY u.created_at DESC`
    );
    res.json({ total: rows.length, users: rows });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Gagal mengambil daftar pengguna' });
  }
};

// PATCH /api/admin/users/:id/role  { role: 'user' | 'admin' }  (admin)
exports.updateUserRole = async (req, res) => {
  try {
    const id = parseInt(req.params.id, 10);
    if (!Number.isInteger(id)) {
      return res.status(400).json({ message: 'ID pengguna tidak valid' });
    }

    const role = req.body.role;
    if (role !== 'user' && role !== 'admin') {
      return res.status(400).json({ message: "role harus 'user' atau 'admin'" });
    }

    if (id === req.user.user_id && role !== 'admin') {
      return res.status(400).json({ message: 'Tidak dapat menurunkan role akun Anda sendiri' });
    }

    const { rows } = await pool.query(
      `UPDATE users SET role = $1
       WHERE user_id = $2
       RETURNING user_id, name, email, role, auth_provider, avatar_url, created_at`,
      [role, id]
    );
    if (!rows[0]) {
      return res.status(404).json({ message: 'Pengguna tidak ditemukan' });
    }
    res.json(rows[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Gagal memperbarui role pengguna' });
  }
};

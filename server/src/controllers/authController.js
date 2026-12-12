const crypto = require("crypto");
const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");
const pool = require("../config/db");

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const GOOGLE_CERTS_URL = "https://www.googleapis.com/oauth2/v3/certs";
let cachedGoogleKeys = { keys: [], expiresAt: 0 };

function signToken(user) {
  return jwt.sign(
    { user_id: user.user_id, role: user.role },
    process.env.JWT_SECRET,
    { expiresIn: "1d" },
  );
}

function sanitizeUser(user) {
  return {
    user_id: user.user_id,
    name: user.name,
    email: user.email,
    role: user.role,
    avatar_url: user.avatar_url || null,
    auth_provider: user.auth_provider || "local",
    created_at: user.created_at,
  };
}

async function getGooglePublicKey(kid) {
  const now = Date.now();
  let jwk =
    now < cachedGoogleKeys.expiresAt
      ? cachedGoogleKeys.keys.find((k) => k.kid === kid)
      : null;

  if (!jwk) {
    const res = await fetch(GOOGLE_CERTS_URL);
    if (!res.ok) throw new Error("Gagal mengambil sertifikat publik Google");
    const data = await res.json();
    const cacheControl = res.headers.get("cache-control") || "";
    const maxAgeMatch = cacheControl.match(/max-age=(\d+)/i);
    const maxAgeMs = maxAgeMatch ? Number(maxAgeMatch[1]) * 1000 : 3600 * 1000;
    cachedGoogleKeys = {
      keys: Array.isArray(data.keys) ? data.keys : [],
      expiresAt: now + maxAgeMs,
    };
    jwk = cachedGoogleKeys.keys.find((k) => k.kid === kid);
  }

  if (!jwk) throw new Error("Kunci publik Google tidak ditemukan");
  return crypto.createPublicKey({ key: jwk, format: "jwk" });
}

async function verifyGoogleIdToken(credential) {
  const clientId = (process.env.GOOGLE_CLIENT_ID || "").trim();
  if (!clientId) {
    const err = new Error("GOOGLE_CLIENT_ID belum dikonfigurasi di server");
    err.status = 503;
    throw err;
  }

  const decoded = jwt.decode(credential, { complete: true });
  if (!decoded || !decoded.header || !decoded.header.kid) {
    const err = new Error("Token Google tidak valid");
    err.status = 401;
    throw err;
  }

  const publicKey = await getGooglePublicKey(decoded.header.kid);
  const payload = jwt.verify(credential, publicKey, {
    algorithms: ["RS256"],
    audience: clientId,
    issuer: ["https://accounts.google.com", "accounts.google.com"],
  });

  if (!payload.email_verified || !payload.email || !payload.sub) {
    const err = new Error("Email Google belum terverifikasi");
    err.status = 401;
    throw err;
  }

  return payload;
}

// GET /api/auth/config
exports.config = (_req, res) => {
  res.json({
    googleClientId: (process.env.GOOGLE_CLIENT_ID || "").trim() || null,
  });
};

// POST /api/auth/register  { name, email, password }
exports.register = async (req, res) => {
  try {
    const name = (req.body.name || "").trim();
    const email = (req.body.email || "").trim().toLowerCase();
    const password = req.body.password || "";

    if (!name || !email || !password) {
      return res
        .status(400)
        .json({ message: "name, email, dan password wajib diisi" });
    }
    if (!EMAIL_REGEX.test(email)) {
      return res.status(400).json({ message: "Format email tidak valid" });
    }
    if (password.length < 6) {
      return res.status(400).json({ message: "Password minimal 6 karakter" });
    }

    const exists = await pool.query("SELECT 1 FROM users WHERE email = $1", [
      email,
    ]);
    if (exists.rows.length > 0) {
      return res.status(409).json({ message: "Email sudah terdaftar" });
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const { rows } = await pool.query(
      `INSERT INTO users (name, email, password_hash, auth_provider)
       VALUES ($1, $2, $3, 'local')
       RETURNING user_id, name, email, role, avatar_url, auth_provider, created_at`,
      [name.slice(0, 100), email, passwordHash],
    );

    const user = sanitizeUser(rows[0]);
    res
      .status(201)
      .json({ message: "Registrasi berhasil", token: signToken(user), user });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Gagal registrasi" });
  }
};

// POST /api/auth/login  { email, password }
exports.login = async (req, res) => {
  try {
    const email = (req.body.email || "").trim().toLowerCase();
    const password = req.body.password || "";

    if (!email || !password) {
      return res
        .status(400)
        .json({ message: "email dan password wajib diisi" });
    }

    const { rows } = await pool.query("SELECT * FROM users WHERE email = $1", [
      email,
    ]);
    const user = rows[0];

    // Pesan sengaja sama supaya tidak membocorkan email mana yang terdaftar
    const valid =
      user &&
      user.password_hash &&
      (await bcrypt.compare(password, user.password_hash));
    if (!valid) {
      return res.status(401).json({ message: "Email atau password salah" });
    }

    res.json({
      message: "Login berhasil",
      token: signToken(user),
      user: sanitizeUser(user),
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Gagal login" });
  }
};

// POST /api/auth/google  { credential }
exports.googleLogin = async (req, res) => {
  try {
    const credential = (req.body.credential || "").trim();
    if (!credential) {
      return res.status(400).json({ message: "Credential Google wajib diisi" });
    }

    const payload = await verifyGoogleIdToken(credential);
    const googleId = String(payload.sub);
    const email = String(payload.email).trim().toLowerCase();
    const name = (payload.name || email.split("@")[0] || "Pengguna Bookly")
      .trim()
      .slice(0, 100);
    const avatarUrl = payload.picture ? String(payload.picture) : null;

    const existing = await pool.query(
      "SELECT * FROM users WHERE google_id = $1 OR email = $2 LIMIT 1",
      [googleId, email],
    );

    let userRow;
    if (existing.rows[0]) {
      const current = existing.rows[0];
      const nextProvider =
        current.auth_provider === "local" ? "local+google" : current.auth_provider;
      const { rows } = await pool.query(
        `UPDATE users
         SET google_id = COALESCE(google_id, $1),
             avatar_url = COALESCE(avatar_url, $2),
             auth_provider = $3
         WHERE user_id = $4
         RETURNING user_id, name, email, role, avatar_url, auth_provider, created_at`,
        [googleId, avatarUrl, nextProvider, current.user_id],
      );
      userRow = rows[0];
    } else {
      const { rows } = await pool.query(
        `INSERT INTO users (name, email, password_hash, google_id, avatar_url, auth_provider)
         VALUES ($1, $2, NULL, $3, $4, 'google')
         RETURNING user_id, name, email, role, avatar_url, auth_provider, created_at`,
        [name, email, googleId, avatarUrl],
      );
      userRow = rows[0];
    }

    const user = sanitizeUser(userRow);
    res.json({
      message: "Login dengan Google berhasil",
      token: signToken(user),
      user,
    });
  } catch (err) {
    console.error(err);
    const status = err.status || (err.name === "JsonWebTokenError" || err.name === "TokenExpiredError" ? 401 : 500);
    res.status(status).json({
      message:
        status === 401
          ? "Token Google tidak valid atau sudah kedaluwarsa"
          : err.message || "Gagal login dengan Google",
    });
  }
};

// GET /api/auth/me  (butuh token)
exports.me = async (req, res) => {
  try {
    const { rows } = await pool.query(
      "SELECT user_id, name, email, role, avatar_url, auth_provider, created_at FROM users WHERE user_id = $1",
      [req.user.user_id],
    );
    if (!rows[0])
      return res.status(404).json({ message: "User tidak ditemukan" });
    res.json(sanitizeUser(rows[0]));
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Gagal mengambil data user" });
  }
};

// PUT /api/auth/me  (butuh token)
exports.updateMe = async (req, res) => {
  try {
    const name = (req.body.name || "").trim();
    if (!name) {
      return res.status(400).json({ message: "Nama wajib diisi" });
    }
    const { rows } = await pool.query(
      `UPDATE users SET name = $1
       WHERE user_id = $2
       RETURNING user_id, name, email, role, avatar_url, auth_provider, created_at`,
      [name.slice(0, 100), req.user.user_id],
    );
    if (!rows[0]) {
      return res.status(404).json({ message: "User tidak ditemukan" });
    }
    res.json(sanitizeUser(rows[0]));
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Gagal memperbarui profil" });
  }
};

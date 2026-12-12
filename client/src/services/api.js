/**
 * Bookly API Client Service
 * Menghubungkan frontend dengan Backend REST API Bookly (Express + PostgreSQL).
 */

const TOKEN_KEY = 'bookly_token';
const USER_KEY = 'bookly_user';
const API_BASE = '/api';

export const getToken = () => {
  try {
    return localStorage.getItem(TOKEN_KEY) || sessionStorage.getItem(TOKEN_KEY) || null;
  } catch {
    return null;
  }
};

export const setToken = (token, remember = true) => {
  try {
    localStorage.removeItem(TOKEN_KEY);
    sessionStorage.removeItem(TOKEN_KEY);
    if (token) {
      const storage = remember ? localStorage : sessionStorage;
      storage.setItem(TOKEN_KEY, token);
    }
  } catch (err) {
    console.warn('Gagal menyimpan token:', err);
  }
};

export const getStoredUser = () => {
  try {
    const raw = localStorage.getItem(USER_KEY) || sessionStorage.getItem(USER_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
};

export const setStoredUser = (user, remember = true) => {
  try {
    localStorage.removeItem(USER_KEY);
    sessionStorage.removeItem(USER_KEY);
    if (user) {
      const storage = remember ? localStorage : sessionStorage;
      storage.setItem(USER_KEY, JSON.stringify(user));
    }
  } catch (err) {
    console.warn('Gagal menyimpan data user:', err);
  }
};

export const clearAuth = () => {
  try {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
    sessionStorage.removeItem(TOKEN_KEY);
    sessionStorage.removeItem(USER_KEY);
  } catch (err) {
    console.warn('Gagal menghapus sesi auth:', err);
  }
};

export const isAuthenticated = () => Boolean(getToken());

async function request(endpoint, options = {}) {
  const url = endpoint.startsWith('http')
    ? endpoint
    : `${API_BASE}${endpoint.startsWith('/') ? endpoint : `/${endpoint}`}`;

  const headers = {
    'Content-Type': 'application/json',
    ...(options.headers || {}),
  };

  const token = getToken();
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const config = { ...options, headers };
  if (config.body && typeof config.body === 'object' && !(config.body instanceof FormData)) {
    config.body = JSON.stringify(config.body);
  }

  const response = await fetch(url, config);

  let data = null;
  const contentType = response.headers.get('content-type');
  if (contentType && contentType.includes('application/json')) {
    try {
      data = await response.json();
    } catch {
      data = null;
    }
  } else {
    data = await response.text();
  }

  if (!response.ok) {
    const message =
      (data && data.message) || response.statusText || `Request gagal (${response.status})`;
    const error = new Error(message);
    error.status = response.status;
    error.data = data;
    throw error;
  }

  return data;
}

const stripHtml = (text) =>
  text ? String(text).replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim() : null;

export function normalizeBook(book) {
  if (!book) return null;

  const authorsArr =
    Array.isArray(book.authors) && book.authors.length > 0
      ? book.authors.map((a) => (typeof a === 'string' ? a : a.author_name)).filter(Boolean)
      : book.author
        ? [book.author]
        : ['Penulis Tidak Diketahui'];

  const authorName = authorsArr.join(', ');
  const categoriesArr =
    Array.isArray(book.categories) && book.categories.length > 0
      ? book.categories.map((c) => (typeof c === 'string' ? c : c.category_name)).filter(Boolean)
      : book.category
        ? [book.category]
        : [];

  const primaryCategory = categoriesArr[0] || book.categoryLabel || null;

  const rawRating = book.rating ?? book.average_rating ?? book.google_average_rating ?? null;
  const rating = rawRating != null ? Number(Number(rawRating).toFixed(1)) : null;

  const rawCount =
    book.ratings_count ?? book.google_ratings_count ?? book.reviews_count ?? book.reviewsCount ?? 0;

  const idVal = book.api_book_id || (book.book_id ? String(book.book_id) : book.id) || null;
  const coverImage = book.cover_image || book.coverImage || book.cover || null;
  const cleanDescription = stripHtml(book.description);
  const yearVal = book.published_date
    ? String(book.published_date).slice(0, 4)
    : book.publishYear || book.year || null;

  return {
    ...book,
    id: idVal,
    book_id: book.book_id || null,
    api_book_id: book.api_book_id || idVal,
    title: book.title || 'Tanpa Judul',
    author: authorName,
    authors: authorsArr,
    authorId: book.authorId || authorsArr[0] || null,
    coverImage,
    cover: coverImage,
    rating,
    ratings_count: typeof rawCount === 'number' ? rawCount : Number(rawCount) || 0,
    reviewsCount: String(rawCount),
    category: book.category || primaryCategory,
    categoryLabel: primaryCategory,
    categories: categoriesArr,
    published_date: book.published_date || '',
    publishedDate: book.published_date || '',
    year: yearVal || '-',
    publishYear: yearVal || '-',
    description: cleanDescription,
    publisher: book.publisher || null,
    pages: book.pages || book.page_count || null,
  };
}

export function normalizeAuthor(author) {
  if (!author) return null;
  const name = author.author_name || author.name || 'Penulis Tidak Diketahui';
  const idVal = author.author_id != null ? String(author.author_id) : author.id || name;
  const books = Array.isArray(author.books) ? author.books.map(normalizeBook) : [];
  const booksCount = author.books_count != null ? author.books_count : books.length;
  const categories = Array.isArray(author.categories) ? author.categories : [];
  const bookTitles = Array.isArray(author.book_titles)
    ? author.book_titles
    : books.map((b) => b.title);

  return {
    ...author,
    id: idVal,
    author_id: author.author_id || null,
    author_name: name,
    name,
    biography: author.biography || null,
    books_count: booksCount,
    categories,
    books,
    popularBooks: bookTitles,
  };
}

function persistSession(res, remember = true) {
  if (res?.token) {
    setToken(res.token, remember);
    setStoredUser(res.user, remember);
  }
}

export const authApi = {
  async getConfig() {
    return request('/auth/config');
  },

  async register({ name, email, password }) {
    const res = await request('/auth/register', {
      method: 'POST',
      body: { name, email, password },
    });
    persistSession(res, true);
    return res;
  },

  async login({ email, password, rememberMe = true }) {
    const res = await request('/auth/login', {
      method: 'POST',
      body: { email, password },
    });
    persistSession(res, rememberMe);
    return res;
  },

  async googleLogin(credential, rememberMe = true) {
    const res = await request('/auth/google', {
      method: 'POST',
      body: { credential },
    });
    persistSession(res, rememberMe);
    return res;
  },

  async getMe() {
    const token = getToken();
    if (!token) return null;

    try {
      const user = await request('/auth/me');
      const remembered = Boolean(localStorage.getItem(TOKEN_KEY));
      setStoredUser(user, remembered);
      return user;
    } catch (err) {
      if (err.status === 401) {
        clearAuth();
      }
      throw err;
    }
  },

  async updateMe({ name }) {
    const user = await request('/auth/me', {
      method: 'PUT',
      body: { name },
    });
    const remembered = Boolean(localStorage.getItem(TOKEN_KEY));
    setStoredUser(user, remembered);
    return user;
  },

  logout() {
    clearAuth();
  },
};

export const booksApi = {
  async getBooks({ page = 1, limit = 20, category = null, sort = 'newest', q = '' } = {}) {
    const params = new URLSearchParams();
    if (page) params.set('page', page);
    if (limit) params.set('limit', limit);
    if (category && category !== 'all') params.set('category', category);
    if (sort) params.set('sort', sort);
    if (q && q.trim()) params.set('q', q.trim());

    const data = await request(`/books?${params.toString()}`);
    return {
      page: data.page || page,
      limit: data.limit || limit,
      total: data.total ?? (data.books ? data.books.length : 0),
      books: (data.books || []).map(normalizeBook),
    };
  },

  async searchBooks({ q, page = 1, limit = 20 }) {
    if (!q || !q.trim()) {
      return { page: 1, limit, total: 0, books: [] };
    }

    const params = new URLSearchParams({ q: q.trim(), page, limit });
    const data = await request(`/books/search?${params.toString()}`);
    return {
      page: data.page || 1,
      limit: data.limit || limit,
      total: data.total || (data.books ? data.books.length : 0),
      books: (data.books || []).map(normalizeBook),
    };
  },

  async getBookDetail(apiBookId) {
    if (!apiBookId) return null;

    try {
      const data = await request(`/books/${encodeURIComponent(apiBookId)}`);
      return normalizeBook(data);
    } catch (err) {
      if (err.status === 404) return null;
      throw err;
    }
  },
};

export const categoriesApi = {
  async getCategories() {
    const categories = await request('/categories');
    if (!Array.isArray(categories)) return [];
    return [
      { id: 'all', slug: 'all', category_name: 'Semua', label: 'Semua' },
      ...categories.map((c) => ({
        id: c.slug,
        slug: c.slug,
        category_id: c.category_id,
        category_name: c.category_name,
        label: c.category_name,
        books_count: c.books_count || 0,
      })),
    ];
  },
};

export const authorsApi = {
  async getAuthors(query = '') {
    const qParam = query ? `?q=${encodeURIComponent(query)}` : '';
    const authors = await request(`/authors${qParam}`);
    return Array.isArray(authors) ? authors.map(normalizeAuthor) : [];
  },

  async getAuthorDetail(authorId) {
    if (!authorId) return null;

    let targetId = String(authorId);
    if (!/^\d+$/.test(targetId)) {
      const q = targetId.replace(/-/g, ' ');
      const list = await request(`/authors?q=${encodeURIComponent(q)}`);
      const match = Array.isArray(list) ? list[0] : null;
      if (!match?.author_id) return null;
      targetId = String(match.author_id);
    }

    try {
      const author = await request(`/authors/${encodeURIComponent(targetId)}`);
      return normalizeAuthor(author);
    } catch (err) {
      if (err.status === 404) return null;
      throw err;
    }
  },
};

function mapReview(r) {
  return {
    id: r.review_id || r.id,
    review_id: r.review_id,
    name: r.user_name || 'Pembaca Bookly',
    user_id: r.user_id,
    rating: r.rating,
    content: r.review_text || '',
    review_text: r.review_text || '',
    date: r.created_at
      ? new Date(r.created_at).toLocaleDateString('id-ID', {
          day: 'numeric',
          month: 'short',
          year: 'numeric',
        })
      : '-',
    created_at: r.created_at,
    updated_at: r.updated_at,
    book_id: r.book_id,
    api_book_id: r.api_book_id,
    book_title: r.book_title || r.title || null,
    cover_image: r.cover_image || null,
  };
}

export const reviewsApi = {
  async getRecentReviews(limit = 12) {
    const data = await request(`/reviews/recent?limit=${limit}`);
    return {
      total: data.total || 0,
      reviews: (data.reviews || []).map(mapReview),
    };
  },

  async getBookReviews(apiBookId) {
    if (!apiBookId) return { total: 0, reviews: [] };
    const data = await request(`/reviews/book/${encodeURIComponent(apiBookId)}`);
    return {
      total: data.total || 0,
      reviews: (data.reviews || []).map(mapReview),
    };
  },

  async getMyReviews() {
    const data = await request('/reviews/me');
    const list = Array.isArray(data) ? data : data?.reviews || [];
    return list.map(mapReview);
  },

  async createReview({ bookId, apiBookId, rating, reviewText }) {
    const payload = {
      rating: Number(rating),
      review_text: reviewText,
    };
    if (bookId) payload.book_id = bookId;
    else if (apiBookId) payload.api_book_id = apiBookId;

    return request('/reviews', {
      method: 'POST',
      body: payload,
    });
  },

  async updateReview(reviewId, { rating, reviewText }) {
    return request(`/reviews/${reviewId}`, {
      method: 'PUT',
      body: { rating: Number(rating), review_text: reviewText },
    });
  },

  async deleteReview(reviewId) {
    return request(`/reviews/${reviewId}`, {
      method: 'DELETE',
    });
  },
};

export const favoritesApi = {
  async getFavorites() {
    const data = await request('/favorites');
    return {
      total: data.total || 0,
      favorites: (data.favorites || []).map(normalizeBook),
    };
  },

  async addFavorite({ bookId, apiBookId }) {
    const payload = {};
    if (bookId) payload.book_id = bookId;
    if (apiBookId) payload.api_book_id = apiBookId;

    return request('/favorites', {
      method: 'POST',
      body: payload,
    });
  },

  async removeFavorite(bookId) {
    return request(`/favorites/${bookId}`, {
      method: 'DELETE',
    });
  },
};

export const readingListApi = {
  async getReadingList(status = null) {
    const query = status ? `?status=${encodeURIComponent(status)}` : '';
    const data = await request(`/reading-list${query}`);
    return {
      total: data.total || 0,
      reading_list: (data.reading_list || []).map((item) => ({
        ...normalizeBook(item),
        reading_status: item.reading_status,
        added_at: item.added_at,
        updated_at: item.updated_at,
      })),
    };
  },

  async addToList({ bookId, apiBookId, readingStatus = 'want_to_read' }) {
    const payload = { reading_status: readingStatus };
    if (bookId) payload.book_id = bookId;
    if (apiBookId) payload.api_book_id = apiBookId;

    return request('/reading-list', {
      method: 'POST',
      body: payload,
    });
  },

  async updateStatus(bookId, readingStatus) {
    return request(`/reading-list/${bookId}`, {
      method: 'PUT',
      body: { reading_status: readingStatus },
    });
  },

  async removeFromList(bookId) {
    return request(`/reading-list/${bookId}`, {
      method: 'DELETE',
    });
  },
};

export const adminApi = {
  getOverview() {
    return request('/admin/overview');
  },

  getUsers() {
    return request('/admin/users');
  },

  updateUserRole(userId, role) {
    return request(`/admin/users/${userId}/role`, {
      method: 'PATCH',
      body: { role },
    });
  },

  createBook(payload) {
    return request('/books', {
      method: 'POST',
      body: payload,
    });
  },

  updateBook(bookId, payload) {
    return request(`/books/${bookId}`, {
      method: 'PUT',
      body: payload,
    });
  },

  deleteBook(bookId) {
    return request(`/books/${bookId}`, {
      method: 'DELETE',
    });
  },

  createAuthor(payload) {
    return request('/authors', {
      method: 'POST',
      body: payload,
    });
  },

  updateAuthor(authorId, payload) {
    return request(`/authors/${authorId}`, {
      method: 'PUT',
      body: payload,
    });
  },

  deleteAuthor(authorId) {
    return request(`/authors/${authorId}`, {
      method: 'DELETE',
    });
  },
};

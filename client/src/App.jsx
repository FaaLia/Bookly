import React, { useState, useEffect, useCallback } from 'react'
import {
  BrowserRouter,
  Routes,
  Route,
  useNavigate,
  useLocation,
  useParams
} from 'react-router-dom'
import Navbar from './components/Navbar'
import HeroSection from './components/HeroSection'
import CategoryFilterPills from './components/CategoryFilterPills'
import TrendingSection from './components/TrendingSection'
import CuratedCollectionsSection from './components/CuratedCollectionsSection'
import ReviewsSection from './components/ReviewsSection'
import Footer from './components/Footer'
import RegisterPage from './components/RegisterPage'
import LoginPage from './components/LoginPage'
import BookDetailPage from './components/BookDetailPage'
import AuthorPage from './components/AuthorPage'
import AuthorsDirectoryPage from './components/AuthorsDirectoryPage'
import ProfilePage from './components/ProfilePage'
import CatalogPage from './components/CatalogPage'
import CommunityPage from './components/CommunityPage'
import AdminPage from './components/AdminPage'
import { BOOK_DETAILS, TRENDING_BOOKS, CATALOG_BOOKS } from './data/mockData'
import { authApi, getStoredUser, getToken } from './services/api'

function BookDetailRoute({
  renderNavbar,
  getActiveBookData,
  setSelectedBookId,
  navigateTo,
  setSelectedCategory
}) {
  const { bookId } = useParams()
  const activeBookId = bookId || 'memory-of-water'

  useEffect(() => {
    if (bookId) setSelectedBookId(bookId)
  }, [bookId, setSelectedBookId])

  return (
    <div className="min-h-screen flex flex-col bg-[#FCF9F3] text-[#1C1C18]">
      {renderNavbar('home')}
      <main className="flex-1">
        <BookDetailPage
          book={getActiveBookData(activeBookId)}
          onNavigateHome={() => navigateTo('home')}
          onNavigateAuthor={(authorId) => navigateTo('author-detail', authorId || 'julian-cross')}
          onNavigateCategory={(cat) => {
            setSelectedCategory(cat)
            navigateTo('catalog')
          }}
          onNavigateRegister={() => navigateTo('register')}
        />
      </main>
      <Footer
        onNavigateCatalog={() => navigateTo('catalog')}
        onNavigateCommunity={(sec) => navigateTo('community', sec)}
      />
    </div>
  )
}

function AuthorDetailRoute({
  renderNavbar,
  selectedAuthorId,
  setSelectedAuthorId,
  navigateTo
}) {
  const { authorId } = useParams()
  const activeAuthorId = authorId || selectedAuthorId || 'julian-cross'

  useEffect(() => {
    if (authorId) setSelectedAuthorId(authorId)
  }, [authorId, setSelectedAuthorId])

  return (
    <div className="min-h-screen flex flex-col bg-[#FCF9F3] text-[#1C1C18]">
      {renderNavbar('author')}
      <main className="flex-1">
        <AuthorPage
          authorId={activeAuthorId}
          onNavigateHome={() => navigateTo('home')}
          onNavigateAuthorsDirectory={() => navigateTo('authors')}
          onNavigateBookDetail={(id) => navigateTo('book-detail', id)}
        />
      </main>
      <Footer
        onNavigateCatalog={() => navigateTo('catalog')}
        onNavigateCommunity={(sec) => navigateTo('community', sec)}
      />
    </div>
  )
}

function AppContent() {
  const navigate = useNavigate()
  const location = useLocation()

  const [selectedCategory, setSelectedCategory] = useState('all')
  // Guest by default (no auto-login)
  const storedUser = getStoredUser()
  const hasToken = Boolean(getToken())
  const [isLoggedIn, setIsLoggedIn] = useState(hasToken)
  const [isAuthLoading, setIsAuthLoading] = useState(hasToken)
  const [userProfile, setUserProfile] = useState({
    user_id: storedUser?.user_id || null,
    name: storedUser?.name || 'Dewi Anggraini',
    email: storedUser?.email || '',
    role: storedUser?.role || 'user',
    avatar: storedUser?.avatar || null
  })

  const [selectedBookId, setSelectedBookId] = useState('memory-of-water')
  const [selectedAuthorId, setSelectedAuthorId] = useState('julian-cross')
  const [profileTab, setProfileTab] = useState('reading')
  const [profileShelfId, setProfileShelfId] = useState(null)
  const [communitySection, setCommunitySection] = useState('all')

  useEffect(() => {
    if (!getToken()) {
      setIsAuthLoading(false)
      return
    }
    let mounted = true
    authApi.getMe().then((me) => {
      if (!mounted) return
      if (me) {
        setIsLoggedIn(true)
        setUserProfile((prev) => ({
          ...prev,
          user_id: me.user_id,
          name: me.name || prev.name,
          email: me.email || prev.email,
          role: me.role || 'user'
        }))
      } else {
        setIsLoggedIn(false)
        setUserProfile({
          user_id: null,
          name: 'Dewi Anggraini',
          email: '',
          role: 'user',
          avatar: null
        })
      }
      setIsAuthLoading(false)
    })
    return () => {
      mounted = false
    }
  }, [])

  // Support legacy hash routes (e.g. #/admin, #login, #/catalog) and redirect to BrowserRouter path
  useEffect(() => {
    const rawHash = window.location.hash
    if (!rawHash) return
    const hash = rawHash.toLowerCase()

    if (hash === '#register' || hash === '#/register') {
      navigate('/register', { replace: true })
    } else if (hash === '#login' || hash === '#/login') {
      navigate('/login', { replace: true })
    } else if (
      hash === '#catalog' ||
      hash === '#/catalog' ||
      hash === '#katalog' ||
      hash === '#/katalog' ||
      hash === '#collections' ||
      hash === '#/collections' ||
      hash === '#koleksi' ||
      hash === '#/koleksi'
    ) {
      navigate('/catalog', { replace: true })
    } else if (hash === '#admin' || hash.startsWith('#/admin') || hash.startsWith('#admin/')) {
      const targetTab = hash.includes('authors') || hash.includes('penulis') ? '?tab=authors' : ''
      navigate(`/admin${targetTab}`, { replace: true })
    } else if (hash.startsWith('#/author/') || hash.startsWith('#author/')) {
      const parts = hash.split('/')
      navigate(`/author/${parts[2] || 'julian-cross'}`, { replace: true })
    } else if (hash === '#author' || hash === '#/author' || hash === '#penulis' || hash === '#/penulis') {
      navigate('/author', { replace: true })
    } else if (
      hash === '#community' ||
      hash.startsWith('#/community') ||
      hash === '#komunitas' ||
      hash.startsWith('#/komunitas')
    ) {
      let section = 'all'
      if (hash.includes('club') || hash.includes('klub')) section = 'clubs'
      else if (hash.includes('interview') || hash.includes('wawancara')) section = 'interviews'
      else if (hash.includes('guideline') || hash.includes('pedoman')) section = 'guidelines'
      else if (hash.includes('help') || hash.includes('bantuan')) section = 'help'
      navigate(section !== 'all' ? `/community?tab=${section}` : '/community', { replace: true })
    } else if (
      hash === '#profile' ||
      hash.startsWith('#/profile') ||
      hash === '#profil' ||
      hash.startsWith('#/profil') ||
      hash.startsWith('#shelf') ||
      hash.startsWith('#/shelf')
    ) {
      if (hash.startsWith('#shelf/') || hash.startsWith('#/shelf/')) {
        const parts = hash.split('/')
        navigate(`/profile?shelf=${parts[2] || ''}`, { replace: true })
      } else {
        const query = rawHash.split('?')[1]
        navigate(query ? `/profile?${query}` : '/profile', { replace: true })
      }
    } else if (hash.startsWith('#book') || hash.startsWith('#/book') || hash === '#detail') {
      const parts = hash.split('/')
      navigate(`/book/${parts[2] || 'memory-of-water'}`, { replace: true })
    } else if (hash === '#/' || hash === '#home' || hash === '#/home') {
      navigate('/', { replace: true })
    }
  }, [location.hash, navigate])

  // Always scroll to the very top when route changes
  useEffect(() => {
    window.scrollTo(0, 0)
    document.documentElement.scrollTop = 0
    document.body.scrollTop = 0
  }, [location.pathname, location.search])

  const navigateTo = useCallback(
    (view, paramId = null, tab = 'reading') => {
      if (view === 'register') {
        navigate('/register')
      } else if (view === 'login') {
        navigate('/login')
      } else if (view === 'catalog' || view === 'katalog') {
        navigate('/catalog')
      } else if (view === 'community' || view === 'komunitas') {
        const nextSection = paramId || 'all'
        setCommunitySection(nextSection)
        navigate(nextSection !== 'all' ? `/community?tab=${encodeURIComponent(nextSection)}` : '/community')
      } else if (view === 'book-detail') {
        const targetId = paramId || 'memory-of-water'
        setSelectedBookId(targetId)
        navigate(`/book/${encodeURIComponent(targetId)}`)
      } else if (view === 'author-detail' || (view === 'author' && paramId)) {
        const targetAuthorId = paramId || selectedAuthorId || 'julian-cross'
        setSelectedAuthorId(targetAuthorId)
        navigate(`/author/${encodeURIComponent(targetAuthorId)}`)
      } else if (view === 'authors' || view === 'author' || view === 'authors-directory') {
        navigate('/author')
      } else if (view === 'profile') {
        setProfileTab(tab)
        if (paramId) {
          setProfileShelfId(paramId)
          navigate(`/profile?shelf=${encodeURIComponent(paramId)}`)
        } else {
          navigate(tab !== 'reading' ? `/profile?tab=${encodeURIComponent(tab)}` : '/profile')
        }
      } else if (view === 'admin') {
        const targetAdminTab = paramId === 'authors' ? 'authors' : 'books'
        navigate(targetAdminTab === 'authors' ? '/admin?tab=authors' : '/admin')
      } else {
        navigate('/')
      }
      window.scrollTo(0, 0)
      document.documentElement.scrollTop = 0
      document.body.scrollTop = 0
    },
    [navigate, selectedAuthorId]
  )

  const handleSelectCategory = (categoryId) => {
    setSelectedCategory(categoryId)
  }

  // Render unified navbar across views with taupe header and adjusted Bookly logo
  const renderNavbar = (activeNav = 'home') => (
    <Navbar
      activeNav={activeNav}
      isLoggedIn={isLoggedIn}
      isAdmin={isLoggedIn && userProfile?.role === 'admin'}
      userName={userProfile.name}
      userAvatar={userProfile.avatar}
      onLogout={() => {
        authApi.logout()
        setUserProfile({ user_id: null, name: 'Dewi Anggraini', email: '', role: 'user', avatar: null })
        setIsLoggedIn(false)
        navigateTo('home')
      }}
      onNavigateLogin={() => navigateTo('login')}
      onNavigateRegister={() => navigateTo('register')}
      onNavigateHome={() => navigateTo('home')}
      onNavigateCatalog={() => navigateTo('catalog')}
      onNavigateAuthor={(authorId) => navigateTo(authorId ? 'author-detail' : 'authors', authorId)}
      onNavigateCommunity={(section) => navigateTo('community', section || 'all')}
      onNavigateProfile={() => navigateTo('profile')}
      onNavigateAdmin={() => navigateTo('admin')}
    />
  )

  // Helper to fetch book data for detail view
  const getActiveBookData = (targetBookId = selectedBookId) => {
    if (!targetBookId || targetBookId === 'memory-of-water') {
      return BOOK_DETAILS
    }
    const foundCatalog = CATALOG_BOOKS?.find((b) => b.id === targetBookId)
    if (foundCatalog) {
      return {
        ...BOOK_DETAILS,
        id: foundCatalog.id,
        title: foundCatalog.title,
        author: foundCatalog.author,
        coverImage: foundCatalog.coverImage,
        rating: foundCatalog.rating,
        reviewsCount: foundCatalog.reviewsCount,
        category: foundCatalog.categoryLabel || foundCatalog.category
      }
    }
    const foundTrending = TRENDING_BOOKS.find((b) => b.id === targetBookId)
    if (foundTrending) {
      return {
        ...BOOK_DETAILS,
        id: foundTrending.id,
        title: foundTrending.title,
        author: foundTrending.author,
        coverImage: foundTrending.coverImage,
        rating: foundTrending.rating,
        reviewsCount: foundTrending.reviewsCount
      }
    }
    return {
      ...BOOK_DETAILS,
      id: targetBookId,
      api_book_id: targetBookId
    }
  }

  const handleAuthSuccess = (user) => {
    setIsLoggedIn(true)
    if (user) {
      setUserProfile((prev) => ({
        ...prev,
        user_id: user.user_id || prev.user_id,
        name: user.name || prev.name,
        email: user.email || prev.email,
        role: user.role || 'user'
      }))
    }
    if (user?.role === 'admin') {
      navigateTo('admin')
    } else {
      navigateTo('profile')
    }
  }

  // Derive query params for community, profile, and admin tabs
  const searchParams = new URLSearchParams(location.search)
  const adminTabParam = searchParams.get('tab') === 'authors' ? 'authors' : 'books'
  const communityTabParam = searchParams.get('tab') || communitySection || 'all'
  const profileTabParam = searchParams.get('tab') || profileTab || 'reading'
  const profileShelfParam = searchParams.get('shelf') || profileShelfId || null

  const homeElement = (
    <div className="min-h-screen flex flex-col bg-[#FCF9F3] text-[#1C1C18]">
      {renderNavbar('home')}
      <main className="flex-1">
        <HeroSection
          onNavigateRegister={() => navigateTo('register')}
          onNavigateBookDetail={(id) => navigateTo('book-detail', id)}
          onNavigateAuthor={(authorId) => navigateTo('author-detail', authorId || 'julian-cross')}
        />

        <CategoryFilterPills
          selectedCategory={selectedCategory}
          onSelectCategory={(cat) => {
            handleSelectCategory(cat)
            navigateTo('catalog')
          }}
        />

        <TrendingSection
          activeCategory={selectedCategory}
          onNavigateBookDetail={(id) => navigateTo('book-detail', id)}
          onNavigateAuthor={(authorId) => navigateTo('author-detail', authorId || 'julian-cross')}
          onNavigateCatalog={() => navigateTo('catalog')}
        />

        <CuratedCollectionsSection
          onNavigateCatalog={() => navigateTo('catalog')}
        />

        <ReviewsSection />
      </main>

      <Footer
        onNavigateCatalog={() => navigateTo('catalog')}
        onNavigateCommunity={(sec) => navigateTo('community', sec)}
      />
    </div>
  )

  const catalogElement = (
    <div className="min-h-screen flex flex-col bg-[#FAF7F2] text-[#2E2722]">
      {renderNavbar('catalog')}
      <CatalogPage
        onNavigateHome={() => navigateTo('home')}
        onNavigateBookDetail={(id) => navigateTo('book-detail', id)}
        onNavigateAuthor={(authorId) => navigateTo('author-detail', authorId || 'julian-cross')}
        initialCategory={selectedCategory}
      />
      <Footer
        onNavigateCatalog={() => navigateTo('catalog')}
        onNavigateCommunity={(sec) => navigateTo('community', sec)}
      />
    </div>
  )

  const authorsElement = (
    <div className="min-h-screen flex flex-col bg-[#FCF9F3] text-[#1C1C18]">
      {renderNavbar('author')}
      <main className="flex-1">
        <AuthorsDirectoryPage
          onNavigateHome={() => navigateTo('home')}
          onNavigateAuthorDetail={(authorId) => navigateTo('author-detail', authorId)}
          onNavigateBookDetail={(id) => navigateTo('book-detail', id)}
        />
      </main>
      <Footer
        onNavigateCatalog={() => navigateTo('catalog')}
        onNavigateCommunity={(sec) => navigateTo('community', sec)}
      />
    </div>
  )

  const communityElement = (
    <div className="min-h-screen flex flex-col bg-[#FCF9F3] text-[#1C1C18]">
      {renderNavbar('community')}
      <main className="flex-1">
        <CommunityPage
          initialSection={communityTabParam}
          onNavigateHome={() => navigateTo('home')}
          onNavigateCatalog={() => navigateTo('catalog')}
          onNavigateAuthor={(authorId) => navigateTo('author-detail', authorId || 'julian-cross')}
          onNavigateBookDetail={(id) => navigateTo('book-detail', id)}
        />
      </main>
      <Footer
        onNavigateCatalog={() => navigateTo('catalog')}
        onNavigateCommunity={(sec) => navigateTo('community', sec)}
      />
    </div>
  )

  const profileElement = (
    <div className="min-h-screen flex flex-col bg-[#FCF9F3] text-[#1C1C18]">
      {renderNavbar('profile')}
      <main className="flex-1">
        <ProfilePage
          initialTab={profileShelfParam ? 'shelves' : profileTabParam}
          initialShelfId={profileShelfParam}
          userProfile={{
            ...userProfile,
            role: userProfile.role === 'admin' ? 'Administrator Bookly' : 'Pembaca Aktif & Pengulas Sastra'
          }}
          onUpdateProfile={(updated) =>
            setUserProfile((prev) => ({
              ...prev,
              name: updated.name,
              avatar: updated.avatar
            }))
          }
          onNavigateHome={() => navigateTo('home')}
          onNavigateAuthor={(authorId) => navigateTo('author-detail', authorId || 'julian-cross')}
          onNavigateBookDetail={(id) => navigateTo('book-detail', id)}
        />
      </main>
      <Footer
        onNavigateCatalog={() => navigateTo('catalog')}
        onNavigateCommunity={(sec) => navigateTo('community', sec)}
      />
    </div>
  )

  const adminElement = (
    <div className="min-h-screen flex flex-col bg-[#FCF9F3] text-[#1C1C18]">
      {renderNavbar('admin')}
      <main className="flex-1">
        <AdminPage
          isLoggedIn={isLoggedIn}
          isAuthLoading={isAuthLoading}
          userProfile={userProfile}
          initialTab={adminTabParam}
          onTabChange={(nextTab) => {
            navigate(nextTab === 'authors' ? '/admin?tab=authors' : '/admin')
          }}
          onNavigateHome={() => navigateTo('home')}
          onNavigateLogin={() => navigateTo('login')}
          onSwitchAccount={() => {
            authApi.logout()
            setIsLoggedIn(false)
            setUserProfile({ user_id: null, name: 'Dewi Anggraini', email: '', role: 'user', avatar: null })
            navigateTo('login')
          }}
          onNavigateBookDetail={(id) => navigateTo('book-detail', id)}
        />
      </main>
      <Footer
        onNavigateCatalog={() => navigateTo('catalog')}
        onNavigateCommunity={(sec) => navigateTo('community', sec)}
      />
    </div>
  )

  return (
    <Routes>
      <Route path="/" element={homeElement} />
      <Route
        path="/register"
        element={
          <RegisterPage
            onNavigateToLogin={() => navigateTo('login')}
            onNavigateLogin={() => navigateTo('login')}
            onNavigateToHome={() => navigateTo('home')}
            onNavigateHome={() => navigateTo('home')}
            onRegisterSuccess={(user) => handleAuthSuccess(user)}
          />
        }
      />
      <Route
        path="/login"
        element={
          <LoginPage
            onNavigateToRegister={() => navigateTo('register')}
            onNavigateToHome={() => navigateTo('home')}
            onLoginSuccess={(user) => handleAuthSuccess(user)}
          />
        }
      />
      <Route path="/catalog" element={catalogElement} />
      <Route path="/katalog" element={catalogElement} />
      <Route path="/collections" element={catalogElement} />
      <Route path="/koleksi" element={catalogElement} />
      <Route
        path="/book/:bookId"
        element={
          <BookDetailRoute
            renderNavbar={renderNavbar}
            getActiveBookData={getActiveBookData}
            setSelectedBookId={setSelectedBookId}
            navigateTo={navigateTo}
            setSelectedCategory={setSelectedCategory}
          />
        }
      />
      <Route
        path="/book"
        element={
          <BookDetailRoute
            renderNavbar={renderNavbar}
            getActiveBookData={getActiveBookData}
            setSelectedBookId={setSelectedBookId}
            navigateTo={navigateTo}
            setSelectedCategory={setSelectedCategory}
          />
        }
      />
      <Route path="/author" element={authorsElement} />
      <Route path="/penulis" element={authorsElement} />
      <Route
        path="/author/:authorId"
        element={
          <AuthorDetailRoute
            renderNavbar={renderNavbar}
            selectedAuthorId={selectedAuthorId}
            setSelectedAuthorId={setSelectedAuthorId}
            navigateTo={navigateTo}
          />
        }
      />
      <Route path="/community" element={communityElement} />
      <Route path="/komunitas" element={communityElement} />
      <Route path="/profile" element={profileElement} />
      <Route path="/profil" element={profileElement} />
      <Route path="/admin" element={adminElement} />
      <Route path="/admin/*" element={adminElement} />
      <Route path="*" element={homeElement} />
    </Routes>
  )
}

export default function App() {
  return (
    <BrowserRouter>
      <AppContent />
    </BrowserRouter>
  )
}

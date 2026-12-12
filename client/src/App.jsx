import React, { useState, useEffect } from 'react'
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
import { authApi, getStoredUser, clearAuth } from './services/api'

function parseHash() {
  const rawHash = window.location.hash || ''
  const hash = rawHash.toLowerCase()

  if (hash === '#register' || hash === '#/register') {
    return { view: 'register', bookId: null, authorId: null, tab: 'reading', communitySection: 'reviews' }
  }
  if (hash === '#login' || hash === '#/login') {
    return { view: 'login', bookId: null, authorId: null, tab: 'reading', communitySection: 'reviews' }
  }
  if (hash === '#admin' || hash === '#/admin' || hash.startsWith('#/admin/')) {
    return { view: 'admin', bookId: null, authorId: null, tab: 'reading', communitySection: 'reviews' }
  }
  if (
    hash === '#catalog' ||
    hash === '#/catalog' ||
    hash === '#katalog' ||
    hash === '#/katalog' ||
    hash === '#collections' ||
    hash === '#/collections' ||
    hash === '#koleksi' ||
    hash === '#/koleksi'
  ) {
    return { view: 'catalog', bookId: null, authorId: null, tab: 'reading', communitySection: 'reviews' }
  }
  if (hash.startsWith('#/author/') || hash.startsWith('#author/')) {
    const parts = rawHash.split('/')
    const authorId = decodeURIComponent(parts[2] || '')
    return authorId
      ? { view: 'author-detail', bookId: null, authorId, tab: 'reading', communitySection: 'reviews' }
      : { view: 'authors', bookId: null, authorId: null, tab: 'reading', communitySection: 'reviews' }
  }
  if (hash === '#author' || hash === '#/author' || hash === '#penulis' || hash === '#/penulis') {
    return { view: 'authors', bookId: null, authorId: null, tab: 'reading', communitySection: 'reviews' }
  }
  if (
    hash === '#community' ||
    hash.startsWith('#/community') ||
    hash === '#komunitas' ||
    hash.startsWith('#/komunitas')
  ) {
    let section = 'reviews'
    if (hash.includes('guideline') || hash.includes('pedoman')) section = 'guidelines'
    else if (hash.includes('help') || hash.includes('bantuan')) section = 'help'
    return { view: 'community', bookId: null, authorId: null, tab: 'reading', communitySection: section }
  }
  if (
    hash === '#profile' ||
    hash.startsWith('#/profile') ||
    hash === '#profil' ||
    hash.startsWith('#/profil')
  ) {
    let tab = 'reading'
    if (hash.includes('favorite') || hash.includes('favorit')) tab = 'favorites'
    else if (hash.includes('wishlist') || hash.includes('ingin')) tab = 'wishlist'
    else if (hash.includes('finished') || hash.includes('selesai')) tab = 'finished'
    else if (hash.includes('reviews') || hash.includes('ulasan')) tab = 'reviews'
    return { view: 'profile', bookId: null, authorId: null, tab, communitySection: 'reviews' }
  }
  if (hash.startsWith('#book/') || hash.startsWith('#/book/')) {
    const parts = rawHash.split('/')
    const id = decodeURIComponent((parts[2] || '').split('?')[0])
    return id
      ? { view: 'book-detail', bookId: id, authorId: null, tab: 'reading', communitySection: 'reviews' }
      : { view: 'catalog', bookId: null, authorId: null, tab: 'reading', communitySection: 'reviews' }
  }
  return { view: 'home', bookId: null, authorId: null, tab: 'reading', communitySection: 'reviews' }
}

export default function App() {
  const [selectedCategory, setSelectedCategory] = useState('all')
  const [searchQuery, setSearchQuery] = useState('')

  const stored = getStoredUser()
  const [isLoggedIn, setIsLoggedIn] = useState(Boolean(stored))
  const [userProfile, setUserProfile] = useState(stored || null)

  useEffect(() => {
    authApi
      .getMe()
      .then((user) => {
        if (user) {
          setIsLoggedIn(true)
          setUserProfile(user)
        } else {
          setIsLoggedIn(false)
          setUserProfile(null)
        }
      })
      .catch(() => {
        clearAuth()
        setIsLoggedIn(false)
        setUserProfile(null)
      })
  }, [])

  const initialRoute = parseHash()
  const [currentView, setCurrentView] = useState(initialRoute.view)
  const [selectedBookId, setSelectedBookId] = useState(initialRoute.bookId)
  const [selectedAuthorId, setSelectedAuthorId] = useState(initialRoute.authorId)
  const [profileTab, setProfileTab] = useState(initialRoute.tab || 'reading')
  const [communitySection, setCommunitySection] = useState(initialRoute.communitySection || 'reviews')

  useEffect(() => {
    window.scrollTo(0, 0)
  }, [currentView])

  useEffect(() => {
    const handleHashChange = () => {
      const route = parseHash()
      setCurrentView(route.view)
      if (route.bookId !== undefined) setSelectedBookId(route.bookId)
      if (route.authorId !== undefined) setSelectedAuthorId(route.authorId)
      if (route.tab) setProfileTab(route.tab)
      if (route.communitySection) setCommunitySection(route.communitySection)
      window.scrollTo(0, 0)
    }

    window.addEventListener('hashchange', handleHashChange)
    return () => window.removeEventListener('hashchange', handleHashChange)
  }, [])

  const navigateTo = (view, paramId = null, tab = 'reading') => {
    setCurrentView(view)
    if (view === 'register') {
      window.location.hash = '#/register'
    } else if (view === 'login') {
      window.location.hash = '#/login'
    } else if (view === 'admin') {
      window.location.hash = '#/admin'
    } else if (view === 'catalog' || view === 'katalog') {
      window.location.hash = '#/catalog'
    } else if (view === 'community' || view === 'komunitas') {
      const sec = paramId || 'reviews'
      setCommunitySection(sec)
      window.location.hash = sec !== 'reviews' ? `#/community?tab=${sec}` : '#/community'
    } else if (view === 'book-detail') {
      if (!paramId) {
        setCurrentView('catalog')
        window.location.hash = '#/catalog'
        return
      }
      setSelectedBookId(paramId)
      window.location.hash = `#/book/${encodeURIComponent(paramId)}`
    } else if (view === 'author-detail' || (view === 'author' && paramId)) {
      if (!paramId) {
        setCurrentView('authors')
        window.location.hash = '#/author'
        return
      }
      setSelectedAuthorId(paramId)
      window.location.hash = `#/author/${encodeURIComponent(paramId)}`
    } else if (view === 'authors' || view === 'author' || view === 'authors-directory') {
      window.location.hash = '#/author'
    } else if (view === 'profile') {
      setProfileTab(tab)
      window.location.hash = tab !== 'reading' ? `#/profile?tab=${tab}` : '#/profile'
    } else {
      if (window.location.hash && window.location.hash !== '#/' && window.location.hash !== '#') {
        window.location.hash = '#/'
      }
    }
    window.scrollTo(0, 0)
  }

  const handleAuthSuccess = (user) => {
    setIsLoggedIn(true)
    setUserProfile(user || null)
    if (user?.role === 'admin') {
      navigateTo('admin')
    } else {
      navigateTo('profile')
    }
  }

  const renderNavbar = (activeNav = 'home') => (
    <Navbar
      activeNav={activeNav}
      isLoggedIn={isLoggedIn}
      userName={userProfile?.name || ''}
      userRole={userProfile?.role || 'user'}
      userAvatar={userProfile?.avatar_url || userProfile?.avatar || null}
      searchQuery={searchQuery}
      onSearchChange={setSearchQuery}
      onSearchSubmit={(q) => {
        setSearchQuery(q)
        navigateTo('catalog')
      }}
      onLogout={() => {
        authApi.logout()
        setIsLoggedIn(false)
        setUserProfile(null)
        navigateTo('home')
      }}
      onNavigateLogin={() => navigateTo('login')}
      onNavigateRegister={() => navigateTo('register')}
      onNavigateHome={() => navigateTo('home')}
      onNavigateCatalog={() => navigateTo('catalog')}
      onNavigateAuthor={(authorId) => navigateTo(authorId ? 'author-detail' : 'authors', authorId)}
      onNavigateCommunity={(section) => navigateTo('community', section || 'reviews')}
      onNavigateProfile={() => navigateTo('profile')}
      onNavigateAdmin={() => navigateTo('admin')}
    />
  )

  const renderFooter = () => (
    <Footer
      onNavigateHome={() => navigateTo('home')}
      onNavigateCatalog={() => navigateTo('catalog')}
      onNavigateAuthor={() => navigateTo('authors')}
      onNavigateCommunity={(sec) => navigateTo('community', sec)}
    />
  )

  if (currentView === 'register') {
    return (
      <RegisterPage
        onNavigateToLogin={() => navigateTo('login')}
        onNavigateToHome={() => navigateTo('home')}
        onRegisterSuccess={handleAuthSuccess}
      />
    )
  }

  if (currentView === 'login') {
    return (
      <LoginPage
        onNavigateToRegister={() => navigateTo('register')}
        onNavigateToHome={() => navigateTo('home')}
        onLoginSuccess={handleAuthSuccess}
      />
    )
  }

  if (currentView === 'admin') {
    return (
      <div className="min-h-screen flex flex-col bg-[#FCF9F3] text-[#1C1C18]">
        {renderNavbar('admin')}
        <main className="flex-1">
          <AdminPage
            isLoggedIn={isLoggedIn}
            userProfile={userProfile}
            onNavigateHome={() => navigateTo('home')}
            onNavigateLogin={() => navigateTo('login')}
            onNavigateBookDetail={(id) => navigateTo('book-detail', id)}
          />
        </main>
        {renderFooter()}
      </div>
    )
  }

  if (currentView === 'catalog' || currentView === 'katalog') {
    return (
      <div className="min-h-screen flex flex-col bg-[#FAF7F2] text-[#2E2722]">
        {renderNavbar('catalog')}
        <main className="flex-1">
          <CatalogPage
            onNavigateHome={() => navigateTo('home')}
            onNavigateBookDetail={(id) => navigateTo('book-detail', id)}
            onNavigateAuthor={(authorId) =>
              navigateTo(authorId ? 'author-detail' : 'authors', authorId)
            }
            initialCategory={selectedCategory}
            searchQuery={searchQuery}
            onSearchQueryChange={setSearchQuery}
          />
        </main>
        {renderFooter()}
      </div>
    )
  }

  if (currentView === 'book-detail') {
    return (
      <div className="min-h-screen flex flex-col bg-[#FCF9F3] text-[#1C1C18]">
        {renderNavbar('home')}
        <main className="flex-1">
          <BookDetailPage
            bookId={selectedBookId}
            isLoggedIn={isLoggedIn}
            currentUser={userProfile}
            onNavigateHome={() => navigateTo('home')}
            onNavigateCatalog={() => navigateTo('catalog')}
            onNavigateAuthor={(authorId) =>
              navigateTo(authorId ? 'author-detail' : 'authors', authorId)
            }
            onNavigateCategory={(cat) => {
              setSelectedCategory(cat)
              navigateTo('catalog')
            }}
            onNavigateLogin={() => navigateTo('login')}
          />
        </main>
        {renderFooter()}
      </div>
    )
  }

  if (currentView === 'authors') {
    return (
      <div className="min-h-screen flex flex-col bg-[#FCF9F3] text-[#1C1C18]">
        {renderNavbar('author')}
        <main className="flex-1">
          <AuthorsDirectoryPage
            onNavigateHome={() => navigateTo('home')}
            onNavigateAuthorDetail={(authorId) => navigateTo('author-detail', authorId)}
            onNavigateBookDetail={(id) => navigateTo('book-detail', id)}
          />
        </main>
        {renderFooter()}
      </div>
    )
  }

  if (currentView === 'author-detail' || currentView === 'author') {
    return (
      <div className="min-h-screen flex flex-col bg-[#FCF9F3] text-[#1C1C18]">
        {renderNavbar('author')}
        <main className="flex-1">
          <AuthorPage
            authorId={selectedAuthorId}
            onNavigateHome={() => navigateTo('home')}
            onNavigateAuthorsDirectory={() => navigateTo('authors')}
            onNavigateBookDetail={(id) => navigateTo('book-detail', id)}
          />
        </main>
        {renderFooter()}
      </div>
    )
  }

  if (currentView === 'community' || currentView === 'komunitas') {
    return (
      <div className="min-h-screen flex flex-col bg-[#FCF9F3] text-[#1C1C18]">
        {renderNavbar('community')}
        <main className="flex-1">
          <CommunityPage
            initialSection={communitySection}
            onNavigateHome={() => navigateTo('home')}
            onNavigateCatalog={() => navigateTo('catalog')}
            onNavigateBookDetail={(id) => navigateTo('book-detail', id)}
          />
        </main>
        {renderFooter()}
      </div>
    )
  }

  if (currentView === 'profile') {
    return (
      <div className="min-h-screen flex flex-col bg-[#FCF9F3] text-[#1C1C18]">
        {renderNavbar('profile')}
        <main className="flex-1">
          <ProfilePage
            isLoggedIn={isLoggedIn}
            initialTab={profileTab}
            userProfile={userProfile}
            onUpdateProfile={(updated) => setUserProfile(updated)}
            onNavigateHome={() => navigateTo('home')}
            onNavigateCatalog={() => navigateTo('catalog')}
            onNavigateLogin={() => navigateTo('login')}
            onNavigateAdmin={() => navigateTo('admin')}
            onNavigateBookDetail={(id) => navigateTo('book-detail', id)}
          />
        </main>
        {renderFooter()}
      </div>
    )
  }

  return (
    <div className="min-h-screen flex flex-col bg-[#FCF9F3] text-[#1C1C18]">
      {renderNavbar('home')}
      <main className="flex-1">
        <HeroSection
          isLoggedIn={isLoggedIn}
          onNavigateRegister={() => navigateTo('register')}
          onNavigateCatalog={() => navigateTo('catalog')}
          onNavigateBookDetail={(id) => navigateTo('book-detail', id)}
          onNavigateAuthor={(authorId) =>
            navigateTo(authorId ? 'author-detail' : 'authors', authorId)
          }
        />

        <CategoryFilterPills
          selectedCategory={selectedCategory}
          onSelectCategory={(cat) => {
            setSelectedCategory(cat)
            navigateTo('catalog')
          }}
        />

        <TrendingSection
          activeCategory={selectedCategory}
          onNavigateBookDetail={(id) => navigateTo('book-detail', id)}
          onNavigateAuthor={(authorId) =>
            navigateTo(authorId ? 'author-detail' : 'authors', authorId)
          }
          onNavigateCatalog={() => navigateTo('catalog')}
        />

        <CuratedCollectionsSection
          onNavigateCatalog={(catSlug) => {
            if (catSlug) setSelectedCategory(catSlug)
            navigateTo('catalog')
          }}
        />

        <ReviewsSection onNavigateBookDetail={(id) => navigateTo('book-detail', id)} />
      </main>

      {renderFooter()}
    </div>
  )
}

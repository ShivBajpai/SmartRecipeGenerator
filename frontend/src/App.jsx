import { Navigate, Route, Routes } from 'react-router-dom'
import Layout from './components/Layout'
import CookingAssistantPage from './pages/CookingAssistantPage'
import CookingHistoryPage from './pages/CookingHistoryPage'
import FavouritesPage from './pages/FavouritesPage'
import HomePage from './pages/HomePage'
import LeftoverManagerPage from './pages/LeftoverManagerPage'
import LoginPage from './pages/LoginPage'
import NotFoundPage from './pages/NotFoundPage'
import RecipeGeneratorPage from './pages/RecipeGeneratorPage'
import SettingsPage from './pages/SettingsPage'
import ShoppingListPage from './pages/ShoppingListPage'
import SmartIngredientInputPage from './pages/SmartIngredientInputPage'
import { hasLocalPreviewAccess } from './services/authService'

/**
 * Lightweight route gate: shows the YumAi /login welcome page first
 * until the user either completes Google sign-in (once Firebase is configured)
 * or clicks "Explore in Local Preview".
 */
function ProtectedApp({ children }) {
  if (!hasLocalPreviewAccess()) {
    return <Navigate to="/login" replace />
  }
  return <Layout>{children}</Layout>
}

function App() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route
        path="/"
        element={
          <ProtectedApp>
            <HomePage />
          </ProtectedApp>
        }
      />
      <Route
        path="/ingredients"
        element={
          <ProtectedApp>
            <SmartIngredientInputPage />
          </ProtectedApp>
        }
      />
      <Route
        path="/recipes"
        element={
          <ProtectedApp>
            <RecipeGeneratorPage />
          </ProtectedApp>
        }
      />
      <Route
        path="/assistant"
        element={
          <ProtectedApp>
            <CookingAssistantPage />
          </ProtectedApp>
        }
      />
      <Route
        path="/leftovers"
        element={
          <ProtectedApp>
            <LeftoverManagerPage />
          </ProtectedApp>
        }
      />
      <Route
        path="/shopping-list"
        element={
          <ProtectedApp>
            <ShoppingListPage />
          </ProtectedApp>
        }
      />
      <Route
        path="/favourites"
        element={
          <ProtectedApp>
            <FavouritesPage />
          </ProtectedApp>
        }
      />
      <Route
        path="/history"
        element={
          <ProtectedApp>
            <CookingHistoryPage />
          </ProtectedApp>
        }
      />
      <Route
        path="/settings"
        element={
          <ProtectedApp>
            <SettingsPage />
          </ProtectedApp>
        }
      />
      <Route path="/dashboard" element={<Navigate to="/" replace />} />
      <Route
        path="*"
        element={
          <ProtectedApp>
            <NotFoundPage />
          </ProtectedApp>
        }
      />
    </Routes>
  )
}

export default App

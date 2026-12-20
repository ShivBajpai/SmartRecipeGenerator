import { Navigate, Route, Routes } from 'react-router-dom'
import Layout from './components/Layout'
import CookingAssistantPage from './pages/CookingAssistantPage'
import CookingHistoryPage from './pages/CookingHistoryPage'
import FavouritesPage from './pages/FavouritesPage'
import HomePage from './pages/HomePage'
import LeftoverManagerPage from './pages/LeftoverManagerPage'
import NotFoundPage from './pages/NotFoundPage'
import RecipeGeneratorPage from './pages/RecipeGeneratorPage'
import SettingsPage from './pages/SettingsPage'
import ShoppingListPage from './pages/ShoppingListPage'
import SmartIngredientInputPage from './pages/SmartIngredientInputPage'

function App() {
  return (
    <Layout>
      <Routes>
        <Route path="/" element={<HomePage />} />
        <Route path="/ingredients" element={<SmartIngredientInputPage />} />
        <Route path="/recipes" element={<RecipeGeneratorPage />} />
        <Route path="/assistant" element={<CookingAssistantPage />} />
        <Route path="/leftovers" element={<LeftoverManagerPage />} />
        <Route path="/shopping-list" element={<ShoppingListPage />} />
        <Route path="/favourites" element={<FavouritesPage />} />
        <Route path="/history" element={<CookingHistoryPage />} />
        <Route path="/settings" element={<SettingsPage />} />
        {/* Redirect old placeholder path so there is only one Dashboard route */}
        <Route path="/dashboard" element={<Navigate to="/" replace />} />
        <Route path="*" element={<NotFoundPage />} />
      </Routes>
    </Layout>
  )
}

export default App

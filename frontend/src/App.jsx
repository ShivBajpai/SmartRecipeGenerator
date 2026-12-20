import { Route, Routes } from 'react-router-dom'
import Layout from './components/Layout'
import CookingAssistantPage from './pages/CookingAssistantPage'
import HomePage from './pages/HomePage'
import LeftoverManagerPage from './pages/LeftoverManagerPage'
import NotFoundPage from './pages/NotFoundPage'
import RecipeGeneratorPage from './pages/RecipeGeneratorPage'
import ShoppingListPage from './pages/ShoppingListPage'
import SmartIngredientInputPage from './pages/SmartIngredientInputPage'
import UserDashboardPage from './pages/UserDashboardPage'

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
        <Route path="/dashboard" element={<UserDashboardPage />} />
        <Route path="*" element={<NotFoundPage />} />
      </Routes>
    </Layout>
  )
}

export default App

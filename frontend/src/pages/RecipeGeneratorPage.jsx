import ModulePlaceholder from '../components/ModulePlaceholder'
import { MODULES } from '../utilities/navigation'

function RecipeGeneratorPage() {
  const module = MODULES.find((item) => item.id === 'recipes')
  return <ModulePlaceholder module={module} />
}

export default RecipeGeneratorPage

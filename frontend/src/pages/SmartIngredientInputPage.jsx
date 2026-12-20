import ModulePlaceholder from '../components/ModulePlaceholder'
import { MODULES } from '../utilities/navigation'

function SmartIngredientInputPage() {
  const module = MODULES.find((item) => item.id === 'ingredients')
  return <ModulePlaceholder module={module} />
}

export default SmartIngredientInputPage

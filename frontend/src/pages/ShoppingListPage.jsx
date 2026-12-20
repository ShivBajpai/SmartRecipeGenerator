import ModulePlaceholder from '../components/ModulePlaceholder'
import { MODULES } from '../utilities/navigation'

function ShoppingListPage() {
  const module = MODULES.find((item) => item.id === 'shopping-list')
  return <ModulePlaceholder module={module} />
}

export default ShoppingListPage

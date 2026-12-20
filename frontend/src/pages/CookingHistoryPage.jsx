import ModulePlaceholder from '../components/ModulePlaceholder'
import { PERSONAL_PAGES } from '../utilities/navigation'

function CookingHistoryPage() {
  const page = PERSONAL_PAGES.find((item) => item.id === 'history')
  return <ModulePlaceholder module={page} />
}

export default CookingHistoryPage

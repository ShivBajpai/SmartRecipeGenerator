import ModulePlaceholder from '../components/ModulePlaceholder'
import { MODULES } from '../utilities/navigation'

function CookingAssistantPage() {
  const module = MODULES.find((item) => item.id === 'assistant')
  return <ModulePlaceholder module={module} />
}

export default CookingAssistantPage

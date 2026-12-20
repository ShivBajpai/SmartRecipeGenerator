import ModulePlaceholder from '../components/ModulePlaceholder'
import { MODULES } from '../utilities/navigation'

function LeftoverManagerPage() {
  const module = MODULES.find((item) => item.id === 'leftovers')
  return <ModulePlaceholder module={module} />
}

export default LeftoverManagerPage

import ModulePlaceholder from '../components/ModulePlaceholder'
import { MODULES } from '../utilities/navigation'

function UserDashboardPage() {
  const module = MODULES.find((item) => item.id === 'dashboard')
  return <ModulePlaceholder module={module} />
}

export default UserDashboardPage

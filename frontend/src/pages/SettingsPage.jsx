import ModulePlaceholder from '../components/ModulePlaceholder'
import { PERSONAL_PAGES } from '../utilities/navigation'

function SettingsPage() {
  const page = PERSONAL_PAGES.find((item) => item.id === 'settings')
  return <ModulePlaceholder module={page} />
}

export default SettingsPage

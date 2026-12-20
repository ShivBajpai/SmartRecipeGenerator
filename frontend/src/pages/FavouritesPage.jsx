import ModulePlaceholder from '../components/ModulePlaceholder'
import { PERSONAL_PAGES } from '../utilities/navigation'

function FavouritesPage() {
  const page = PERSONAL_PAGES.find((item) => item.id === 'favourites')
  return <ModulePlaceholder module={page} />
}

export default FavouritesPage

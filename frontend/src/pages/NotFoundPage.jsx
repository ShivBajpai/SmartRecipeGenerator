import { Link } from 'react-router-dom'
import Button from '../components/Button'

function NotFoundPage() {
  return (
    <section className="mx-auto max-w-lg py-10 text-center">
      <div className="rounded-3xl border border-sand bg-white p-8 shadow-sm sm:p-10">
        <span className="inline-flex rounded-full bg-apricot-light px-3.5 py-1 text-xs font-semibold uppercase tracking-wider text-apricot-dark">
          404 Error
        </span>
        <h1 className="mt-4 text-3xl font-bold text-ink">Page not found</h1>
        <p className="mt-2 text-sm text-ink-muted sm:text-base">
          The page you&apos;re looking for doesn&apos;t exist or may have moved.
        </p>
        <div className="mt-6">
          <Link to="/">
            <Button variant="primary">Return Home</Button>
          </Link>
        </div>
      </div>
    </section>
  )
}

export default NotFoundPage

import { Link } from 'react-router'
import { SectionDivider } from '../components/SectionDivider'

export function ForgotPasswordPage() {
  return (
    <div className="mx-auto flex w-full max-w-lg flex-1 items-center px-5 py-10 sm:px-8 sm:py-16">
      <title>Forgot password | Tales at the Table</title>
      <section aria-labelledby="recovery-title" className="w-full rounded-xl border border-card-line bg-night/95 px-6 py-8 text-center shadow-2xl sm:px-10 sm:py-10">
        <SectionDivider />
        <h1 id="recovery-title" className="mt-4 font-display text-5xl leading-none font-semibold">
          Forgot password?
        </h1>
        <p className="mt-4 text-sm leading-relaxed text-muted">
          Contact the person who manages this Tales at the Table installation and ask them to reset the password for your account. Include the email address you use to log in.
        </p>
        <Link className="back-link mt-6 flex min-h-11 w-full items-center justify-center rounded-md px-4 py-2.5 text-sm font-medium" to="/">
          Back to log in
        </Link>
      </section>
    </div>
  )
}

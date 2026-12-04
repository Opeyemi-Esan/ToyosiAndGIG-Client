import { Link, Outlet } from 'react-router-dom'
import ThemeToggle from '../../shared/components/ThemeToggle'
import { SITE } from '../../shared/constants/site'
import logo from '../../assets/images/logo.png'
import businessBanner from '../../assets/images/LoginRegister.jpg'

const AuthLayout = () => (
  <div className="flex min-h-svh flex-col">
    <header className="container-x flex h-16 items-center justify-between">
      <Link to="/" className="flex items-center gap-2.5 font-bold">
        <img src={logo} alt="" width="40" height="40" className="h-10 w-10 rounded-full" />
        {SITE.name}
      </Link>
      <ThemeToggle />
    </header>
     <main className="grid flex-1 place-items-center px-4 py-8 sm:py-10">
      <div className="grid w-full max-w-4xl overflow-hidden rounded-2xl border border-line bg-surface shadow-lg lg:grid-cols-2">
        {/* order-first = on top on mobile; lg:order-last = on the right on desktop */}
        <aside className="relative order-first h-48 sm:h-64 lg:order-last lg:h-auto lg:min-h-[32rem]">
          <img
            src={businessBanner}
            alt={SITE.name}
            className="absolute inset-0 h-full w-full object-cover object-[center_20%] md:object-center"
          />
          <div className="absolute inset-0 bg-black/30" aria-hidden="true" />
        </aside>
        <div className="p-6 sm:p-8 lg:p-10">
          <Outlet />
        </div>
      </div>
    </main>
  </div>
)

export default AuthLayout
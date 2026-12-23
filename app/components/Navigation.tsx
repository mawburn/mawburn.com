import { Link, NavLink } from 'react-router'

export const navItems = [
  { to: '/about', label: 'About' },
  { to: '/blog', label: 'Blog' },
  { to: '/resume', label: 'Résumé' },
  { to: '/contact', label: 'Contact' },
] as const

export function Navigation() {
  return (
    <header className="site-header relative z-20">
      <div className="wrap flex h-nav items-center justify-between gap-3 phone:gap-4">
        <Link
          to="/"
          className="plain-link py-2.5 text-[1.15rem] font-bold max-[380px]:text-base phone:text-xl"
        >
          mawburn
        </Link>

        <nav aria-label="Primary navigation">
          <ul className="flex gap-3.5 text-base font-medium max-[380px]:gap-2.5 max-[340px]:gap-2 max-[340px]:text-[0.8125rem] phone:gap-[clamp(18px,2.6vw,36px)] phone:text-lg">
            {navItems.map(item => (
              <li key={item.to}>
                <NavLink to={item.to} prefetch="intent" className="plain-link block py-2.5">
                  {item.label}
                </NavLink>
              </li>
            ))}
          </ul>
        </nav>
      </div>
    </header>
  )
}

import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Menu, X, Wallet, ShoppingBag, CheckCircle, Settings } from 'lucide-react'
import DarkModeToggle from './DarkModeToggle'

export default function Navbar() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)

  const navigation = [
    { name: 'Features', href: '#features' },
    { name: 'How It Works', href: '#how-it-works' },
    { name: 'Testimonials', href: '#testimonials' },
  ]

  const appLinks = [
    { name: 'Wallet', href: '/wallet', icon: Wallet },
    { name: 'Orders', href: '/orders', icon: ShoppingBag },
    { name: 'Verify Session', href: '/verify', icon: CheckCircle },
    { name: 'Admin', href: '/admin', icon: Settings },
  ]

  return (
    <nav className="fixed top-0 w-full z-50 glass border-b border-border dark:bg-gray-900">
      <div className="container-safe">
        <div className="flex items-center justify-between h-16">

          {/* Logo */}
          <Link to="/" className="flex items-center gap-2 group">
            <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-primary-500 to-primary-600 flex items-center justify-center text-white font-bold shadow-md">
              ⚡
            </div>
            <span className="text-xl font-heading font-bold text-dark-text dark:text-white hidden sm:inline">
              FlashCart
            </span>
          </Link>

          {/* Desktop Navigation */}
          <div className="hidden md:flex items-center gap-8">
            {navigation.map((item) => (
              <a key={item.name} href={item.href}
                className="text-secondary-text dark:text-slate-300 font-medium hover:text-primary-500">
                {item.name}
              </a>
            ))}

            <div className="flex items-center gap-2 pl-8 border-l border-border dark:border-gray-700">
              {appLinks.map((item) => {
                const Icon = item.icon
                return (
                  <Link key={item.name} to={item.href}
                    className="p-2 text-secondary-text dark:text-slate-300 hover:text-primary-500 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-lg">
                    <Icon size={20} />
                  </Link>
                )
              })}
            </div>
          </div>

          {/* Right Section */}
          <div className="flex items-center gap-3">

            <a href="#cta"
              className="hidden sm:inline-block px-6 py-2.5 bg-primary-500 text-white font-semibold rounded-lg hover:bg-primary-600">
              Get Started
            </a>

            <DarkModeToggle />

            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="md:hidden p-2 text-dark-text dark:text-white hover:bg-gray-100 dark:hover:bg-gray-800 rounded-lg"
            >
              {mobileMenuOpen ? <X size={24} /> : <Menu size={24} />}
            </button>

          </div>
        </div>

        {/* Mobile Menu */}
        {mobileMenuOpen && (
          <div className="md:hidden bg-white dark:bg-gray-900 border-t border-border">
            <div className="py-4 px-4 space-y-3">

              {navigation.map((item) => (
                <a key={item.name} href={item.href}
                  className="block px-4 py-2 text-secondary-text dark:text-slate-300 hover:text-primary-500 hover:bg-gray-50 dark:hover:bg-gray-800 rounded-lg"
                  onClick={() => setMobileMenuOpen(false)}>
                  {item.name}
                </a>
              ))}

              <div className="border-t border-border dark:border-gray-700 my-3 pt-3">
                {appLinks.map((item) => {
                  const Icon = item.icon
                  return (
                    <Link key={item.name} to={item.href}
                      className="flex items-center gap-2 px-4 py-2 text-secondary-text dark:text-slate-300 hover:text-primary-500 hover:bg-gray-50 dark:hover:bg-gray-800 rounded-lg"
                      onClick={() => setMobileMenuOpen(false)}>
                      <Icon size={18} />
                      {item.name}
                    </Link>
                  )
                })}
              </div>

              <a href="#cta"
                className="block w-full px-6 py-2.5 bg-primary-500 text-white font-semibold rounded-lg text-center"
                onClick={() => setMobileMenuOpen(false)}>
                Get Started
              </a>

            </div>
          </div>
        )}
      </div>
    </nav>
  )
}
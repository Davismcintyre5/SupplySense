import { useState, useRef, useEffect } from 'react'
import { Link, useNavigate, useLocation } from 'react-router-dom'
import { Menu, X, ChevronDown, Sun, Moon } from 'lucide-react'
import Button from '../common/Button'
import api from '../../services/api'
import { useAuthStore } from '../../store/authStore'

export default function Navbar() {
  const [mobileOpen, setMobileOpen] = useState(false)
  const [supportOpen, setSupportOpen] = useState(false)
  const [systemName, setSystemName] = useState('SupplySense')
  const [dark, setDark] = useState(() => localStorage.getItem('supplysense-theme') === 'dark')
  const supportRef = useRef<HTMLDivElement>(null)
  const navigate = useNavigate()
  const location = useLocation()
  const token = useAuthStore((state) => state.token)

  useEffect(() => {
    api.get('/client/auth/public-settings').then(res => {
      if (res.data?.systemName) setSystemName(res.data.systemName)
    }).catch(() => {})
  }, [])

  useEffect(() => {
    if (dark) { document.documentElement.classList.add('dark'); localStorage.setItem('supplysense-theme', 'dark') }
    else { document.documentElement.classList.remove('dark'); localStorage.setItem('supplysense-theme', 'light') }
  }, [dark])

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (supportRef.current && !supportRef.current.contains(e.target as Node)) setSupportOpen(false)
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  const scrollToTop = () => { setMobileOpen(false); setSupportOpen(false); navigate('/'); window.scrollTo({ top: 0, behavior: 'smooth' }) }

  const scrollTo = (id: string) => {
    setMobileOpen(false); setSupportOpen(false)
    if (location.pathname !== '/') { navigate('/'); setTimeout(() => { const el = document.getElementById(id); if (el) el.scrollIntoView({ behavior: 'smooth' }) }, 100) }
    else { const el = document.getElementById(id); if (el) el.scrollIntoView({ behavior: 'smooth' }) }
  }

  const goTo = (path: string) => { setMobileOpen(false); setSupportOpen(false); navigate(path); window.scrollTo({ top: 0, behavior: 'smooth' }) }
  const handlePricing = () => { if (location.pathname === '/') scrollTo('pricing'); else goTo('/pricing') }

  return (
    <nav className="sticky top-0 z-50 bg-white dark:bg-gray-900 border-b border-gray-200 dark:border-gray-800">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center h-16">
          <button onClick={scrollToTop} className="flex items-center gap-2 text-xl font-bold text-primary-600">
            <span className="text-2xl">📊</span>
            {systemName}
          </button>

          <div className="hidden md:flex items-center gap-6">
            <button onClick={() => scrollTo('features')} className="text-sm text-gray-600 dark:text-gray-300 hover:text-primary-600 transition-colors">Features</button>
            <button onClick={() => scrollTo('about')} className="text-sm text-gray-600 dark:text-gray-300 hover:text-primary-600 transition-colors">About</button>
            <button onClick={handlePricing} className="text-sm text-gray-600 dark:text-gray-300 hover:text-primary-600 transition-colors">Pricing</button>
            <div className="relative" ref={supportRef} onMouseEnter={() => setSupportOpen(true)} onMouseLeave={() => setSupportOpen(false)}>
              <button className="flex items-center gap-1 text-sm text-gray-600 dark:text-gray-300 hover:text-primary-600 transition-colors">Support <ChevronDown size={14} /></button>
              {supportOpen && (
                <div className="absolute top-full mt-1 w-44 bg-white dark:bg-gray-800 rounded-md shadow-lg border border-gray-200 dark:border-gray-700 py-1 z-50">
                  <button onClick={() => scrollTo('support')} className="block w-full text-left px-4 py-2 text-sm text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700">Contact</button>
                  <button onClick={() => goTo('/faq')} className="block w-full text-left px-4 py-2 text-sm text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700">FAQs</button>
                  <button onClick={() => goTo('/help')} className="block w-full text-left px-4 py-2 text-sm text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700">Help Center</button>
                </div>
              )}
            </div>
            <button onClick={() => setDark(!dark)} className="p-2 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-800 text-gray-500 transition-colors">
              {dark ? <Sun size={18} /> : <Moon size={18} />}
            </button>
            {token ? (
              <Link to="/dashboard"><Button size="sm">🚀 Launch App</Button></Link>
            ) : (
              <>
                <Link to="/login"><Button variant="secondary" size="sm">Login</Button></Link>
                <Link to="/pricing"><Button size="sm">Get Started</Button></Link>
              </>
            )}
          </div>

          <button className="md:hidden p-2 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-800" onClick={() => setMobileOpen(!mobileOpen)}>
            {mobileOpen ? <X size={24} /> : <Menu size={24} />}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <div className="md:hidden px-4 pb-4 space-y-2 bg-white dark:bg-gray-900 border-t border-gray-200 dark:border-gray-800">
          <button onClick={() => scrollTo('features')} className="block w-full text-left py-2 text-sm text-gray-600 dark:text-gray-300">Features</button>
          <button onClick={() => scrollTo('about')} className="block w-full text-left py-2 text-sm text-gray-600 dark:text-gray-300">About</button>
          <button onClick={handlePricing} className="block w-full text-left py-2 text-sm text-primary-600 font-medium">Pricing</button>
          <hr className="border-gray-200 dark:border-gray-700" />
          <button onClick={() => scrollTo('support')} className="block w-full text-left py-2 text-sm text-gray-600 dark:text-gray-300">Contact</button>
          <button onClick={() => goTo('/faq')} className="block w-full text-left py-2 text-sm text-gray-600 dark:text-gray-300">FAQs</button>
          <button onClick={() => goTo('/help')} className="block w-full text-left py-2 text-sm text-gray-600 dark:text-gray-300">Help Center</button>
          <div className="pt-2 space-y-2">
            {token ? (
              <Link to="/dashboard" className="block w-full"><Button className="w-full">🚀 Launch App</Button></Link>
            ) : (
              <>
                <Link to="/login" className="block w-full"><Button variant="secondary" className="w-full">Login</Button></Link>
                <Link to="/pricing" className="block w-full"><Button className="w-full">Get Started</Button></Link>
              </>
            )}
          </div>
        </div>
      )}
    </nav>
  )
}
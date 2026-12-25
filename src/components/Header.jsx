import React from 'react'
import { CURRENCIES, getInitials } from '../utils/helpers'
import { useAppContext } from '../store/AppContext'

export default function Header({ onOpenMenu, title = 'Dashboard', subtitle = '', onLogout }) {
  const { user, currency, setCurrency } = useAppContext()
  const displayName = user?.displayName || user?.email?.split('@')[0] || 'User'
  const initials = getInitials(user?.displayName || user?.email || 'U')

  return (
    <header className="h-16 bg-white/90 backdrop-blur-md border-b border-gray-200/80 px-4 sm:px-6 flex items-center justify-between sticky top-0 z-30">
      <div className="flex items-center gap-3 min-w-0">
        {/* Mobile Hamburger Button */}
        <button
          type="button"
          onClick={onOpenMenu}
          aria-label="Open navigation menu"
          className="md:hidden p-2 rounded-lg text-gray-500 hover:text-gray-800 hover:bg-gray-100 transition"
        >
          <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
          </svg>
        </button>

        <div className="min-w-0">
          <h1 className="text-lg sm:text-xl font-bold text-gray-900 leading-tight truncate">
            {title}
          </h1>
          {subtitle && (
            <p className="hidden sm:block text-[11px] text-gray-500 leading-tight truncate">
              {subtitle}
            </p>
          )}
        </div>
      </div>

      <div className="flex items-center gap-2 sm:gap-3 shrink-0">
        {/* Currency selector */}
        <select
          aria-label="Select currency"
          value={currency}
          onChange={(e) => setCurrency(e.target.value)}
          className="text-xs font-semibold text-gray-700 bg-gray-50 hover:bg-gray-100 border border-gray-200 rounded-lg px-2 py-1.5 focus:outline-none focus:border-blue-500 transition cursor-pointer"
        >
          {Object.values(CURRENCIES).map((c) => (
            <option key={c.code} value={c.code}>
              {c.label}
            </option>
          ))}
        </select>

        {/* User badge on desktop */}
        <div className="hidden sm:flex items-center gap-2 pl-2 border-l border-gray-200">
          <div className="w-8 h-8 rounded-full bg-blue-600 text-white font-bold text-xs flex items-center justify-center">
            {initials}
          </div>
          <span className="text-xs font-semibold text-gray-700 max-w-[110px] truncate">
            {displayName}
          </span>
        </div>

        <button
          type="button"
          onClick={onLogout}
          className="text-xs font-semibold text-red-600 bg-red-50 hover:bg-red-100 border border-red-200 px-3 py-1.5 rounded-lg transition"
        >
          Logout
        </button>
      </div>
    </header>
  )
}

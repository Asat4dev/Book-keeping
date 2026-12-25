import React from 'react'
import { getInitials } from '../utils/helpers'

const MENU_ITEMS = [
  { id: 'dashboard',    label: 'Dashboard',    icon: '📊' },
  { id: 'transactions', label: 'Transactions', icon: '💳' },
  { id: 'invoices',     label: 'Invoices',     icon: '📄' },
  { id: 'clients',      label: 'Clients',      icon: '👥' },
  { id: 'receipts',     label: 'Receipts',     icon: '🧾' },
  { id: 'catalog',      label: 'Catalog',      icon: '📦' },
]

export default function Sidebar({ isOpen, onClose, activeTab, onSelectTab, onLogout, user }) {
  const displayName = user?.displayName || user?.email?.split('@')[0] || 'User'
  const initials = getInitials(user?.displayName || user?.email || 'U')

  return (
    <>
      {/* Mobile backdrop — clicking it closes the sidebar */}
      {isOpen && (
        <div
          onClick={onClose}
          className="fixed inset-0 bg-slate-900/50 backdrop-blur-[2px] z-40 md:hidden animate-fade-in"
          aria-hidden="true"
        />
      )}

      {/* Sidebar panel */}
      <aside
        className={`
          fixed top-0 bottom-0 left-0 z-50 w-64
          bg-white border-r border-gray-200/80
          flex flex-col justify-between
          transition-transform duration-200 ease-out
          md:static md:translate-x-0
          ${isOpen ? 'translate-x-0 shadow-xl' : '-translate-x-full'}
        `}
      >
        {/* Top: logo + nav links */}
        <div>
          {/* Logo row */}
          <div className="h-16 flex items-center justify-between px-5 border-b border-gray-100">
            <button
              type="button"
              onClick={() => {
                onSelectTab('dashboard')
                onClose()
              }}
              className="flex items-center gap-2.5 text-left"
            >
              <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-blue-600 to-indigo-600 flex items-center justify-center text-white font-bold text-sm shadow-sm shadow-blue-500/20">
                ZB
              </div>
              <span className="font-extrabold text-lg tracking-tight text-gray-900">
                Zayvoo<span className="text-blue-600">Books</span>
              </span>
            </button>

            {/* Close button (mobile only) */}
            <button
              type="button"
              onClick={onClose}
              aria-label="Close navigation menu"
              className="md:hidden text-gray-400 hover:text-gray-800 hover:bg-gray-100 p-1.5 rounded-lg text-sm transition"
            >
              ✕
            </button>
          </div>

          {/* Nav links */}
          <div className="p-4">
            <p className="px-3 mb-2 text-[10px] font-semibold uppercase tracking-widest text-gray-400">
              Workspace
            </p>
            <nav className="space-y-1">
              {MENU_ITEMS.map((item) => {
                const isActive = activeTab === item.id
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      onSelectTab(item.id)
                      onClose()
                    }}
                    className={`
                      w-full flex items-center gap-3
                      px-3 py-2.5 rounded-xl text-sm text-left transition-all duration-150
                      ${isActive
                        ? 'bg-blue-600 text-white font-semibold shadow-sm shadow-blue-600/25'
                        : 'text-gray-600 hover:text-gray-900 hover:bg-gray-100/80 font-medium'}
                    `}
                  >
                    <span className="text-base leading-none">{item.icon}</span>
                    <span>{item.label}</span>
                  </button>
                )
              })}
            </nav>
          </div>
        </div>

        {/* Bottom: user info + logout */}
        <div className="p-4 border-t border-gray-100 bg-gray-50/60">
          <div className="flex items-center gap-3 mb-3 min-w-0">
            <div className="w-9 h-9 rounded-full bg-blue-100 text-blue-700 font-bold text-xs flex items-center justify-center shrink-0 border border-blue-200">
              {initials}
            </div>
            <div className="min-w-0 flex-1">
              <p className="font-semibold text-gray-900 text-xs truncate">{displayName}</p>
              <p className="text-gray-500 text-[11px] truncate">{user?.email || ''}</p>
            </div>
          </div>

          <button
            type="button"
            onClick={onLogout}
            className="w-full text-xs bg-white text-red-600 hover:bg-red-50 border border-red-200 px-3 py-2 rounded-lg transition font-semibold"
          >
            Sign Out
          </button>
        </div>
      </aside>
    </>
  )
}

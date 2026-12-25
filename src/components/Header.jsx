import React, { useState, useRef, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { CURRENCIES } from '../utils/helpers'
import { useAppContext } from '../store/AppContext'
import { IconHelp, IconSearch, IconBell } from './Icons'

const QUICK_LINKS = [
  { label: 'Dashboard', path: '/dashboard', desc: 'Overview & 6-month chart' },
  { label: 'Sell — Orders', path: '/sell', desc: 'Manage customer orders & payment setup' },
  { label: 'Invoices', path: '/invoices', desc: 'Create & print client bills' },
  { label: 'Receipts', path: '/receipts', desc: 'Log expense proofs' },
  { label: 'Transactions', path: '/transactions', desc: 'Income & expense ledger' },
  { label: 'Clients', path: '/clients', desc: 'Customer directory' },
  { label: 'Catalog', path: '/catalog', desc: 'Products & service rates' },
  { label: 'Finance', path: '/finance', desc: 'Profit & loss report' },
  { label: 'Settings', path: '/settings', desc: 'Business logo, profile & defaults' },
]

export default function Header({ onOpenMenu, title = 'Dashboard' }) {
  const navigate = useNavigate()
  const { business, alerts, currency, setCurrency, isStoreConfigured } = useAppContext()

  const [helpOpen, setHelpOpen] = useState(false)
  const [bellOpen, setBellOpen] = useState(false)
  const [searchOpen, setSearchOpen] = useState(false)
  const [searchQuery, setSearchQuery] = useState('')
  const searchInputRef = useRef(null)

  const totalNotifications =
    alerts.pendingInvoices + alerts.awaitingOrders + (!isStoreConfigured ? 1 : 0)

  useEffect(() => {
    if (searchOpen && searchInputRef.current) {
      searchInputRef.current.focus()
    }
  }, [searchOpen])

  useEffect(() => {
    const onKeyDown = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        setSearchOpen((prev) => !prev)
      } else if (e.key === 'Escape') {
        setSearchOpen(false)
        setHelpOpen(false)
        setBellOpen(false)
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [])

  const matches = QUICK_LINKS.filter((item) => {
    const q = searchQuery.trim().toLowerCase()
    if (!q) return true
    return item.label.toLowerCase().includes(q) || item.desc.toLowerCase().includes(q)
  })

  return (
    <>
      <header className="h-16 bg-white/95 backdrop-blur-md border-b border-slate-200/80 px-4 sm:px-6 flex items-center justify-between sticky top-0 z-30">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={onOpenMenu}
            aria-label="Open navigation menu"
            className="md:hidden p-2 rounded-lg text-slate-500 hover:text-slate-800 hover:bg-slate-100 transition"
          >
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
            </svg>
          </button>

          <div className="min-w-0">
            <h1 className="text-base sm:text-lg font-extrabold text-slate-900 leading-tight truncate">
              {title}
            </h1>
            <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-400 leading-tight truncate">
              {business?.businessName || 'ZAYVOO'}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0 relative">
          {/* Help Button */}
          <div className="relative">
            <button
              type="button"
              onClick={() => {
                setHelpOpen((prev) => !prev)
                setBellOpen(false)
              }}
              title="Help & tips"
              aria-label="Help"
              className="w-9 h-9 rounded-xl border border-slate-200 text-slate-500 hover:text-slate-900 hover:bg-slate-50 flex items-center justify-center transition"
            >
              <IconHelp className="w-4 h-4" />
            </button>

            {helpOpen && (
              <div className="absolute right-0 mt-2 w-64 bg-white border border-slate-200 rounded-2xl shadow-xl p-4 z-40 animate-fade-in">
                <p className="text-xs font-bold text-slate-900 mb-2">Quick Tips</p>
                <ul className="space-y-2 text-xs text-slate-600">
                  <li>• Press <kbd className="px-1.5 py-0.5 bg-slate-100 rounded text-[10px] font-mono">Ctrl+K</kbd> to jump anywhere.</li>
                  <li>• Go to <strong>Sell → Storefront</strong> to set up customer ordering.</li>
                  <li>• Click any invoice status pill to toggle Paid/Pending.</li>
                  <li>• Click the gear beside your name to update logo & profile.</li>
                </ul>
              </div>
            )}
          </div>

          {/* Search Button */}
          <button
            type="button"
            onClick={() => {
              setSearchOpen(true)
              setHelpOpen(false)
              setBellOpen(false)
            }}
            title="Quick jump (Ctrl+K)"
            aria-label="Quick search"
            className="w-9 h-9 rounded-xl border border-slate-200 text-slate-500 hover:text-slate-900 hover:bg-slate-50 flex items-center justify-center transition"
          >
            <IconSearch className="w-4 h-4" />
          </button>

          {/* Currency Selector */}
          <select
            aria-label="Select currency"
            value={currency}
            onChange={(e) => setCurrency(e.target.value)}
            className="h-9 text-xs font-bold text-slate-700 bg-white hover:bg-slate-50 border border-slate-200 rounded-xl px-2.5 focus:outline-none focus:border-indigo-500 transition cursor-pointer"
          >
            {Object.values(CURRENCIES).map((c) => (
              <option key={c.code} value={c.code}>
                {c.code}
              </option>
            ))}
          </select>

          {/* Notifications Bell */}
          <div className="relative">
            <button
              type="button"
              onClick={() => {
                setBellOpen((prev) => !prev)
                setHelpOpen(false)
              }}
              title="Notifications"
              aria-label="Notifications"
              className="relative w-9 h-9 rounded-xl border border-slate-200 text-slate-500 hover:text-slate-900 hover:bg-slate-50 flex items-center justify-center transition"
            >
              <IconBell className="w-4 h-4" />
              {totalNotifications > 0 && (
                <span className="absolute -top-1 -right-1 min-w-[17px] h-[17px] px-1 rounded-full bg-indigo-600 text-white text-[10px] font-bold flex items-center justify-center">
                  {totalNotifications}
                </span>
              )}
            </button>

            {bellOpen && (
              <div className="absolute right-0 mt-2 w-72 bg-white border border-slate-200 rounded-2xl shadow-xl p-4 z-40 animate-fade-in">
                <p className="text-xs font-bold text-slate-900 mb-3">Notifications</p>
                {totalNotifications === 0 ? (
                  <p className="text-xs text-slate-400 py-2">You're all caught up!</p>
                ) : (
                  <div className="space-y-2">
                    {!isStoreConfigured && (
                      <button
                        type="button"
                        onClick={() => {
                          navigate('/sell')
                          setBellOpen(false)
                        }}
                        className="w-full text-left p-2.5 rounded-xl bg-amber-50 hover:bg-amber-100 border border-amber-200 transition"
                      >
                        <p className="text-xs font-bold text-amber-800">Set up ordering</p>
                        <p className="text-[11px] text-amber-700 mt-0.5">
                          Add bank transfer details so customers can pay you.
                        </p>
                      </button>
                    )}
                    {alerts.awaitingOrders > 0 && (
                      <button
                        type="button"
                        onClick={() => {
                          navigate('/sell')
                          setBellOpen(false)
                        }}
                        className="w-full text-left p-2.5 rounded-xl bg-indigo-50 hover:bg-indigo-100 border border-indigo-200 transition"
                      >
                        <p className="text-xs font-bold text-indigo-800">
                          {alerts.awaitingOrders} {alerts.awaitingOrders === 1 ? 'order' : 'orders'} awaiting payment
                        </p>
                        <p className="text-[11px] text-indigo-700 mt-0.5">Review & match payments in Sell.</p>
                      </button>
                    )}
                    {alerts.pendingInvoices > 0 && (
                      <button
                        type="button"
                        onClick={() => {
                          navigate('/invoices')
                          setBellOpen(false)
                        }}
                        className="w-full text-left p-2.5 rounded-xl bg-slate-50 hover:bg-slate-100 border border-slate-200 transition"
                      >
                        <p className="text-xs font-bold text-slate-800">
                          {alerts.pendingInvoices} pending {alerts.pendingInvoices === 1 ? 'invoice' : 'invoices'}
                        </p>
                        <p className="text-[11px] text-slate-600 mt-0.5">Follow up with clients in Invoices.</p>
                      </button>
                    )}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </header>

      {/* Quick Jump Search Modal */}
      {searchOpen && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-[2px] flex items-start justify-center pt-20 p-4"
          onClick={() => setSearchOpen(false)}
        >
          <div
            className="bg-white w-full max-w-md rounded-2xl shadow-2xl border border-slate-200 overflow-hidden animate-fade-up"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center gap-2.5 px-4 py-3 border-b border-slate-100">
              <IconSearch className="w-4 h-4 text-slate-400" />
              <input
                ref={searchInputRef}
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Jump to a page..."
                className="flex-1 text-sm text-slate-900 placeholder-slate-400 focus:outline-none"
              />
              <button
                type="button"
                onClick={() => setSearchOpen(false)}
                className="text-[11px] font-semibold text-slate-400 hover:text-slate-700 bg-slate-100 px-2 py-0.5 rounded"
              >
                ESC
              </button>
            </div>
            <div className="max-h-72 overflow-y-auto p-2">
              {matches.length === 0 ? (
                <p className="text-xs text-slate-400 text-center py-6">No matching pages.</p>
              ) : (
                matches.map((item) => (
                  <button
                    key={item.path}
                    type="button"
                    onClick={() => {
                      navigate(item.path)
                      setSearchOpen(false)
                      setSearchQuery('')
                    }}
                    className="w-full text-left px-3 py-2.5 rounded-xl hover:bg-indigo-50 transition flex flex-col"
                  >
                    <span className="text-sm font-semibold text-slate-900">{item.label}</span>
                    <span className="text-xs text-slate-500">{item.desc}</span>
                  </button>
                ))
              )}
            </div>
          </div>
        </div>
      )}
    </>
  )
}

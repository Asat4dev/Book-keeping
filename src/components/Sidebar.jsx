import React from 'react'
import { useAppContext } from '../store/AppContext'
import {
  IconDashboard,
  IconInvoice,
  IconReceipt,
  IconTransaction,
  IconClients,
  IconStore,
  IconFinance,
  IconSettings,
  IconLogout,
  IconImage,
} from './Icons'

const MENU_ITEMS = [
  { id: 'dashboard',    label: 'Dashboard',    Icon: IconDashboard },
  { id: 'invoices',     label: 'Invoices',     Icon: IconInvoice },
  { id: 'receipts',     label: 'Receipts',     Icon: IconReceipt },
  { id: 'transactions', label: 'Transactions', Icon: IconTransaction },
  { id: 'clients',      label: 'Clients',      Icon: IconClients },
  { id: 'sell',         label: 'Sell',         Icon: IconStore, showSetupDot: true },
  { id: 'finance',      label: 'Finance',      Icon: IconFinance },
]

export default function Sidebar({ isOpen, onClose, activeTab, onSelectTab, onLogout, user }) {
  const { business, isStoreConfigured, alerts } = useAppContext()

  const displayName = user?.displayName || user?.email?.split('@')[0] || 'User'
  const businessName = business?.businessName || 'ZAYVOO'
  const brandLetter = businessName.trim().charAt(0).toUpperCase() || 'Z'
  const userLetter = displayName.trim().charAt(0).toLowerCase() || 'u'

  return (
    <>
      {/* Mobile backdrop */}
      {isOpen && (
        <div
          onClick={onClose}
          className="fixed inset-0 bg-slate-900/40 backdrop-blur-[2px] z-40 md:hidden animate-fade-in"
          aria-hidden="true"
        />
      )}

      {/* Sidebar panel */}
      <aside
        className={`
          fixed top-0 bottom-0 left-0 z-50 w-60
          bg-white border-r border-slate-200/80
          flex flex-col justify-between
          transition-transform duration-200 ease-out
          md:static md:translate-x-0
          ${isOpen ? 'translate-x-0 shadow-xl' : '-translate-x-full'}
        `}
      >
        {/* Top: business logo + nav links */}
        <div>
          <div className="px-4 py-4 flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => {
                onSelectTab('settings')
                onClose()
              }}
              className="flex items-center gap-3 text-left min-w-0 flex-1 group"
            >
              {business?.logoUrl ? (
                <img
                  src={business.logoUrl}
                  alt={businessName}
                  className="w-10 h-10 rounded-xl object-cover border border-slate-200 shrink-0"
                />
              ) : (
                <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-indigo-500 to-violet-600 flex items-center justify-center text-white font-bold text-base shadow-sm shadow-indigo-500/25 shrink-0">
                  {brandLetter}
                </div>
              )}
              <div className="min-w-0">
                <p className="font-extrabold text-sm tracking-tight text-slate-900 truncate">
                  {businessName}
                </p>
                <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-indigo-600 group-hover:text-indigo-700">
                  <IconImage className="w-3 h-3" />
                  <span>{business?.logoUrl ? 'Edit logo' : 'Add your logo'}</span>
                </span>
              </div>
            </button>

            <button
              type="button"
              onClick={onClose}
              aria-label="Close navigation menu"
              className="md:hidden text-slate-400 hover:text-slate-700 p-1.5 rounded-lg text-sm"
            >
              ✕
            </button>
          </div>

          <nav className="px-3 pt-2 space-y-1">
            {MENU_ITEMS.map(({ id, label, Icon, showSetupDot }) => {
              const isActive = activeTab === id || (id === 'sell' && activeTab === 'catalog')
              const showDot = showSetupDot && (!isStoreConfigured || alerts.awaitingOrders > 0)

              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => {
                    onSelectTab(id)
                    onClose()
                  }}
                  className={`
                    w-full flex items-center justify-between
                    px-3 py-2.5 rounded-xl text-sm text-left transition-all duration-150
                    ${isActive
                      ? 'bg-indigo-50 text-indigo-700 font-semibold'
                      : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50 font-medium'}
                  `}
                >
                  <span className="flex items-center gap-3 min-w-0">
                    <Icon
                      className={`w-[17px] h-[17px] shrink-0 ${
                        isActive ? 'text-indigo-600' : 'text-slate-400'
                      }`}
                    />
                    <span className="truncate">{label}</span>
                  </span>
                  {showDot && (
                    <span
                      title={!isStoreConfigured ? 'Complete store setup' : `${alerts.awaitingOrders} orders awaiting payment`}
                      className="w-2 h-2 rounded-full bg-amber-400 shrink-0"
                    />
                  )}
                </button>
              )
            })}
          </nav>
        </div>

        {/* Bottom: user avatar + name + settings icon + logout icon */}
        <div className="p-3.5 border-t border-slate-100 flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => {
              onSelectTab('settings')
              onClose()
            }}
            className="flex items-center gap-2.5 min-w-0 flex-1 text-left group"
          >
            <div className="w-9 h-9 rounded-xl bg-slate-900 text-white font-bold text-sm flex items-center justify-center shrink-0">
              {userLetter}
            </div>
            <div className="min-w-0 flex-1">
              <p className="font-bold text-slate-900 text-xs truncate group-hover:text-indigo-600 transition">
                {displayName}
              </p>
              {user?.email && (
                <p className="text-slate-400 text-[11px] truncate">
                  {user.email}
                </p>
              )}
            </div>
          </button>

          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              onClick={() => {
                onSelectTab('settings')
                onClose()
              }}
              title="Settings"
              aria-label="Open Settings"
              className={`p-2 rounded-lg transition ${
                activeTab === 'settings'
                  ? 'bg-indigo-50 text-indigo-600'
                  : 'text-slate-400 hover:text-slate-800 hover:bg-slate-100'
              }`}
            >
              <IconSettings className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={onLogout}
              title="Sign out"
              aria-label="Sign out"
              className="p-2 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition"
            >
              <IconLogout className="w-4 h-4" />
            </button>
          </div>
        </div>
      </aside>
    </>
  )
}

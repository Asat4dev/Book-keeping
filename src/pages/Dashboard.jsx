import React, { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { collection, onSnapshot, orderBy, query } from 'firebase/firestore'
import { db } from '../../firebase'
import StatCard from '../components/StatCard'
import Chart from '../components/Chart'
import { useAppContext } from '../store/AppContext'
import { formatDate } from '../utils/helpers'

export default function Dashboard() {
  const { user, formatMoney } = useAppContext()
  const userName = user?.displayName || user?.email?.split('@')[0] || 'User'

  const [transactions, setTransactions] = useState([])
  const [invoices, setInvoices] = useState([])
  const [clients, setClients] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    if (!user) return

    let loadedCount = 0
    const markLoaded = () => {
      loadedCount += 1
      if (loadedCount >= 3) setLoading(false)
    }

    const onLoadError = (err) => {
      console.error('Dashboard load error:', err)
      setError('Could not load some dashboard data. Please refresh.')
      markLoaded()
    }

    const unsubTx = onSnapshot(
      query(collection(db, 'users', user.uid, 'transactions'), orderBy('createdAt', 'desc')),
      (snap) => {
        setTransactions(snap.docs.map((d) => ({ id: d.id, ...d.data() })))
        markLoaded()
      },
      onLoadError
    )

    const unsubInv = onSnapshot(
      query(collection(db, 'users', user.uid, 'invoices'), orderBy('createdAt', 'desc')),
      (snap) => {
        setInvoices(snap.docs.map((d) => ({ id: d.id, ...d.data() })))
        markLoaded()
      },
      onLoadError
    )

    const unsubClients = onSnapshot(
      query(collection(db, 'users', user.uid, 'clients'), orderBy('createdAt', 'desc')),
      (snap) => {
        setClients(snap.docs.map((d) => ({ id: d.id, ...d.data() })))
        markLoaded()
      },
      onLoadError
    )

    return () => {
      unsubTx()
      unsubInv()
      unsubClients()
    }
  }, [user])

  const metrics = useMemo(() => {
    const incomeTxs = transactions.filter((t) => t.type === 'Income')
    const expenseTxs = transactions.filter((t) => t.type === 'Expense')
    const revenue = incomeTxs.reduce((sum, t) => sum + Number(t.amount || 0), 0)
    const expenses = expenseTxs.reduce((sum, t) => sum + Number(t.amount || 0), 0)
    const netProfit = revenue - expenses
    const margin = revenue > 0 ? Math.round((netProfit / revenue) * 100) : 0
    const pendingInvoices = invoices.filter((inv) => inv.status === 'Pending')
    const pendingAmount = pendingInvoices.reduce((sum, inv) => sum + Number(inv.amount || 0), 0)

    return {
      revenue,
      incomeCount: incomeTxs.length,
      expenses,
      expenseCount: expenseTxs.length,
      netProfit,
      margin,
      pendingCount: pendingInvoices.length,
      pendingAmount,
    }
  }, [transactions, invoices])

  const recentTransactions = transactions.slice(0, 5)

  const quickLinks = [
    {
      title: 'Transactions',
      path: '/transactions',
      icon: '💳',
      desc: 'Record income & expenses',
      count: transactions.length,
    },
    {
      title: 'Invoices',
      path: '/invoices',
      icon: '📄',
      desc: 'Create and print bills',
      count: invoices.length,
    },
    {
      title: 'Clients',
      path: '/clients',
      icon: '👥',
      desc: 'Manage your client list',
      count: clients.length,
    },
    {
      title: 'Receipts',
      path: '/receipts',
      icon: '🧾',
      desc: 'Track expense proof',
    },
    {
      title: 'Catalog',
      path: '/catalog',
      icon: '📦',
      desc: 'Products & service fees',
    },
  ]

  if (loading) {
    return (
      <div className="flex items-center justify-center py-24">
        <div className="flex flex-col items-center gap-3">
          <div className="w-8 h-8 border-4 border-blue-600 border-t-transparent rounded-full animate-spin" />
          <p className="text-sm text-gray-500 font-medium">Loading your dashboard...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-6 animate-fade-up">
      {/* Welcome Banner */}
      <div className="relative overflow-hidden bg-gradient-to-r from-blue-600 via-indigo-600 to-blue-700 rounded-2xl p-6 sm:p-8 text-white shadow-md shadow-blue-600/15 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="absolute -top-12 -right-12 w-48 h-48 bg-white/10 rounded-full blur-2xl pointer-events-none" />
        <div className="relative z-10">
          <p className="text-xs font-semibold uppercase tracking-wider text-blue-100/90 mb-1">
            Overview
          </p>
          <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
            Welcome back, {userName} 👋
          </h2>
          <p className="text-blue-100 text-sm mt-1">
            {transactions.length === 0
              ? 'Your bookkeeping workspace is ready. Add your first transaction or invoice to see live stats.'
              : `Tracking ${transactions.length} transactions, ${invoices.length} invoices, and ${clients.length} clients.`}
          </p>
        </div>
        <div className="relative z-10 flex items-center gap-2.5 self-start sm:self-auto">
          <Link
            to="/invoices"
            className="inline-flex items-center justify-center bg-white/15 hover:bg-white/25 border border-white/25 text-white font-semibold px-4 py-2.5 rounded-xl transition text-sm"
          >
            + Invoice
          </Link>
          <Link
            to="/transactions"
            className="inline-flex items-center justify-center bg-white text-blue-700 font-bold px-4 py-2.5 rounded-xl hover:bg-blue-50 transition text-sm shadow-sm"
          >
            + New Entry
          </Link>
        </div>
      </div>

      {error && (
        <p role="alert" className="text-xs text-red-700 bg-red-50 border border-red-200 rounded-xl px-4 py-2.5">
          {error}
        </p>
      )}

      {/* 4 Live Stat Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          title="Total Revenue"
          value={formatMoney(metrics.revenue)}
          subtitle={
            metrics.incomeCount === 0
              ? 'No income recorded yet'
              : `${metrics.incomeCount} income ${metrics.incomeCount === 1 ? 'record' : 'records'}`
          }
          color="text-emerald-600"
          icon="📈"
        />
        <StatCard
          title="Total Expenses"
          value={formatMoney(metrics.expenses)}
          subtitle={
            metrics.expenseCount === 0
              ? '0 expense records'
              : `${metrics.expenseCount} expense ${metrics.expenseCount === 1 ? 'record' : 'records'}`
          }
          color="text-rose-600"
          icon="💸"
        />
        <StatCard
          title="Net Profit"
          value={formatMoney(metrics.netProfit)}
          subtitle={metrics.revenue > 0 ? `${metrics.margin}% profit margin` : 'Income minus expenses'}
          color={metrics.netProfit >= 0 ? 'text-blue-600' : 'text-rose-600'}
          icon="💰"
        />
        <StatCard
          title="Pending Invoices"
          value={String(metrics.pendingCount)}
          subtitle={
            metrics.pendingCount === 0
              ? 'All caught up'
              : `${formatMoney(metrics.pendingAmount)} awaiting payment`
          }
          color="text-amber-600"
          icon="⏳"
        />
      </div>

      {/* Live 6-Month Chart */}
      <Chart title="Monthly Revenue vs Expenses" transactions={transactions} />

      {/* Quick Navigation Cards */}
      <div>
        <h3 className="text-base font-bold text-gray-900 mb-3">Quick Navigation</h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          {quickLinks.map((link) => (
            <Link
              key={link.path}
              to={link.path}
              className="bg-white border border-gray-200/90 hover:border-blue-500 hover:shadow-md p-4 rounded-2xl transition-all duration-200 flex flex-col justify-between group"
            >
              <div>
                <div className="flex items-center justify-between">
                  <span className="text-2xl">{link.icon}</span>
                  {typeof link.count === 'number' && (
                    <span className="text-[11px] font-bold text-gray-500 bg-gray-100 group-hover:bg-blue-50 group-hover:text-blue-600 px-2 py-0.5 rounded-full transition">
                      {link.count}
                    </span>
                  )}
                </div>
                <h4 className="font-bold text-gray-900 text-sm mt-2.5 group-hover:text-blue-600 transition">
                  {link.title}
                </h4>
                <p className="text-xs text-gray-500 mt-0.5">{link.desc}</p>
              </div>
              <span className="text-xs text-blue-600 font-semibold mt-3 inline-block group-hover:translate-x-1 transition-transform">
                Open →
              </span>
            </Link>
          ))}
        </div>
      </div>

      {/* Recent Activity Section */}
      <div className="bg-white border border-gray-200/90 rounded-2xl p-5 sm:p-6 shadow-xs">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-base font-bold text-gray-900">Recent Activity</h3>
          <Link to="/transactions" className="text-xs font-semibold text-blue-600 hover:underline">
            View All →
          </Link>
        </div>

        {recentTransactions.length === 0 ? (
          <div className="py-10 text-center">
            <div className="text-3xl mb-2">📊</div>
            <p className="text-sm font-semibold text-gray-700">No activity recorded yet</p>
            <p className="text-xs text-gray-400 mt-1 max-w-sm mx-auto">
              Add your transactions, invoices, or clients to populate your dashboard automatically.
            </p>
            <div className="mt-4 flex justify-center gap-3">
              <Link
                to="/transactions"
                className="text-xs bg-blue-600 text-white font-semibold px-4 py-2 rounded-xl hover:bg-blue-700 transition"
              >
                Add Transaction
              </Link>
              <Link
                to="/invoices"
                className="text-xs bg-gray-100 text-gray-700 font-semibold px-4 py-2 rounded-xl hover:bg-gray-200 transition"
              >
                Create Invoice
              </Link>
            </div>
          </div>
        ) : (
          <div className="divide-y divide-gray-100">
            {recentTransactions.map((tx) => (
              <div key={tx.id} className="py-3 flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <div
                    className={`w-9 h-9 rounded-xl flex items-center justify-center text-sm font-bold shrink-0 ${
                      tx.type === 'Income'
                        ? 'bg-emerald-50 text-emerald-600'
                        : 'bg-rose-50 text-rose-600'
                    }`}
                  >
                    {tx.type === 'Income' ? '↓' : '↑'}
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-gray-900 truncate">{tx.description}</p>
                    <p className="text-xs text-gray-400">
                      {formatDate(tx.date)} · {tx.category || tx.type}
                    </p>
                  </div>
                </div>
                <span
                  className={`text-sm font-bold whitespace-nowrap ${
                    tx.type === 'Income' ? 'text-emerald-600' : 'text-rose-600'
                  }`}
                >
                  {tx.type === 'Income' ? '+' : '-'}{formatMoney(tx.amount)}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}

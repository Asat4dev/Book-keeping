import React, { useEffect, useMemo, useState } from 'react'
import { collection, onSnapshot, orderBy, query } from 'firebase/firestore'
import { db } from '../../firebase'
import { useAppContext } from '../store/AppContext'
import StatCard from '../components/StatCard'
import Chart from '../components/Chart'
import { exportToCSV } from '../utils/helpers'

export default function Finance() {
  const { user, formatMoney } = useAppContext()
  const [transactions, setTransactions] = useState([])
  const [orders, setOrders] = useState([])
  const [receipts, setReceipts] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (!user) return
    let loaded = 0
    const mark = () => {
      loaded += 1
      if (loaded >= 3) setLoading(false)
    }
    const unsubs = [
      onSnapshot(
        query(collection(db, 'users', user.uid, 'transactions'), orderBy('createdAt', 'desc')),
        (s) => { setTransactions(s.docs.map((d) => ({ id: d.id, ...d.data() }))); mark() },
        mark
      ),
      onSnapshot(
        query(collection(db, 'users', user.uid, 'orders'), orderBy('createdAt', 'desc')),
        (s) => { setOrders(s.docs.map((d) => ({ id: d.id, ...d.data() }))); mark() },
        mark
      ),
      onSnapshot(
        query(collection(db, 'users', user.uid, 'receipts'), orderBy('createdAt', 'desc')),
        (s) => { setReceipts(s.docs.map((d) => ({ id: d.id, ...d.data() }))); mark() },
        mark
      ),
    ]
    return () => unsubs.forEach((u) => u())
  }, [user])

  const summary = useMemo(() => {
    const income = transactions.filter((t) => t.type === 'Income').reduce((s, t) => s + Number(t.amount || 0), 0)
    const expense = transactions.filter((t) => t.type === 'Expense').reduce((s, t) => s + Number(t.amount || 0), 0)
    const paidOrders = orders
      .filter((o) => o.status === 'Paid' || o.status === 'Fulfilled')
      .reduce((s, o) => s + Number(o.amount || 0), 0)
    const totalReceipts = receipts.reduce((s, r) => s + Number(r.amount || 0), 0)
    const gross = income + paidOrders
    const net = gross - expense
    const margin = gross > 0 ? Math.round((net / gross) * 100) : 0

    // Category breakdown for expenses
    const byCat = {}
    for (const tx of transactions) {
      if (tx.type !== 'Expense') continue
      const cat = tx.category || 'Other'
      byCat[cat] = (byCat[cat] || 0) + Number(tx.amount || 0)
    }
    const expenseCategories = Object.entries(byCat)
      .map(([name, amount]) => ({ name, amount }))
      .sort((a, b) => b.amount - a.amount)

    return { income, expense, paidOrders, totalReceipts, gross, net, margin, expenseCategories }
  }, [transactions, orders, receipts])

  const handleExportReport = () => {
    exportToCSV(
      'zayvoobooks-finance-report.csv',
      ['Metric', 'Amount'],
      [
        ['Recorded Income', summary.income],
        ['Paid Store Orders', summary.paidOrders],
        ['Gross Revenue', summary.gross],
        ['Total Expenses', summary.expense],
        ['Documented Receipts', summary.totalReceipts],
        ['Net Profit', summary.net],
        ['Profit Margin (%)', summary.margin],
      ]
    )
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center py-24">
        <div className="flex flex-col items-center gap-3">
          <div className="w-8 h-8 border-4 border-indigo-600 border-t-transparent rounded-full animate-spin" />
          <p className="text-sm text-slate-500 font-medium">Calculating financial report...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-6 animate-fade-up">
      <div className="flex flex-wrap items-center justify-between gap-3 no-print">
        <div>
          <h2 className="text-2xl font-extrabold text-slate-900">Finance & Profit Report</h2>
          <p className="text-sm text-slate-500">Live profit & loss breakdown across your entire workspace</p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleExportReport}
            className="text-xs font-semibold text-slate-700 bg-white hover:bg-slate-50 border border-slate-200 px-3.5 py-2 rounded-xl transition"
          >
            ↓ Export CSV
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 px-3.5 py-2 rounded-xl transition"
          >
            Print Report
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          title="Gross Revenue"
          value={formatMoney(summary.gross)}
          subtitle={`Income + ${formatMoney(summary.paidOrders)} orders`}
          color="text-emerald-600"
        />
        <StatCard
          title="Total Expenses"
          value={formatMoney(summary.expense)}
          subtitle={`${formatMoney(summary.totalReceipts)} in receipts`}
          color="text-rose-600"
        />
        <StatCard
          title="Net Profit"
          value={formatMoney(summary.net)}
          subtitle="After expenses"
          color={summary.net >= 0 ? 'text-indigo-600' : 'text-rose-600'}
        />
        <StatCard
          title="Profit Margin"
          value={`${summary.margin}%`}
          subtitle={summary.gross > 0 ? 'Net / Gross revenue' : 'Add sales to calculate'}
          color="text-slate-900"
        />
      </div>

      <Chart title="6-Month Cashflow" transactions={transactions} />

      <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-xs">
        <h3 className="text-sm font-bold text-slate-900 mb-4">Expense Breakdown by Category</h3>
        {summary.expenseCategories.length === 0 ? (
          <p className="text-xs text-slate-400 py-4">
            No expenses recorded yet. Expense categories will appear here once you log them.
          </p>
        ) : (
          <div className="space-y-3">
            {summary.expenseCategories.map((cat) => {
              const pct = summary.expense > 0 ? Math.round((cat.amount / summary.expense) * 100) : 0
              return (
                <div key={cat.name}>
                  <div className="flex items-center justify-between text-xs mb-1">
                    <span className="font-semibold text-slate-700">{cat.name}</span>
                    <span className="font-bold text-slate-900">
                      {formatMoney(cat.amount)} <span className="text-slate-400 font-medium">({pct}%)</span>
                    </span>
                  </div>
                  <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-gradient-to-r from-indigo-500 to-rose-400 rounded-full transition-all duration-500"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </div>
    </div>
  )
}

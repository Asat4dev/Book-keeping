import React, { useEffect, useMemo, useState } from 'react'
import { addDoc, collection, deleteDoc, doc, onSnapshot, orderBy, query, serverTimestamp } from 'firebase/firestore'
import { db } from '../../firebase'
import StatCard from '../components/StatCard'
import { useAppContext } from '../store/AppContext'
import { exportToCSV, formatDate, getTodayISO } from '../utils/helpers'

const RECEIPT_CATEGORIES = ['Software', 'Hosting', 'Supplies', 'Travel', 'Utilities', 'Marketing', 'Other']

export default function Receipts() {
  const { user, currencySymbol, formatMoney } = useAppContext()
  const [receipts, setReceipts] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [search, setSearch] = useState('')
  const [filterCat, setFilterCat] = useState('All')
  const [confirmId, setConfirmId] = useState(null)

  const [merchant, setMerchant] = useState('')
  const [category, setCategory] = useState('Software')
  const [amount, setAmount] = useState('')
  const [date, setDate] = useState(getTodayISO())
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    if (!user) return

    const receiptsRef = collection(db, 'users', user.uid, 'receipts')
    return onSnapshot(
      query(receiptsRef, orderBy('createdAt', 'desc')),
      (snapshot) => {
        setReceipts(snapshot.docs.map((receiptDoc) => ({ id: receiptDoc.id, ...receiptDoc.data() })))
        setError('')
        setLoading(false)
      },
      (loadError) => {
        console.error('Failed to load receipts:', loadError)
        setError('Could not load receipts. Please try again.')
        setLoading(false)
      }
    )
  }, [user])

  const handleAddReceipt = async (e) => {
    e.preventDefault()
    const numericAmount = Number(amount)
    if (!merchant.trim() || !numericAmount || numericAmount <= 0) return

    setSubmitting(true)
    try {
      await addDoc(collection(db, 'users', user.uid, 'receipts'), {
        merchant: merchant.trim(),
        category,
        amount: numericAmount,
        date,
        recordId: 'REC-' + Math.floor(1000 + Math.random() * 9000),
        createdAt: serverTimestamp(),
      })
      setMerchant('')
      setAmount('')
      setDate(getTodayISO())
      setError('')
    } catch (saveError) {
      console.error('Failed to save receipt:', saveError)
      setError('Could not save this receipt. Please try again.')
    } finally {
      setSubmitting(false)
    }
  }

  const handleDeleteReceipt = async (id) => {
    try {
      await deleteDoc(doc(db, 'users', user.uid, 'receipts', id))
      setError('')
    } catch (deleteError) {
      console.error('Failed to delete receipt:', deleteError)
      setError('Could not delete this receipt. Please try again.')
    }
  }

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    return receipts.filter((r) => {
      if (filterCat !== 'All' && r.category !== filterCat) return false
      if (!q) return true
      return (
        String(r.merchant || '').toLowerCase().includes(q) ||
        String(r.recordId || '').toLowerCase().includes(q)
      )
    })
  }, [receipts, filterCat, search])

  const totalReceiptsAmount = receipts.reduce((sum, r) => sum + Number(r.amount || 0), 0)

  const handleExport = () => {
    exportToCSV(
      'zayvoobooks-receipts.csv',
      ['ID', 'Date', 'Merchant', 'Category', 'Amount'],
      filtered.map((r) => [r.recordId || r.id, r.date, r.merchant, r.category, r.amount])
    )
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <div className="flex flex-col items-center gap-3">
          <div className="w-8 h-8 border-4 border-blue-600 border-t-transparent rounded-full animate-spin" />
          <p className="text-sm text-gray-500 font-medium">Loading receipts...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-6 animate-fade-up">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-2xl font-extrabold text-gray-900">Receipts</h2>
          <p className="text-sm text-gray-500">Expense proofs and tax-ready vouchers</p>
        </div>
        {filtered.length > 0 && (
          <button
            type="button"
            onClick={handleExport}
            className="text-xs font-semibold text-gray-700 bg-white hover:bg-gray-50 border border-gray-200 px-3.5 py-2 rounded-xl transition shadow-xs"
          >
            ↓ Export CSV
          </button>
        )}
      </div>

      {error && (
        <p role="alert" className="text-xs text-red-700 bg-red-50 border border-red-200 rounded-xl px-4 py-2.5">
          {error}
        </p>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <StatCard
          title="Total Documented"
          value={formatMoney(totalReceiptsAmount)}
          subtitle={`${receipts.length} expense ${receipts.length === 1 ? 'receipt' : 'receipts'}`}
          icon="🧾"
        />
        <StatCard
          title="Record Status"
          value={receipts.length === 0 ? 'No receipts yet' : 'Up to date'}
          subtitle="Saved securely in cloud"
          color={receipts.length === 0 ? 'text-gray-500' : 'text-emerald-600'}
          icon="☁️"
        />
      </div>

      {/* Add Receipt Form */}
      <form onSubmit={handleAddReceipt} className="bg-white border border-gray-200/90 p-5 sm:p-6 rounded-2xl shadow-xs space-y-4">
        <h3 className="text-sm font-bold text-gray-900">Add Expense Receipt</h3>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <div>
            <label className="block text-xs font-semibold text-gray-600 mb-1">Merchant</label>
            <input
              type="text"
              value={merchant}
              onChange={(e) => setMerchant(e.target.value)}
              placeholder="e.g. AWS, Office Depot"
              required
              className="w-full p-2.5 rounded-xl bg-gray-50/60 border border-gray-200 text-gray-900 placeholder-gray-400 focus:bg-white focus:outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/15 text-sm transition"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-gray-600 mb-1">Category</label>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="w-full p-2.5 rounded-xl bg-gray-50/60 border border-gray-200 text-gray-900 focus:bg-white focus:outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/15 text-sm transition"
            >
              {RECEIPT_CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>{cat}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-gray-600 mb-1">
              Amount ({currencySymbol})
            </label>
            <input
              type="number"
              min="0.01"
              step="0.01"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              placeholder="0.00"
              required
              className="w-full p-2.5 rounded-xl bg-gray-50/60 border border-gray-200 text-gray-900 placeholder-gray-400 focus:bg-white focus:outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/15 text-sm transition"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-gray-600 mb-1">Date</label>
            <input
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              required
              className="w-full p-2.5 rounded-xl bg-gray-50/60 border border-gray-200 text-gray-900 focus:bg-white focus:outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/15 text-sm transition"
            />
          </div>
        </div>

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={submitting}
            className="px-6 py-2.5 bg-blue-600 hover:bg-blue-700 disabled:opacity-60 text-white rounded-xl font-semibold text-sm transition shadow-sm shadow-blue-600/20"
          >
            {submitting ? 'Saving...' : '+ Add Receipt'}
          </button>
        </div>
      </form>

      {/* Receipts Table */}
      <div className="bg-white border border-gray-200/90 p-4 sm:p-6 rounded-2xl shadow-xs overflow-x-auto">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
          <h3 className="text-sm font-bold text-gray-900">
            Receipts <span className="text-gray-400 font-medium">({filtered.length})</span>
          </h3>
          <div className="flex items-center gap-2">
            <select
              value={filterCat}
              onChange={(e) => setFilterCat(e.target.value)}
              className="px-3 py-1.5 rounded-xl bg-gray-50 border border-gray-200 text-xs font-semibold text-gray-700 focus:outline-none focus:border-blue-500"
            >
              <option value="All">All Categories</option>
              {RECEIPT_CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>{cat}</option>
              ))}
            </select>
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search merchant..."
              className="sm:w-48 px-3 py-1.5 rounded-xl bg-gray-50 border border-gray-200 text-sm text-gray-900 placeholder-gray-400 focus:bg-white focus:outline-none focus:border-blue-500"
            />
          </div>
        </div>

        {filtered.length === 0 ? (
          <div className="text-center py-8 text-gray-400 text-sm">
            <div className="text-3xl mb-2">🧾</div>
            <p className="font-semibold text-gray-700">No receipts found</p>
            <p className="text-xs text-gray-400 mt-1">Fill out the form above to log your first expense proof.</p>
          </div>
        ) : (
          <table className="w-full text-left text-sm min-w-[520px]">
            <thead>
              <tr className="border-b border-gray-100 text-gray-400 text-[11px] uppercase tracking-wider">
                <th className="pb-3 font-semibold">ID</th>
                <th className="pb-3 font-semibold">Merchant</th>
                <th className="pb-3 font-semibold">Category</th>
                <th className="pb-3 font-semibold hidden sm:table-cell">Date</th>
                <th className="pb-3 font-semibold text-right">Amount</th>
                <th className="pb-3 font-semibold text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {filtered.map((r) => (
                <tr key={r.id} className="hover:bg-gray-50/80 transition">
                  <td className="py-3 text-xs font-mono text-gray-400">{r.recordId || r.id}</td>
                  <td className="py-3 font-semibold text-gray-900">{r.merchant}</td>
                  <td className="py-3">
                    <span className="text-xs px-2 py-0.5 rounded-md bg-gray-100 text-gray-600 font-medium">
                      {r.category}
                    </span>
                  </td>
                  <td className="py-3 text-gray-500 text-xs hidden sm:table-cell">{formatDate(r.date)}</td>
                  <td className="py-3 text-right font-bold text-gray-900">{formatMoney(r.amount)}</td>
                  <td className="py-3 text-right whitespace-nowrap">
                    {confirmId === r.id ? (
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => {
                            handleDeleteReceipt(r.id)
                            setConfirmId(null)
                          }}
                          className="text-[11px] font-semibold bg-red-600 text-white px-2.5 py-1 rounded-lg hover:bg-red-700"
                        >
                          Confirm
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmId(null)}
                          className="text-[11px] text-gray-500 px-1.5 py-1"
                        >
                          Cancel
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmId(r.id)}
                        className="text-xs font-medium text-red-500 hover:text-red-700 hover:bg-red-50 px-2.5 py-1 rounded-lg transition"
                      >
                        Delete
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  )
}

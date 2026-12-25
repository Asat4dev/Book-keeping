import React, { useState } from 'react'
import { useAppContext } from '../store/AppContext'
import { getTodayISO } from '../utils/helpers'

const CATEGORIES = ['Sales', 'Client Payment', 'Consulting', 'Software', 'Supplies', 'Utilities', 'Travel', 'Other']

export default function TransactionForm({ onAddTransaction }) {
  const { currencySymbol } = useAppContext()
  const [description, setDescription] = useState('')
  const [type, setType] = useState('Income')
  const [category, setCategory] = useState('Client Payment')
  const [amount, setAmount] = useState('')
  const [date, setDate] = useState(getTodayISO())
  const [submitting, setSubmitting] = useState(false)

  const handleSubmit = async (e) => {
    e.preventDefault()
    const numericAmount = Number(amount)
    if (!description.trim() || !numericAmount || numericAmount <= 0) return

    setSubmitting(true)
    try {
      await onAddTransaction({
        description: description.trim(),
        type,
        category,
        amount: numericAmount,
        date,
      })
      setDescription('')
      setAmount('')
      setType('Income')
      setCategory('Client Payment')
      setDate(getTodayISO())
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} className="bg-white border border-gray-200/90 p-5 sm:p-6 rounded-2xl shadow-xs space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-bold text-gray-900">Record New Transaction</h3>
        <span className="text-[11px] font-medium text-gray-400">Saved to cloud automatically</span>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
        <div className="lg:col-span-2">
          <label className="block text-xs text-gray-600 mb-1 font-semibold">Description</label>
          <input
            type="text"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="e.g. Website design payment"
            required
            className="w-full p-2.5 rounded-xl bg-gray-50/60 border border-gray-200 text-gray-900 placeholder-gray-400 focus:bg-white focus:outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/15 text-sm transition"
          />
        </div>

        <div>
          <label className="block text-xs text-gray-600 mb-1 font-semibold">Type</label>
          <select
            value={type}
            onChange={(e) => setType(e.target.value)}
            className="w-full p-2.5 rounded-xl bg-gray-50/60 border border-gray-200 text-gray-900 focus:bg-white focus:outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/15 text-sm transition"
          >
            <option value="Income">Income (+)</option>
            <option value="Expense">Expense (-)</option>
          </select>
        </div>

        <div>
          <label className="block text-xs text-gray-600 mb-1 font-semibold">Category</label>
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            className="w-full p-2.5 rounded-xl bg-gray-50/60 border border-gray-200 text-gray-900 focus:bg-white focus:outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/15 text-sm transition"
          >
            {CATEGORIES.map((cat) => (
              <option key={cat} value={cat}>{cat}</option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-xs text-gray-600 mb-1 font-semibold">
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
      </div>

      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div className="sm:w-48">
          <label className="block text-xs text-gray-600 mb-1 font-semibold">Date</label>
          <input
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
            required
            className="w-full p-2.5 rounded-xl bg-gray-50/60 border border-gray-200 text-gray-900 focus:bg-white focus:outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/15 text-sm transition"
          />
        </div>

        <button
          type="submit"
          disabled={submitting}
          className="px-6 py-2.5 bg-blue-600 hover:bg-blue-700 disabled:opacity-60 text-white rounded-xl font-semibold text-sm transition shadow-sm shadow-blue-600/20"
        >
          {submitting ? 'Saving...' : '+ Add Transaction'}
        </button>
      </div>
    </form>
  )
}

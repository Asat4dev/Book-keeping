import React, { useState } from 'react'
import { useAppContext } from '../store/AppContext'
import { getTodayISO } from '../utils/helpers'

export default function InvoiceForm({ onAddInvoice, clients = [], catalog = [] }) {
  const { currencySymbol } = useAppContext()
  const [client, setClient] = useState('')
  const [description, setDescription] = useState('')
  const [amount, setAmount] = useState('')
  const [status, setStatus] = useState('Pending')
  const [date, setDate] = useState(getTodayISO())
  const [submitting, setSubmitting] = useState(false)

  const handleCatalogPick = (e) => {
    const itemId = e.target.value
    if (!itemId) return
    const item = catalog.find((c) => c.id === itemId)
    if (item) {
      setDescription(item.name)
      setAmount(String(item.price))
    }
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    const numericAmount = Number(amount)
    if (!client.trim() || !numericAmount || numericAmount <= 0) return

    setSubmitting(true)
    try {
      await onAddInvoice({
        id: 'INV-' + Math.floor(1000 + Math.random() * 9000),
        client: client.trim(),
        description: description.trim() || 'Services rendered',
        amount: numericAmount,
        status,
        date,
      })
      setClient('')
      setDescription('')
      setAmount('')
      setStatus('Pending')
      setDate(getTodayISO())
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} className="bg-white border border-gray-200/90 p-5 sm:p-6 rounded-2xl shadow-xs space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-sm font-bold text-gray-900">Create New Invoice</h3>
        {catalog.length > 0 && (
          <select
            defaultValue=""
            onChange={handleCatalogPick}
            className="text-xs font-medium text-blue-700 bg-blue-50 border border-blue-200 rounded-lg px-2.5 py-1.5 focus:outline-none cursor-pointer"
          >
            <option value="">Quick-fill from Catalog...</option>
            {catalog.map((item) => (
              <option key={item.id} value={item.id}>
                {item.name} — {currencySymbol}{item.price}
              </option>
            ))}
          </select>
        )}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
        <div>
          <label className="block text-xs text-gray-600 mb-1 font-semibold">Client Name</label>
          <input
            type="text"
            list="invoice-clients-list"
            value={client}
            onChange={(e) => setClient(e.target.value)}
            placeholder="e.g. Acme Corp"
            required
            className="w-full p-2.5 rounded-xl bg-gray-50/60 border border-gray-200 text-gray-900 placeholder-gray-400 focus:bg-white focus:outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/15 text-sm transition"
          />
          {clients.length > 0 && (
            <datalist id="invoice-clients-list">
              {clients.map((c) => (
                <option key={c.id} value={c.name} />
              ))}
            </datalist>
          )}
        </div>

        <div className="sm:col-span-2 lg:col-span-2">
          <label className="block text-xs text-gray-600 mb-1 font-semibold">Item / Service Description</label>
          <input
            type="text"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="e.g. Monthly bookkeeping retainer"
            className="w-full p-2.5 rounded-xl bg-gray-50/60 border border-gray-200 text-gray-900 placeholder-gray-400 focus:bg-white focus:outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/15 text-sm transition"
          />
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

        <div>
          <label className="block text-xs text-gray-600 mb-1 font-semibold">Status</label>
          <select
            value={status}
            onChange={(e) => setStatus(e.target.value)}
            className="w-full p-2.5 rounded-xl bg-gray-50/60 border border-gray-200 text-gray-900 focus:bg-white focus:outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/15 text-sm transition"
          >
            <option value="Pending">Pending</option>
            <option value="Paid">Paid</option>
          </select>
        </div>

        <div>
          <label className="block text-xs text-gray-600 mb-1 font-semibold">Issue Date</label>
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
          {submitting ? 'Creating...' : '+ Create Invoice'}
        </button>
      </div>
    </form>
  )
}

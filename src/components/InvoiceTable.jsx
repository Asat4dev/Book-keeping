import React, { useState } from 'react'
import { useAppContext } from '../store/AppContext'
import { formatDate } from '../utils/helpers'

export default function InvoiceTable({ invoices = [], onDeleteInvoice, onToggleStatus, onPreviewInvoice }) {
  const { formatMoney } = useAppContext()
  const [confirmId, setConfirmId] = useState(null)

  if (invoices.length === 0) {
    return (
      <div className="bg-white border border-gray-200/90 p-10 rounded-2xl text-center shadow-xs">
        <div className="text-3xl mb-2">📄</div>
        <p className="text-sm font-semibold text-gray-700">No invoices found</p>
        <p className="text-xs text-gray-400 mt-1">Create your first invoice using the form above.</p>
      </div>
    )
  }

  return (
    <div className="bg-white border border-gray-200/90 p-4 sm:p-6 rounded-2xl shadow-xs overflow-x-auto">
      <h3 className="text-sm font-bold text-gray-900 mb-4">
        Invoices <span className="text-gray-400 font-medium">({invoices.length})</span>
      </h3>

      <table className="w-full text-left text-sm min-w-[600px]">
        <thead>
          <tr className="border-b border-gray-100 text-gray-400 text-[11px] uppercase tracking-wider">
            <th className="pb-3 font-semibold">Invoice #</th>
            <th className="pb-3 font-semibold">Client</th>
            <th className="pb-3 font-semibold hidden md:table-cell">Description</th>
            <th className="pb-3 font-semibold hidden sm:table-cell">Date</th>
            <th className="pb-3 font-semibold text-right">Amount</th>
            <th className="pb-3 font-semibold">Status</th>
            <th className="pb-3 font-semibold text-right">Actions</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-gray-50">
          {invoices.map((inv) => (
            <tr key={inv.id} className="hover:bg-gray-50/80 transition">
              <td className="py-3 text-xs font-mono text-gray-500">{inv.recordId || inv.id}</td>
              <td className="py-3 text-gray-900 font-semibold">{inv.client}</td>
              <td className="py-3 text-xs text-gray-500 hidden md:table-cell max-w-[200px] truncate">
                {inv.description || 'Services rendered'}
              </td>
              <td className="py-3 text-gray-500 text-xs hidden sm:table-cell whitespace-nowrap">
                {formatDate(inv.date)}
              </td>
              <td className="py-3 text-right text-gray-900 font-bold whitespace-nowrap">
                {formatMoney(inv.amount)}
              </td>
              <td className="py-3">
                <button
                  type="button"
                  title="Click to toggle status"
                  onClick={() => onToggleStatus && onToggleStatus(inv)}
                  className={`text-xs px-2.5 py-0.5 rounded-full font-semibold transition ${
                    inv.status === 'Paid'
                      ? 'bg-emerald-50 text-emerald-700 border border-emerald-200 hover:bg-emerald-100'
                      : 'bg-amber-50 text-amber-700 border border-amber-200 hover:bg-amber-100'
                  }`}
                >
                  {inv.status}
                </button>
              </td>
              <td className="py-3 text-right whitespace-nowrap">
                <div className="inline-flex items-center gap-1">
                  {onPreviewInvoice && (
                    <button
                      type="button"
                      onClick={() => onPreviewInvoice(inv)}
                      className="text-xs font-medium text-blue-600 hover:text-blue-800 hover:bg-blue-50 px-2 py-1 rounded-lg transition"
                    >
                      View
                    </button>
                  )}
                  {onDeleteInvoice && (
                    confirmId === inv.id ? (
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => {
                            onDeleteInvoice(inv.id)
                            setConfirmId(null)
                          }}
                          className="text-[11px] font-semibold bg-red-600 text-white px-2 py-1 rounded-lg hover:bg-red-700"
                        >
                          Confirm
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmId(null)}
                          className="text-[11px] text-gray-500 px-1 py-1"
                        >
                          Cancel
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmId(inv.id)}
                        className="text-xs font-medium text-red-500 hover:text-red-700 hover:bg-red-50 px-2 py-1 rounded-lg transition"
                      >
                        Delete
                      </button>
                    )
                  )}
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

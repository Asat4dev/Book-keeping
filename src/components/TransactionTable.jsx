import React, { useState } from 'react'
import { useAppContext } from '../store/AppContext'
import { formatDate } from '../utils/helpers'

export default function TransactionTable({ transactions = [], onDeleteTransaction }) {
  const { formatMoney } = useAppContext()
  const [confirmId, setConfirmId] = useState(null)

  if (transactions.length === 0) {
    return (
      <div className="bg-white border border-gray-200/90 p-10 rounded-2xl text-center shadow-xs">
        <div className="text-3xl mb-2">💳</div>
        <p className="text-sm font-semibold text-gray-700">No transactions match</p>
        <p className="text-xs text-gray-400 mt-1">Add an income or expense entry above to get started.</p>
      </div>
    )
  }

  return (
    <div className="bg-white border border-gray-200/90 p-4 sm:p-6 rounded-2xl shadow-xs overflow-x-auto">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-sm font-bold text-gray-900">
          Transactions <span className="text-gray-400 font-medium">({transactions.length})</span>
        </h3>
      </div>

      <table className="w-full text-left text-sm min-w-[540px]">
        <thead>
          <tr className="border-b border-gray-100 text-gray-400 text-[11px] uppercase tracking-wider">
            <th className="pb-3 font-semibold">Date</th>
            <th className="pb-3 font-semibold">Description</th>
            <th className="pb-3 font-semibold hidden md:table-cell">Category</th>
            <th className="pb-3 font-semibold">Type</th>
            <th className="pb-3 font-semibold text-right">Amount</th>
            {onDeleteTransaction && <th className="pb-3 font-semibold text-right">Action</th>}
          </tr>
        </thead>
        <tbody className="divide-y divide-gray-50">
          {transactions.map((tx) => (
            <tr key={tx.id} className="hover:bg-gray-50/80 transition">
              <td className="py-3 text-xs text-gray-500 whitespace-nowrap">{formatDate(tx.date)}</td>
              <td className="py-3 text-gray-900 font-semibold">{tx.description}</td>
              <td className="py-3 hidden md:table-cell">
                <span className="text-xs px-2 py-0.5 rounded-md bg-gray-100 text-gray-600 font-medium">
                  {tx.category || 'General'}
                </span>
              </td>
              <td className="py-3">
                <span
                  className={`text-xs px-2.5 py-0.5 rounded-full font-semibold ${
                    tx.type === 'Income'
                      ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                      : 'bg-rose-50 text-rose-700 border border-rose-200'
                  }`}
                >
                  {tx.type}
                </span>
              </td>
              <td
                className={`py-3 text-right font-bold text-sm whitespace-nowrap ${
                  tx.type === 'Income' ? 'text-emerald-600' : 'text-rose-600'
                }`}
              >
                {tx.type === 'Income' ? '+' : '-'}{formatMoney(tx.amount)}
              </td>
              {onDeleteTransaction && (
                <td className="py-3 text-right whitespace-nowrap">
                  {confirmId === tx.id ? (
                    <div className="inline-flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => {
                          onDeleteTransaction(tx.id)
                          setConfirmId(null)
                        }}
                        className="text-[11px] font-semibold bg-red-600 text-white px-2.5 py-1 rounded-lg hover:bg-red-700 transition"
                      >
                        Confirm
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmId(null)}
                        className="text-[11px] font-medium text-gray-500 hover:text-gray-800 px-1.5 py-1"
                      >
                        Cancel
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirmId(tx.id)}
                      className="text-xs font-medium text-red-500 hover:text-red-700 hover:bg-red-50 px-2.5 py-1 rounded-lg transition"
                    >
                      Delete
                    </button>
                  )}
                </td>
              )}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

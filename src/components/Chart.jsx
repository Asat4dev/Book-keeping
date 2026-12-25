import React, { useMemo } from 'react'
import { useAppContext } from '../store/AppContext'

function getLastSixMonths() {
  const result = []
  const now = new Date()
  for (let i = 5; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1)
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`
    const label = d.toLocaleDateString('en-US', { month: 'short' })
    result.push({ key, label, income: 0, expense: 0 })
  }
  return result
}

export default function Chart({ title = 'Monthly Revenue vs Expenses', transactions = [] }) {
  const { formatMoney } = useAppContext()

  const { months, maxValue, hasData } = useMemo(() => {
    const buckets = getLastSixMonths()
    const indexByKey = new Map(buckets.map((b, idx) => [b.key, idx]))

    for (const tx of transactions) {
      if (!tx?.date) continue
      const key = String(tx.date).slice(0, 7)
      const idx = indexByKey.get(key)
      if (idx === undefined) continue
      const amount = Number(tx.amount || 0)
      if (tx.type === 'Income') buckets[idx].income += amount
      else if (tx.type === 'Expense') buckets[idx].expense += amount
    }

    const peak = Math.max(
      0,
      ...buckets.flatMap((b) => [b.income, b.expense])
    )

    return {
      months: buckets,
      maxValue: peak,
      hasData: peak > 0,
    }
  }, [transactions])

  return (
    <div className="bg-white border border-gray-200/90 rounded-2xl p-5 sm:p-6 shadow-xs">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
        <div>
          <p className="text-[11px] text-blue-600 font-bold uppercase tracking-wider">Analytics</p>
          <h3 className="text-base font-bold text-gray-900 mt-0.5">{title}</h3>
        </div>

        <div className="flex items-center gap-3">
          {hasData ? (
            <>
              <span className="flex items-center gap-1.5 text-xs text-gray-600 font-medium">
                <span className="w-2.5 h-2.5 rounded-sm bg-blue-600" />
                Income
              </span>
              <span className="flex items-center gap-1.5 text-xs text-gray-600 font-medium">
                <span className="w-2.5 h-2.5 rounded-sm bg-rose-400" />
                Expenses
              </span>
              <span className="hidden sm:inline-block text-[11px] font-semibold text-gray-500 bg-gray-100 px-2.5 py-1 rounded-full">
                Last 6 Months
              </span>
            </>
          ) : (
            <span className="text-[11px] font-semibold text-amber-700 bg-amber-50 border border-amber-200 px-2.5 py-1 rounded-full">
              Awaiting First Entries
            </span>
          )}
        </div>
      </div>

      {/* Bar chart area */}
      <div className="h-48 flex items-end justify-between gap-2 sm:gap-4 pt-6 pb-2 px-1 border-b border-gray-100">
        {months.map((item, idx) => {
          const incomePct = maxValue > 0 ? (item.income / maxValue) * 100 : 0
          const expensePct = maxValue > 0 ? (item.expense / maxValue) * 100 : 0

          return (
            <div key={item.key} className="flex-1 flex flex-col items-center h-full justify-end group relative">
              {hasData ? (
                <>
                  {/* Hover tooltip */}
                  <div className="opacity-0 group-hover:opacity-100 pointer-events-none transition-opacity absolute -top-6 z-10 bg-gray-900 text-white text-[10px] font-medium px-2 py-1 rounded-lg shadow-lg whitespace-nowrap">
                    <span className="text-emerald-300">In {formatMoney(item.income, { compact: true })}</span>
                    {' · '}
                    <span className="text-rose-300">Out {formatMoney(item.expense, { compact: true })}</span>
                  </div>

                  {/* Paired bars */}
                  <div className="w-full max-w-[46px] h-full flex items-end justify-center gap-1">
                    <div
                      className="flex-1 rounded-t-md bg-gradient-to-t from-blue-600 to-indigo-500 animate-bar-grow group-hover:from-blue-500 group-hover:to-indigo-400 transition-colors"
                      style={{
                        height: `${item.income > 0 ? Math.max(incomePct, 6) : 0}%`,
                        animationDelay: `${idx * 0.06}s`,
                      }}
                    />
                    <div
                      className="flex-1 rounded-t-md bg-gradient-to-t from-rose-500 to-rose-400 animate-bar-grow group-hover:from-rose-400 group-hover:to-rose-300 transition-colors"
                      style={{
                        height: `${item.expense > 0 ? Math.max(expensePct, 6) : 0}%`,
                        animationDelay: `${idx * 0.06 + 0.08}s`,
                      }}
                    />
                  </div>
                </>
              ) : (
                <div className="w-full max-w-[36px] h-full flex items-end">
                  <div
                    className="w-full rounded-t-lg border-2 border-dashed border-gray-200 bg-gray-50/70"
                    style={{ height: `${30 + (idx % 3) * 20}%` }}
                  />
                </div>
              )}

              <span className="text-[11px] text-gray-500 font-medium mt-2">{item.label}</span>
            </div>
          )
        })}
      </div>

      {/* Footer note */}
      {!hasData && (
        <div className="mt-4 text-center">
          <p className="text-xs text-gray-400">
            Add income or expense transactions to populate your live 6-month chart.
          </p>
        </div>
      )}
    </div>
  )
}

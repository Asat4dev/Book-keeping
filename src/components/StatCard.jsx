import React from 'react'

export default function StatCard({ title, value, subtitle, color = 'text-gray-900', icon }) {
  return (
    <div className="bg-white border border-gray-200/90 p-5 rounded-2xl shadow-xs hover:shadow-md hover:border-gray-300 transition-all duration-200 group">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="text-xs text-gray-500 font-semibold uppercase tracking-wide">{title}</p>
          <p className={`text-2xl font-extrabold mt-1.5 tracking-tight truncate ${color}`}>
            {value}
          </p>
        </div>
        {icon && (
          <div className="w-9 h-9 rounded-xl bg-gray-50 border border-gray-100 flex items-center justify-center text-lg shrink-0 group-hover:scale-110 transition-transform duration-200">
            {icon}
          </div>
        )}
      </div>
      {subtitle && <p className="text-xs text-gray-400 mt-2.5 truncate">{subtitle}</p>}
    </div>
  )
}

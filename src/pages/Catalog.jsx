import React, { useEffect, useMemo, useState } from 'react'
import { addDoc, collection, deleteDoc, doc, onSnapshot, orderBy, query, serverTimestamp } from 'firebase/firestore'
import { db } from '../../firebase'
import StatCard from '../components/StatCard'
import { useAppContext } from '../store/AppContext'

const CATALOG_CATEGORIES = ['Services', 'Design', 'Support', 'Products', 'Consulting']

export default function Catalog() {
  const { user, currencySymbol, formatMoney } = useAppContext()
  const [catalog, setCatalog] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [search, setSearch] = useState('')
  const [filterCat, setFilterCat] = useState('All')
  const [confirmId, setConfirmId] = useState(null)

  const [name, setName] = useState('')
  const [category, setCategory] = useState('Services')
  const [price, setPrice] = useState('')
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    if (!user) return

    const catalogRef = collection(db, 'users', user.uid, 'catalog')
    return onSnapshot(
      query(catalogRef, orderBy('createdAt', 'desc')),
      (snapshot) => {
        setCatalog(snapshot.docs.map((catalogDoc) => ({ id: catalogDoc.id, ...catalogDoc.data() })))
        setError('')
        setLoading(false)
      },
      (loadError) => {
        console.error('Failed to load catalog:', loadError)
        setError('Could not load catalog. Please try again.')
        setLoading(false)
      }
    )
  }, [user])

  const handleAddItem = async (e) => {
    e.preventDefault()
    const numericPrice = Number(price)
    if (!name.trim() || !numericPrice || numericPrice <= 0) return

    setSubmitting(true)
    try {
      await addDoc(collection(db, 'users', user.uid, 'catalog'), {
        name: name.trim(),
        category,
        price: numericPrice,
        createdAt: serverTimestamp(),
      })
      setName('')
      setPrice('')
      setError('')
    } catch (saveError) {
      console.error('Failed to save catalog item:', saveError)
      setError('Could not save this item. Please try again.')
    } finally {
      setSubmitting(false)
    }
  }

  const handleDeleteItem = async (id) => {
    try {
      await deleteDoc(doc(db, 'users', user.uid, 'catalog', id))
      setError('')
    } catch (deleteError) {
      console.error('Failed to delete catalog item:', deleteError)
      setError('Could not delete this item. Please try again.')
    }
  }

  const uniqueCategories = [...new Set(catalog.map((item) => item.category))]
  const averagePrice =
    catalog.length > 0
      ? catalog.reduce((sum, item) => sum + Number(item.price || 0), 0) / catalog.length
      : 0

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    return catalog.filter((item) => {
      if (filterCat !== 'All' && item.category !== filterCat) return false
      if (!q) return true
      return String(item.name || '').toLowerCase().includes(q)
    })
  }, [catalog, filterCat, search])

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <div className="flex flex-col items-center gap-3">
          <div className="w-8 h-8 border-4 border-blue-600 border-t-transparent rounded-full animate-spin" />
          <p className="text-sm text-gray-500 font-medium">Loading catalog...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-6 animate-fade-up">
      <div>
        <h2 className="text-2xl font-extrabold text-gray-900">Catalog</h2>
        <p className="text-sm text-gray-500">Save products and service rates to quick-fill invoices in one click</p>
      </div>

      {error && (
        <p role="alert" className="text-xs text-red-700 bg-red-50 border border-red-200 rounded-xl px-4 py-2.5">
          {error}
        </p>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <StatCard
          title="Total Items"
          value={catalog.length.toString()}
          subtitle={catalog.length === 0 ? 'No items yet' : 'Listed offerings'}
          icon="📦"
        />
        <StatCard
          title="Categories"
          value={`${uniqueCategories.length} ${uniqueCategories.length === 1 ? 'Category' : 'Categories'}`}
          subtitle={uniqueCategories.length === 0 ? 'None yet' : uniqueCategories.join(', ')}
          icon="🏷️"
        />
        <StatCard
          title="Average Price"
          value={formatMoney(averagePrice)}
          subtitle="Across all items"
          color="text-blue-600"
          icon="💲"
        />
      </div>

      {/* Add Item Form */}
      <form onSubmit={handleAddItem} className="bg-white border border-gray-200/90 p-5 sm:p-6 rounded-2xl shadow-xs space-y-4">
        <h3 className="text-sm font-bold text-gray-900">Add Catalog Item</h3>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div>
            <label className="block text-xs font-semibold text-gray-600 mb-1">Item Name</label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Monthly Consulting"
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
              {CATALOG_CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>{cat}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-gray-600 mb-1">
              Price ({currencySymbol})
            </label>
            <input
              type="number"
              min="0.01"
              step="0.01"
              value={price}
              onChange={(e) => setPrice(e.target.value)}
              placeholder="0.00"
              required
              className="w-full p-2.5 rounded-xl bg-gray-50/60 border border-gray-200 text-gray-900 placeholder-gray-400 focus:bg-white focus:outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/15 text-sm transition"
            />
          </div>
        </div>

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={submitting}
            className="px-6 py-2.5 bg-blue-600 hover:bg-blue-700 disabled:opacity-60 text-white rounded-xl font-semibold text-sm transition shadow-sm shadow-blue-600/20"
          >
            {submitting ? 'Saving...' : '+ Add Item'}
          </button>
        </div>
      </form>

      {/* Catalog Table */}
      <div className="bg-white border border-gray-200/90 p-4 sm:p-6 rounded-2xl shadow-xs overflow-x-auto">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
          <h3 className="text-sm font-bold text-gray-900">
            Catalog <span className="text-gray-400 font-medium">({filtered.length})</span>
          </h3>
          <div className="flex items-center gap-2">
            <select
              value={filterCat}
              onChange={(e) => setFilterCat(e.target.value)}
              className="px-3 py-1.5 rounded-xl bg-gray-50 border border-gray-200 text-xs font-semibold text-gray-700 focus:outline-none focus:border-blue-500"
            >
              <option value="All">All Categories</option>
              {CATALOG_CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>{cat}</option>
              ))}
            </select>
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search items..."
              className="sm:w-48 px-3 py-1.5 rounded-xl bg-gray-50 border border-gray-200 text-sm text-gray-900 placeholder-gray-400 focus:bg-white focus:outline-none focus:border-blue-500"
            />
          </div>
        </div>

        {filtered.length === 0 ? (
          <div className="text-center py-8 text-gray-400 text-sm">
            <div className="text-3xl mb-2">📦</div>
            <p className="font-semibold text-gray-700">No items found</p>
            <p className="text-xs text-gray-400 mt-1">Fill out the form above to add your first product or service.</p>
          </div>
        ) : (
          <table className="w-full text-left text-sm min-w-[460px]">
            <thead>
              <tr className="border-b border-gray-100 text-gray-400 text-[11px] uppercase tracking-wider">
                <th className="pb-3 font-semibold">Name</th>
                <th className="pb-3 font-semibold">Category</th>
                <th className="pb-3 font-semibold text-right">Price</th>
                <th className="pb-3 font-semibold text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {filtered.map((item) => (
                <tr key={item.id} className="hover:bg-gray-50/80 transition">
                  <td className="py-3 font-semibold text-gray-900">{item.name}</td>
                  <td className="py-3">
                    <span className="text-xs px-2 py-0.5 rounded-md bg-blue-50 text-blue-700 font-medium">
                      {item.category}
                    </span>
                  </td>
                  <td className="py-3 text-right font-bold text-gray-900">{formatMoney(item.price)}</td>
                  <td className="py-3 text-right whitespace-nowrap">
                    {confirmId === item.id ? (
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => {
                            handleDeleteItem(item.id)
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
                        onClick={() => setConfirmId(item.id)}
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

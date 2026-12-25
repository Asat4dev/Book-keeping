import React, { useEffect, useMemo, useState } from 'react'
import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  updateDoc,
} from 'firebase/firestore'
import { db } from '../../firebase'
import InvoiceForm from '../components/InvoiceForm'
import InvoiceTable from '../components/InvoiceTable'
import StatCard from '../components/StatCard'
import { useAppContext } from '../store/AppContext'
import { formatDate } from '../utils/helpers'

export default function Invoices() {
  const { user, formatMoney } = useAppContext()
  const [invoices, setInvoices] = useState([])
  const [clients, setClients] = useState([])
  const [catalog, setCatalog] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [statusFilter, setStatusFilter] = useState('All')
  const [search, setSearch] = useState('')
  const [previewInvoice, setPreviewInvoice] = useState(null)

  useEffect(() => {
    if (!user) return

    const unsubInv = onSnapshot(
      query(collection(db, 'users', user.uid, 'invoices'), orderBy('createdAt', 'desc')),
      (snapshot) => {
        setInvoices(snapshot.docs.map((d) => ({ id: d.id, ...d.data() })))
        setError('')
        setLoading(false)
      },
      (loadError) => {
        console.error('Failed to load invoices:', loadError)
        setError('Could not load invoices. Please try again.')
        setLoading(false)
      }
    )

    const unsubClients = onSnapshot(
      query(collection(db, 'users', user.uid, 'clients'), orderBy('createdAt', 'desc')),
      (snapshot) => setClients(snapshot.docs.map((d) => ({ id: d.id, ...d.data() }))),
      (err) => console.error('Clients lookup error:', err)
    )

    const unsubCatalog = onSnapshot(
      query(collection(db, 'users', user.uid, 'catalog'), orderBy('createdAt', 'desc')),
      (snapshot) => setCatalog(snapshot.docs.map((d) => ({ id: d.id, ...d.data() }))),
      (err) => console.error('Catalog lookup error:', err)
    )

    return () => {
      unsubInv()
      unsubClients()
      unsubCatalog()
    }
  }, [user])

  const handleAddInvoice = async (newInvoice) => {
    const { id: recordId, ...invoiceData } = newInvoice
    try {
      await addDoc(collection(db, 'users', user.uid, 'invoices'), {
        ...invoiceData,
        recordId,
        createdAt: serverTimestamp(),
      })
      setError('')
    } catch (saveError) {
      console.error('Failed to save invoice:', saveError)
      setError('Could not save this invoice. Please try again.')
    }
  }

  const handleToggleStatus = async (inv) => {
    const nextStatus = inv.status === 'Paid' ? 'Pending' : 'Paid'
    try {
      await updateDoc(doc(db, 'users', user.uid, 'invoices', inv.id), {
        status: nextStatus,
      })
      setError('')
    } catch (err) {
      console.error('Failed to update invoice status:', err)
      setError('Could not update invoice status. Please try again.')
    }
  }

  const handleDeleteInvoice = async (id) => {
    try {
      await deleteDoc(doc(db, 'users', user.uid, 'invoices', id))
      setError('')
    } catch (deleteError) {
      console.error('Failed to delete invoice:', deleteError)
      setError('Could not delete this invoice. Please try again.')
    }
  }

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    return invoices.filter((inv) => {
      if (statusFilter !== 'All' && inv.status !== statusFilter) return false
      if (!q) return true
      return (
        String(inv.client || '').toLowerCase().includes(q) ||
        String(inv.recordId || '').toLowerCase().includes(q) ||
        String(inv.description || '').toLowerCase().includes(q)
      )
    })
  }, [invoices, statusFilter, search])

  const totalBilled = invoices.reduce((sum, inv) => sum + Number(inv.amount || 0), 0)
  const paidAmount = invoices
    .filter((inv) => inv.status === 'Paid')
    .reduce((sum, inv) => sum + Number(inv.amount || 0), 0)
  const pendingAmount = invoices
    .filter((inv) => inv.status === 'Pending')
    .reduce((sum, inv) => sum + Number(inv.amount || 0), 0)

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <div className="flex flex-col items-center gap-3">
          <div className="w-8 h-8 border-4 border-blue-600 border-t-transparent rounded-full animate-spin" />
          <p className="text-sm text-gray-500 font-medium">Loading invoices...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-6 animate-fade-up">
      <div className="no-print">
        <h2 className="text-2xl font-extrabold text-gray-900">Invoices</h2>
        <p className="text-sm text-gray-500">Create, track, and print client invoices — click any status pill to toggle Paid/Pending</p>
      </div>

      {error && (
        <p role="alert" className="no-print text-xs text-red-700 bg-red-50 border border-red-200 rounded-xl px-4 py-2.5">
          {error}
        </p>
      )}

      {/* Summary Cards */}
      <div className="no-print grid grid-cols-1 sm:grid-cols-3 gap-4">
        <StatCard
          title="Total Invoiced"
          value={formatMoney(totalBilled)}
          subtitle={`${invoices.length} total issued`}
          color="text-gray-900"
          icon="📄"
        />
        <StatCard
          title="Paid"
          value={formatMoney(paidAmount)}
          subtitle="Collected revenue"
          color="text-emerald-600"
          icon="✅"
        />
        <StatCard
          title="Pending"
          value={formatMoney(pendingAmount)}
          subtitle="Awaiting client payment"
          color="text-amber-600"
          icon="⏳"
        />
      </div>

      {/* Form */}
      <div className="no-print">
        <InvoiceForm
          onAddInvoice={handleAddInvoice}
          clients={clients}
          catalog={catalog}
        />
      </div>

      {/* Search & Filter */}
      <div className="no-print flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="inline-flex bg-white border border-gray-200 p-1 rounded-xl w-fit">
          {['All', 'Pending', 'Paid'].map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setStatusFilter(tab)}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition ${
                statusFilter === tab
                  ? 'bg-blue-600 text-white shadow-xs'
                  : 'text-gray-600 hover:text-gray-900'
              }`}
            >
              {tab}
            </button>
          ))}
        </div>

        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search client or invoice #..."
          className="sm:w-64 px-3.5 py-2 rounded-xl bg-white border border-gray-200 text-sm text-gray-900 placeholder-gray-400 focus:outline-none focus:border-blue-500"
        />
      </div>

      {/* Table */}
      <div className="no-print">
        <InvoiceTable
          invoices={filtered}
          onDeleteInvoice={handleDeleteInvoice}
          onToggleStatus={handleToggleStatus}
          onPreviewInvoice={setPreviewInvoice}
        />
      </div>

      {/* Printable Invoice Preview Modal */}
      {previewInvoice && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setPreviewInvoice(null)}
        >
          <div
            className="bg-white rounded-2xl max-w-lg w-full p-6 sm:p-8 shadow-2xl border border-gray-200 animate-fade-up"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between border-b border-gray-100 pb-4 mb-5">
              <div>
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 rounded-lg bg-blue-600 text-white font-bold text-xs flex items-center justify-center">
                    ZB
                  </div>
                  <span className="font-extrabold text-lg text-gray-900">
                    Zayvoo<span className="text-blue-600">Books</span>
                  </span>
                </div>
                <p className="text-xs text-gray-500 mt-1">
                  Issued by {user?.displayName || user?.email}
                </p>
              </div>
              <div className="text-right">
                <p className="text-xs uppercase tracking-wider text-gray-400 font-semibold">Invoice</p>
                <p className="font-mono font-bold text-sm text-gray-900">
                  {previewInvoice.recordId || previewInvoice.id}
                </p>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4 text-sm mb-6">
              <div>
                <p className="text-xs text-gray-400 uppercase font-semibold">Bill To</p>
                <p className="font-bold text-gray-900 mt-0.5">{previewInvoice.client}</p>
              </div>
              <div className="text-right">
                <p className="text-xs text-gray-400 uppercase font-semibold">Issue Date</p>
                <p className="font-medium text-gray-700 mt-0.5">{formatDate(previewInvoice.date)}</p>
              </div>
            </div>

            <div className="bg-gray-50 rounded-xl p-4 border border-gray-100 mb-6">
              <div className="flex items-center justify-between text-sm">
                <span className="text-gray-700 font-medium">
                  {previewInvoice.description || 'Services rendered'}
                </span>
                <span className="font-bold text-gray-900">{formatMoney(previewInvoice.amount)}</span>
              </div>
              <div className="border-t border-gray-200 mt-3 pt-3 flex items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-wider text-gray-500">Total Due</span>
                <span className="text-xl font-extrabold text-blue-600">
                  {formatMoney(previewInvoice.amount)}
                </span>
              </div>
            </div>

            <div className="flex items-center justify-between">
              <span
                className={`text-xs px-3 py-1 rounded-full font-bold ${
                  previewInvoice.status === 'Paid'
                    ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                    : 'bg-amber-50 text-amber-700 border border-amber-200'
                }`}
              >
                Status: {previewInvoice.status}
              </span>

              <div className="no-print flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="text-xs font-semibold bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-xl transition"
                >
                  Print / Save PDF
                </button>
                <button
                  type="button"
                  onClick={() => setPreviewInvoice(null)}
                  className="text-xs font-semibold bg-gray-100 hover:bg-gray-200 text-gray-700 px-3.5 py-2 rounded-xl transition"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

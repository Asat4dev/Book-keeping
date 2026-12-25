import React, { useState, useEffect, useMemo } from 'react'
import {
  collection,
  addDoc,
  deleteDoc,
  doc,
  onSnapshot,
  query,
  orderBy,
  serverTimestamp,
} from 'firebase/firestore'
import { db } from '../../firebase'
import TransactionForm from '../components/TransactionForm'
import TransactionTable from '../components/TransactionTable'
import StatCard from '../components/StatCard'
import { useAppContext } from '../store/AppContext'
import { exportToCSV } from '../utils/helpers'

export default function Transactions() {
  const { user, formatMoney } = useAppContext()
  const [transactions, setTransactions] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [filterType, setFilterType] = useState('All')
  const [search, setSearch] = useState('')

  useEffect(() => {
    if (!user) return

    const txRef = collection(db, 'users', user.uid, 'transactions')
    const q = query(txRef, orderBy('createdAt', 'desc'))

    const unsubscribe = onSnapshot(
      q,
      (snapshot) => {
        setTransactions(snapshot.docs.map((d) => ({ id: d.id, ...d.data() })))
        setError('')
        setLoading(false)
      },
      (err) => {
        console.error('Failed to load transactions:', err)
        setError('Could not load transactions. Please try again.')
        setLoading(false)
      }
    )

    return () => unsubscribe()
  }, [user])

  const handleAddTransaction = async (newTx) => {
    if (!user) return
    try {
      await addDoc(collection(db, 'users', user.uid, 'transactions'), {
        ...newTx,
        createdAt: serverTimestamp(),
      })
      setError('')
    } catch (err) {
      console.error('Failed to save transaction:', err)
      setError('Could not save this transaction. Please try again.')
    }
  }

  const handleDeleteTransaction = async (id) => {
    if (!user) return
    try {
      await deleteDoc(doc(db, 'users', user.uid, 'transactions', id))
      setError('')
    } catch (err) {
      console.error('Failed to delete transaction:', err)
      setError('Could not delete this transaction. Please try again.')
    }
  }

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    return transactions.filter((tx) => {
      if (filterType !== 'All' && tx.type !== filterType) return false
      if (!q) return true
      return (
        String(tx.description || '').toLowerCase().includes(q) ||
        String(tx.category || '').toLowerCase().includes(q)
      )
    })
  }, [transactions, filterType, search])

  const totalIncome = transactions
    .filter((tx) => tx.type === 'Income')
    .reduce((sum, tx) => sum + Number(tx.amount || 0), 0)

  const totalExpense = transactions
    .filter((tx) => tx.type === 'Expense')
    .reduce((sum, tx) => sum + Number(tx.amount || 0), 0)

  const netBalance = totalIncome - totalExpense

  const handleExport = () => {
    exportToCSV(
      'zayvoobooks-transactions.csv',
      ['Date', 'Description', 'Category', 'Type', 'Amount'],
      filtered.map((tx) => [tx.date, tx.description, tx.category || 'General', tx.type, tx.amount])
    )
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <div className="flex flex-col items-center gap-3">
          <div className="w-8 h-8 border-4 border-blue-600 border-t-transparent rounded-full animate-spin" />
          <p className="text-sm text-gray-500 font-medium">Loading transactions...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-6 animate-fade-up">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-2xl font-extrabold text-gray-900">Transactions</h2>
          <p className="text-sm text-gray-500">Track every income and expense record</p>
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

      {/* Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <StatCard
          title="Total Income"
          value={formatMoney(totalIncome)}
          subtitle="Money in"
          color="text-emerald-600"
          icon="📈"
        />
        <StatCard
          title="Total Expenses"
          value={formatMoney(totalExpense)}
          subtitle="Money out"
          color="text-rose-600"
          icon="📉"
        />
        <StatCard
          title="Net Balance"
          value={formatMoney(netBalance)}
          subtitle="Income minus expenses"
          color={netBalance >= 0 ? 'text-blue-600' : 'text-rose-600'}
          icon="⚖️"
        />
      </div>

      {/* Form */}
      <TransactionForm onAddTransaction={handleAddTransaction} />

      {/* Search & Filter Controls */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="inline-flex bg-white border border-gray-200 p-1 rounded-xl w-fit">
          {['All', 'Income', 'Expense'].map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setFilterType(tab)}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition ${
                filterType === tab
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
          placeholder="Search description or category..."
          className="sm:w-64 px-3.5 py-2 rounded-xl bg-white border border-gray-200 text-sm text-gray-900 placeholder-gray-400 focus:outline-none focus:border-blue-500"
        />
      </div>

      {/* Table */}
      <TransactionTable
        transactions={filtered}
        onDeleteTransaction={handleDeleteTransaction}
      />
    </div>
  )
}

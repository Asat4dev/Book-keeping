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
import StatCard from '../components/StatCard'
import { useAppContext } from '../store/AppContext'
import { getInitials } from '../utils/helpers'

export default function Clients() {
  const { user } = useAppContext()
  const [clients, setClients] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [search, setSearch] = useState('')
  const [confirmId, setConfirmId] = useState(null)

  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [phone, setPhone] = useState('')
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    if (!user) return

    const clientsRef = collection(db, 'users', user.uid, 'clients')
    return onSnapshot(
      query(clientsRef, orderBy('createdAt', 'desc')),
      (snapshot) => {
        setClients(snapshot.docs.map((clientDoc) => ({ id: clientDoc.id, ...clientDoc.data() })))
        setError('')
        setLoading(false)
      },
      (loadError) => {
        console.error('Failed to load clients:', loadError)
        setError('Could not load clients. Please try again.')
        setLoading(false)
      }
    )
  }, [user])

  const handleAddClient = async (e) => {
    e.preventDefault()
    if (!name.trim() || !email.trim()) return

    setSubmitting(true)
    try {
      await addDoc(collection(db, 'users', user.uid, 'clients'), {
        name: name.trim(),
        email: email.trim(),
        phone: phone.trim() || 'N/A',
        status: 'Active',
        createdAt: serverTimestamp(),
      })
      setName('')
      setEmail('')
      setPhone('')
      setError('')
    } catch (saveError) {
      console.error('Failed to save client:', saveError)
      setError('Could not save this client. Please try again.')
    } finally {
      setSubmitting(false)
    }
  }

  const handleToggleStatus = async (client) => {
    const nextStatus = client.status === 'Active' ? 'Inactive' : 'Active'
    try {
      await updateDoc(doc(db, 'users', user.uid, 'clients', client.id), {
        status: nextStatus,
      })
      setError('')
    } catch (err) {
      console.error('Failed to update client:', err)
      setError('Could not update client status. Please try again.')
    }
  }

  const handleDeleteClient = async (id) => {
    try {
      await deleteDoc(doc(db, 'users', user.uid, 'clients', id))
      setError('')
    } catch (deleteError) {
      console.error('Failed to delete client:', deleteError)
      setError('Could not delete this client. Please try again.')
    }
  }

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    if (!q) return clients
    return clients.filter(
      (c) =>
        String(c.name || '').toLowerCase().includes(q) ||
        String(c.email || '').toLowerCase().includes(q)
    )
  }, [clients, search])

  const activeCount = clients.filter((c) => c.status === 'Active').length

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <div className="flex flex-col items-center gap-3">
          <div className="w-8 h-8 border-4 border-blue-600 border-t-transparent rounded-full animate-spin" />
          <p className="text-sm text-gray-500 font-medium">Loading clients...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-6 animate-fade-up">
      <div>
        <h2 className="text-2xl font-extrabold text-gray-900">Clients</h2>
        <p className="text-sm text-gray-500">Manage client contacts and account statuses</p>
      </div>

      {error && (
        <p role="alert" className="text-xs text-red-700 bg-red-50 border border-red-200 rounded-xl px-4 py-2.5">
          {error}
        </p>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <StatCard
          title="Total Clients"
          value={clients.length.toString()}
          subtitle={clients.length === 0 ? 'No registered clients yet' : 'Registered accounts'}
          icon="👥"
        />
        <StatCard
          title="Active Accounts"
          value={`${activeCount} Active`}
          subtitle={`${clients.length - activeCount} inactive`}
          color="text-emerald-600"
          icon="✅"
        />
      </div>

      {/* Add Client Form */}
      <form onSubmit={handleAddClient} className="bg-white border border-gray-200/90 p-5 sm:p-6 rounded-2xl shadow-xs space-y-4">
        <h3 className="text-sm font-bold text-gray-900">Add New Client</h3>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div>
            <label className="block text-xs font-semibold text-gray-600 mb-1">Name</label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Apex Corp"
              required
              className="w-full p-2.5 rounded-xl bg-gray-50/60 border border-gray-200 text-gray-900 placeholder-gray-400 focus:bg-white focus:outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/15 text-sm transition"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-gray-600 mb-1">Email</label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="billing@example.com"
              required
              className="w-full p-2.5 rounded-xl bg-gray-50/60 border border-gray-200 text-gray-900 placeholder-gray-400 focus:bg-white focus:outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/15 text-sm transition"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-gray-600 mb-1">Phone</label>
            <input
              type="text"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="+1 555-0123"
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
            {submitting ? 'Saving...' : '+ Add Client'}
          </button>
        </div>
      </form>

      {/* Client List */}
      <div className="bg-white border border-gray-200/90 p-4 sm:p-6 rounded-2xl shadow-xs overflow-x-auto">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
          <h3 className="text-sm font-bold text-gray-900">
            Clients List <span className="text-gray-400 font-medium">({filtered.length})</span>
          </h3>
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search name or email..."
            className="sm:w-60 px-3 py-1.5 rounded-xl bg-gray-50 border border-gray-200 text-sm text-gray-900 placeholder-gray-400 focus:bg-white focus:outline-none focus:border-blue-500"
          />
        </div>

        {filtered.length === 0 ? (
          <div className="text-center py-8 text-gray-400 text-sm">
            <div className="text-3xl mb-2">👥</div>
            <p className="font-semibold text-gray-700">No clients found</p>
            <p className="text-xs text-gray-400 mt-1">Fill out the form above to add your first client.</p>
          </div>
        ) : (
          <table className="w-full text-left text-sm min-w-[520px]">
            <thead>
              <tr className="border-b border-gray-100 text-gray-400 text-[11px] uppercase tracking-wider">
                <th className="pb-3 font-semibold">Client</th>
                <th className="pb-3 font-semibold">Email</th>
                <th className="pb-3 font-semibold hidden sm:table-cell">Phone</th>
                <th className="pb-3 font-semibold">Status</th>
                <th className="pb-3 font-semibold text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {filtered.map((client) => (
                <tr key={client.id} className="hover:bg-gray-50/80 transition">
                  <td className="py-3 font-semibold text-gray-900">
                    <div className="flex items-center gap-2.5">
                      <span className="w-8 h-8 rounded-full bg-blue-50 text-blue-700 border border-blue-100 text-xs font-bold flex items-center justify-center shrink-0">
                        {getInitials(client.name)}
                      </span>
                      <span>{client.name}</span>
                    </div>
                  </td>
                  <td className="py-3 text-gray-600 text-xs">{client.email}</td>
                  <td className="py-3 text-gray-400 text-xs hidden sm:table-cell">{client.phone}</td>
                  <td className="py-3">
                    <button
                      type="button"
                      title="Click to toggle status"
                      onClick={() => handleToggleStatus(client)}
                      className={`text-xs px-2.5 py-0.5 rounded-full font-semibold transition ${
                        client.status === 'Active'
                          ? 'bg-emerald-50 text-emerald-700 border border-emerald-200 hover:bg-emerald-100'
                          : 'bg-gray-100 text-gray-600 border border-gray-200 hover:bg-gray-200'
                      }`}
                    >
                      {client.status}
                    </button>
                  </td>
                  <td className="py-3 text-right whitespace-nowrap">
                    {confirmId === client.id ? (
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => {
                            handleDeleteClient(client.id)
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
                        onClick={() => setConfirmId(client.id)}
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

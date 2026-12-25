import React, { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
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
import { useAppContext } from '../store/AppContext'
import { formatDate, getTodayISO } from '../utils/helpers'
import StatCard from '../components/StatCard'
import {
  IconBag,
  IconBox,
  IconStore,
  IconProposal,
  IconProfit,
  IconSearch,
} from '../components/Icons'

const ORDER_STATUSES = ['Awaiting payment', 'Paid', 'Fulfilled', 'Cancelled']

const STATUS_BADGE = {
  'Awaiting payment': 'bg-amber-50 text-amber-700 border-amber-200',
  Paid: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  Fulfilled: 'bg-indigo-50 text-indigo-700 border-indigo-200',
  Cancelled: 'bg-slate-100 text-slate-600 border-slate-200',
}

const PROPOSAL_STATUS_BADGE = {
  Draft: 'bg-slate-100 text-slate-700 border-slate-200',
  Sent: 'bg-blue-50 text-blue-700 border-blue-200',
  Accepted: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  Declined: 'bg-rose-50 text-rose-700 border-rose-200',
}

export default function Sell() {
  const { user, business, updateBusiness, isPaymentConfigured, isStoreConfigured, currencySymbol, formatMoney } =
    useAppContext()

  const [mainTab, setMainTab] = useState('orders') // orders | catalog | storefront | proposals | profit
  const [orderSubTab, setOrderSubTab] = useState('orders') // orders | unmatched | payment
  const [orderFilter, setOrderFilter] = useState('Awaiting payment')
  const [orderSearch, setOrderSearch] = useState('')

  // Firestore data
  const [orders, setOrders] = useState([])
  const [payments, setPayments] = useState([])
  const [catalog, setCatalog] = useState([])
  const [proposals, setProposals] = useState([])
  const [transactions, setTransactions] = useState([])
  const [loading, setLoading] = useState(true)
  const [feedback, setFeedback] = useState({ type: '', text: '' })

  // Create order modal/form state
  const [showOrderForm, setShowOrderForm] = useState(false)
  const [orderCustomer, setOrderCustomer] = useState('')
  const [orderPhone, setOrderPhone] = useState('')
  const [orderItem, setOrderItem] = useState('')
  const [orderAmount, setOrderAmount] = useState('')
  const [orderSaving, setOrderSaving] = useState(false)
  const [confirmDeleteId, setConfirmDeleteId] = useState(null)

  // Unmatched payment form
  const [paySender, setPaySender] = useState('')
  const [payRef, setPayRef] = useState('')
  const [payAmount, setPayAmount] = useState('')
  const [paySaving, setPaySaving] = useState(false)

  // Proposal form
  const [propClient, setPropClient] = useState('')
  const [propTitle, setPropTitle] = useState('')
  const [propAmount, setPropAmount] = useState('')
  const [propSaving, setPropSaving] = useState(false)

  // Payment setup form
  const [bankName, setBankName] = useState(business.bankName || '')
  const [accountName, setAccountName] = useState(business.accountName || '')
  const [accountNumber, setAccountNumber] = useState(business.accountNumber || '')
  const [paymentInstructions, setPaymentInstructions] = useState(business.paymentInstructions || '')
  const [storeSlug, setStoreSlug] = useState(business.storeSlug || '')
  const [storeBio, setStoreBio] = useState(business.storeBio || '')
  const [storePhone, setStorePhone] = useState(business.phone || '')
  const [storeActive, setStoreActive] = useState(Boolean(business.storeActive))
  const [setupSaving, setSetupSaving] = useState(false)

  useEffect(() => {
    setBankName(business.bankName || '')
    setAccountName(business.accountName || '')
    setAccountNumber(business.accountNumber || '')
    setPaymentInstructions(business.paymentInstructions || '')
    setStoreSlug(business.storeSlug || '')
    setStoreBio(business.storeBio || '')
    setStorePhone(business.phone || '')
    setStoreActive(Boolean(business.storeActive))
  }, [business])

  useEffect(() => {
    if (!user) return

    let done = 0
    const markDone = () => {
      done += 1
      if (done >= 5) setLoading(false)
    }

    const unsubs = [
      onSnapshot(
        query(collection(db, 'users', user.uid, 'orders'), orderBy('createdAt', 'desc')),
        (snap) => {
          setOrders(snap.docs.map((d) => ({ id: d.id, ...d.data() })))
          markDone()
        },
        markDone
      ),
      onSnapshot(
        query(collection(db, 'users', user.uid, 'unmatchedPayments'), orderBy('createdAt', 'desc')),
        (snap) => {
          setPayments(snap.docs.map((d) => ({ id: d.id, ...d.data() })))
          markDone()
        },
        markDone
      ),
      onSnapshot(
        query(collection(db, 'users', user.uid, 'catalog'), orderBy('createdAt', 'desc')),
        (snap) => {
          setCatalog(snap.docs.map((d) => ({ id: d.id, ...d.data() })))
          markDone()
        },
        markDone
      ),
      onSnapshot(
        query(collection(db, 'users', user.uid, 'proposals'), orderBy('createdAt', 'desc')),
        (snap) => {
          setProposals(snap.docs.map((d) => ({ id: d.id, ...d.data() })))
          markDone()
        },
        markDone
      ),
      onSnapshot(
        query(collection(db, 'users', user.uid, 'transactions'), orderBy('createdAt', 'desc')),
        (snap) => {
          setTransactions(snap.docs.map((d) => ({ id: d.id, ...d.data() })))
          markDone()
        },
        markDone
      ),
    ]

    return () => unsubs.forEach((u) => u())
  }, [user])

  const flash = (text, type = 'success') => {
    setFeedback({ type, text })
    window.setTimeout(() => setFeedback({ type: '', text: '' }), 3500)
  }

  // Order counts & filtered list
  const orderCounts = useMemo(() => {
    const counts = { 'Awaiting payment': 0, Paid: 0, Fulfilled: 0, Cancelled: 0, All: orders.length }
    for (const o of orders) {
      if (counts[o.status] !== undefined) counts[o.status] += 1
    }
    return counts
  }, [orders])

  const filteredOrders = useMemo(() => {
    const q = orderSearch.trim().toLowerCase()
    return orders.filter((o) => {
      if (orderFilter !== 'All' && o.status !== orderFilter) return false
      if (!q) return true
      return (
        String(o.code || '').toLowerCase().includes(q) ||
        String(o.customer || '').toLowerCase().includes(q) ||
        String(o.phone || '').toLowerCase().includes(q) ||
        String(o.item || '').toLowerCase().includes(q)
      )
    })
  }, [orders, orderFilter, orderSearch])

  const profitMetrics = useMemo(() => {
    const paidOrdersTotal = orders
      .filter((o) => o.status === 'Paid' || o.status === 'Fulfilled')
      .reduce((sum, o) => sum + Number(o.amount || 0), 0)
    const txIncome = transactions
      .filter((t) => t.type === 'Income')
      .reduce((sum, t) => sum + Number(t.amount || 0), 0)
    const txExpenses = transactions
      .filter((t) => t.type === 'Expense')
      .reduce((sum, t) => sum + Number(t.amount || 0), 0)
    const awaitingTotal = orders
      .filter((o) => o.status === 'Awaiting payment')
      .reduce((sum, o) => sum + Number(o.amount || 0), 0)
    const totalSales = paidOrdersTotal + txIncome
    const netProfit = totalSales - txExpenses
    const margin = totalSales > 0 ? Math.round((netProfit / totalSales) * 100) : 0
    return { paidOrdersTotal, txIncome, txExpenses, awaitingTotal, totalSales, netProfit, margin }
  }, [orders, transactions])

  // Handlers
  const handleAddOrder = async (e) => {
    e.preventDefault()
    const amt = Number(orderAmount)
    if (!orderCustomer.trim() || !orderItem.trim() || !amt || amt <= 0) return

    setOrderSaving(true)
    try {
      await addDoc(collection(db, 'users', user.uid, 'orders'), {
        code: 'ORD-' + Math.floor(1000 + Math.random() * 9000),
        customer: orderCustomer.trim(),
        phone: orderPhone.trim() || '—',
        item: orderItem.trim(),
        amount: amt,
        status: 'Awaiting payment',
        date: getTodayISO(),
        createdAt: serverTimestamp(),
      })
      setOrderCustomer('')
      setOrderPhone('')
      setOrderItem('')
      setOrderAmount('')
      setShowOrderForm(false)
      flash('Order created.')
    } catch (err) {
      console.error('Add order failed:', err)
      flash('Could not create order.', 'error')
    } finally {
      setOrderSaving(false)
    }
  }

  const handleOrderStatus = async (orderId, nextStatus) => {
    try {
      await updateDoc(doc(db, 'users', user.uid, 'orders', orderId), { status: nextStatus })
      flash(`Order marked as ${nextStatus}.`)
    } catch (err) {
      console.error('Order status update failed:', err)
      flash('Could not update order status.', 'error')
    }
  }

  const handleDeleteOrder = async (orderId) => {
    try {
      await deleteDoc(doc(db, 'users', user.uid, 'orders', orderId))
      setConfirmDeleteId(null)
      flash('Order deleted.')
    } catch (err) {
      console.error('Delete order failed:', err)
      flash('Could not delete order.', 'error')
    }
  }

  const handleAddUnmatched = async (e) => {
    e.preventDefault()
    const amt = Number(payAmount)
    if (!paySender.trim() || !amt || amt <= 0) return

    setPaySaving(true)
    try {
      await addDoc(collection(db, 'users', user.uid, 'unmatchedPayments'), {
        sender: paySender.trim(),
        reference: payRef.trim() || 'TRF-' + Math.floor(1000 + Math.random() * 9000),
        amount: amt,
        date: getTodayISO(),
        matched: false,
        createdAt: serverTimestamp(),
      })
      setPaySender('')
      setPayRef('')
      setPayAmount('')
      flash('Incoming transfer logged.')
    } catch (err) {
      console.error('Log payment error:', err)
      flash('Could not log transfer.', 'error')
    } finally {
      setPaySaving(false)
    }
  }

  const handleMatchPaymentToOrder = async (payment, orderId) => {
    if (!orderId) return
    try {
      await updateDoc(doc(db, 'users', user.uid, 'orders', orderId), { status: 'Paid' })
      await deleteDoc(doc(db, 'users', user.uid, 'unmatchedPayments', payment.id))
      flash('Transfer matched and order marked Paid!')
    } catch (err) {
      console.error('Match error:', err)
      flash('Could not match payment.', 'error')
    }
  }

  const handleSavePaymentSetup = async (e) => {
    e.preventDefault()
    setSetupSaving(true)
    try {
      await updateBusiness({
        bankName: bankName.trim(),
        accountName: accountName.trim(),
        accountNumber: accountNumber.trim(),
        paymentInstructions: paymentInstructions.trim(),
      })
      flash('Payment setup saved.')
    } catch (err) {
      console.error('Payment setup error:', err)
      flash('Could not save payment setup.', 'error')
    } finally {
      setSetupSaving(false)
    }
  }

  const handleSaveStorefront = async (e) => {
    e.preventDefault()
    setSetupSaving(true)
    try {
      const cleanSlug = storeSlug
        .trim()
        .toLowerCase()
        .replace(/[^a-z0-9-]+/g, '-')
        .replace(/^-|-$/g, '')
      await updateBusiness({
        storeSlug: cleanSlug,
        storeBio: storeBio.trim(),
        phone: storePhone.trim(),
        storeActive,
      })
      setStoreSlug(cleanSlug)
      flash('Storefront settings saved.')
    } catch (err) {
      console.error('Storefront error:', err)
      flash('Could not save storefront settings.', 'error')
    } finally {
      setSetupSaving(false)
    }
  }

  const handleAddProposal = async (e) => {
    e.preventDefault()
    const amt = Number(propAmount)
    if (!propClient.trim() || !propTitle.trim() || !amt || amt <= 0) return

    setPropSaving(true)
    try {
      await addDoc(collection(db, 'users', user.uid, 'proposals'), {
        client: propClient.trim(),
        title: propTitle.trim(),
        amount: amt,
        status: 'Draft',
        date: getTodayISO(),
        createdAt: serverTimestamp(),
      })
      setPropClient('')
      setPropTitle('')
      setPropAmount('')
      flash('Proposal saved.')
    } catch (err) {
      console.error('Proposal save error:', err)
      flash('Could not save proposal.', 'error')
    } finally {
      setPropSaving(false)
    }
  }

  const handleConvertProposalToInvoice = async (proposal) => {
    try {
      await addDoc(collection(db, 'users', user.uid, 'invoices'), {
        recordId: 'INV-' + Math.floor(1000 + Math.random() * 9000),
        client: proposal.client,
        description: proposal.title,
        amount: Number(proposal.amount),
        status: 'Pending',
        date: getTodayISO(),
        createdAt: serverTimestamp(),
      })
      await updateDoc(doc(db, 'users', user.uid, 'proposals', proposal.id), {
        status: 'Accepted',
      })
      flash('Proposal converted to a Pending Invoice!')
    } catch (err) {
      console.error('Convert proposal error:', err)
      flash('Could not convert proposal.', 'error')
    }
  }

  const topTabs = [
    { id: 'orders', label: 'Orders', Icon: IconBag },
    { id: 'catalog', label: 'Catalog', Icon: IconBox },
    { id: 'storefront', label: 'Storefront', Icon: IconStore, badge: !isStoreConfigured ? 'SET UP' : '' },
    { id: 'proposals', label: 'Proposals', Icon: IconProposal },
    { id: 'profit', label: 'Profit', Icon: IconProfit },
  ]

  if (loading) {
    return (
      <div className="flex items-center justify-center py-24">
        <div className="flex flex-col items-center gap-3">
          <div className="w-8 h-8 border-4 border-indigo-600 border-t-transparent rounded-full animate-spin" />
          <p className="text-sm text-slate-500 font-medium">Loading Sell hub...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-6 animate-fade-up">
      {/* Top Horizontal Pill Tabs */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1">
        {topTabs.map(({ id, label, Icon, badge }) => {
          const active = mainTab === id
          return (
            <button
              key={id}
              type="button"
              onClick={() => setMainTab(id)}
              className={`
                inline-flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold whitespace-nowrap transition-all border
                ${active
                  ? 'bg-indigo-600 text-white border-indigo-600 shadow-sm shadow-indigo-600/25'
                  : 'bg-white text-slate-600 border-slate-200 hover:border-slate-300 hover:text-slate-900'}
              `}
            >
              <Icon className="w-4 h-4" />
              <span>{label}</span>
              {badge && (
                <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded-md ${
                  active ? 'bg-amber-300 text-slate-900' : 'bg-amber-100 text-amber-800'
                }`}>
                  {badge}
                </span>
              )}
            </button>
          )
        })}
      </div>

      {/* Feedback Banner */}
      {feedback.text && (
        <div
          role="alert"
          className={`text-xs font-semibold px-4 py-2.5 rounded-xl border ${
            feedback.type === 'error'
              ? 'bg-rose-50 text-rose-700 border-rose-200'
              : 'bg-emerald-50 text-emerald-700 border-emerald-200'
          }`}
        >
          {feedback.text}
        </div>
      )}

      {/* ───────── ORDERS TAB ───────── */}
      {mainTab === 'orders' && (
        <div className="space-y-5">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">Orders</h2>
              <p className="text-sm text-slate-500 mt-1">
                Orders from your public page, paid by transfer into your own account.
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                setOrderSubTab('orders')
                setShowOrderForm((prev) => !prev)
              }}
              className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold rounded-xl shadow-sm transition"
            >
              {showOrderForm ? 'Close Form' : '+ New Order'}
            </button>
          </div>

          {/* Sub-tabs */}
          <div className="inline-flex bg-slate-100 p-1 rounded-xl">
            {[
              { id: 'orders', label: 'Orders' },
              { id: 'unmatched', label: `Unmatched payments${payments.length ? ` (${payments.length})` : ''}` },
              { id: 'payment', label: 'Payment setup' },
            ].map((sub) => (
              <button
                key={sub.id}
                type="button"
                onClick={() => setOrderSubTab(sub.id)}
                className={`px-3.5 py-1.5 rounded-lg text-xs sm:text-sm font-semibold transition whitespace-nowrap ${
                  orderSubTab === sub.id
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-500 hover:text-slate-800'
                }`}
              >
                {sub.label}
              </button>
            ))}
          </div>

          {/* Sub-tab: Orders */}
          {orderSubTab === 'orders' && (
            <div className="space-y-5">
              {/* Highlighted Setup Banner (hides only after payment setup is saved) */}
              {!isPaymentConfigured && (
                <div className="bg-indigo-50/80 border border-indigo-200/80 rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div>
                    <h3 className="text-sm font-bold text-slate-900">
                      Let customers order from your page
                    </h3>
                    <p className="text-xs sm:text-sm text-indigo-700 mt-0.5">
                      They pay into your bank account, and orders show up here with the payment matched for you.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setOrderSubTab('payment')}
                    className="px-5 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-sm font-bold shadow-sm transition self-start sm:self-auto shrink-0"
                  >
                    Set up ordering
                  </button>
                </div>
              )}

              {/* Create Order Form */}
              {showOrderForm && (
                <form
                  onSubmit={handleAddOrder}
                  className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs space-y-4 animate-fade-up"
                >
                  <h3 className="text-sm font-bold text-slate-900">Record Customer Order</h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                    <input
                      type="text"
                      value={orderCustomer}
                      onChange={(e) => setOrderCustomer(e.target.value)}
                      placeholder="Customer name"
                      required
                      className="p-2.5 rounded-xl bg-slate-50 border border-slate-200 text-sm focus:bg-white focus:outline-none focus:border-indigo-500"
                    />
                    <input
                      type="text"
                      value={orderPhone}
                      onChange={(e) => setOrderPhone(e.target.value)}
                      placeholder="Phone (optional)"
                      className="p-2.5 rounded-xl bg-slate-50 border border-slate-200 text-sm focus:bg-white focus:outline-none focus:border-indigo-500"
                    />
                    <input
                      type="text"
                      value={orderItem}
                      onChange={(e) => setOrderItem(e.target.value)}
                      placeholder="Product / service"
                      required
                      className="p-2.5 rounded-xl bg-slate-50 border border-slate-200 text-sm focus:bg-white focus:outline-none focus:border-indigo-500"
                    />
                    <input
                      type="number"
                      min="0.01"
                      step="0.01"
                      value={orderAmount}
                      onChange={(e) => setOrderAmount(e.target.value)}
                      placeholder={`Amount (${currencySymbol})`}
                      required
                      className="p-2.5 rounded-xl bg-slate-50 border border-slate-200 text-sm focus:bg-white focus:outline-none focus:border-indigo-500"
                    />
                  </div>
                  <div className="flex justify-end">
                    <button
                      type="submit"
                      disabled={orderSaving}
                      className="px-5 py-2 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-60 text-white rounded-xl text-sm font-semibold transition"
                    >
                      {orderSaving ? 'Saving...' : 'Create Order'}
                    </button>
                  </div>
                </form>
              )}

              {/* Status Pills + Search */}
              <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
                <div className="flex items-center gap-2 flex-wrap">
                  {[...ORDER_STATUSES, 'All'].map((st) => {
                    const active = orderFilter === st
                    return (
                      <button
                        key={st}
                        type="button"
                        onClick={() => setOrderFilter(st)}
                        className={`px-3.5 py-2 rounded-xl text-xs font-bold border transition inline-flex items-center gap-1.5 ${
                          active
                            ? 'bg-slate-900 text-white border-slate-900 shadow-xs'
                            : 'bg-white text-slate-600 border-slate-200 hover:border-slate-300'
                        }`}
                      >
                        <span>{st}</span>
                        <span className={active ? 'text-slate-300' : 'text-slate-400'}>
                          {orderCounts[st]}
                        </span>
                      </button>
                    )
                  })}
                </div>

                <div className="relative lg:w-64">
                  <IconSearch className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={orderSearch}
                    onChange={(e) => setOrderSearch(e.target.value)}
                    placeholder="Code, name or phone..."
                    className="w-full pl-9 pr-3 py-2 rounded-xl bg-white border border-slate-200 text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:border-indigo-500"
                  />
                </div>
              </div>

              {/* Orders Table / Empty State */}
              <div className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-6 shadow-xs overflow-x-auto">
                {filteredOrders.length === 0 ? (
                  <div className="py-12 text-center">
                    <div className="w-12 h-12 rounded-2xl bg-indigo-50 text-indigo-600 flex items-center justify-center mx-auto mb-3">
                      <IconBag className="w-6 h-6" />
                    </div>
                    <p className="text-sm font-bold text-slate-800">
                      No orders in "{orderFilter}" yet
                    </p>
                    <p className="text-xs text-slate-400 mt-1 max-w-sm mx-auto">
                      Click <strong>+ New Order</strong> to record a customer order or configure bank transfer details so buyers know where to pay.
                    </p>
                  </div>
                ) : (
                  <table className="w-full text-left text-sm min-w-[640px]">
                    <thead>
                      <tr className="border-b border-slate-100 text-[11px] uppercase tracking-wider text-slate-400">
                        <th className="pb-3 font-semibold">Code</th>
                        <th className="pb-3 font-semibold">Customer</th>
                        <th className="pb-3 font-semibold">Item</th>
                        <th className="pb-3 font-semibold hidden md:table-cell">Date</th>
                        <th className="pb-3 font-semibold text-right">Amount</th>
                        <th className="pb-3 font-semibold">Status</th>
                        <th className="pb-3 font-semibold text-right">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-50">
                      {filteredOrders.map((order) => (
                        <tr key={order.id} className="hover:bg-slate-50/80 transition">
                          <td className="py-3 font-mono text-xs text-slate-500">{order.code}</td>
                          <td className="py-3">
                            <p className="font-semibold text-slate-900">{order.customer}</p>
                            <p className="text-xs text-slate-400">{order.phone}</p>
                          </td>
                          <td className="py-3 text-slate-700">{order.item}</td>
                          <td className="py-3 text-xs text-slate-500 hidden md:table-cell">
                            {formatDate(order.date)}
                          </td>
                          <td className="py-3 text-right font-bold text-slate-900">
                            {formatMoney(order.amount)}
                          </td>
                          <td className="py-3">
                            <select
                              value={order.status}
                              onChange={(e) => handleOrderStatus(order.id, e.target.value)}
                              className={`text-xs font-semibold px-2 py-1 rounded-full border cursor-pointer focus:outline-none ${
                                STATUS_BADGE[order.status] || STATUS_BADGE['Awaiting payment']
                              }`}
                            >
                              {ORDER_STATUSES.map((st) => (
                                <option key={st} value={st}>{st}</option>
                              ))}
                            </select>
                          </td>
                          <td className="py-3 text-right whitespace-nowrap">
                            {confirmDeleteId === order.id ? (
                              <div className="inline-flex items-center gap-1">
                                <button
                                  type="button"
                                  onClick={() => handleDeleteOrder(order.id)}
                                  className="text-[11px] font-semibold bg-rose-600 text-white px-2.5 py-1 rounded-lg"
                                >
                                  Confirm
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setConfirmDeleteId(null)}
                                  className="text-[11px] text-slate-500 px-1.5 py-1"
                                >
                                  Cancel
                                </button>
                              </div>
                            ) : (
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteId(order.id)}
                                className="text-xs font-medium text-rose-500 hover:bg-rose-50 px-2.5 py-1 rounded-lg"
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
          )}

          {/* Sub-tab: Unmatched payments */}
          {orderSubTab === 'unmatched' && (
            <div className="space-y-5">
              <form
                onSubmit={handleAddUnmatched}
                className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs space-y-4"
              >
                <div>
                  <h3 className="text-sm font-bold text-slate-900">Log Incoming Bank Transfer</h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Record transfers that arrived in your account and match them to awaiting orders.
                  </p>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <input
                    type="text"
                    value={paySender}
                    onChange={(e) => setPaySender(e.target.value)}
                    placeholder="Sender name"
                    required
                    className="p-2.5 rounded-xl bg-slate-50 border border-slate-200 text-sm focus:bg-white focus:outline-none focus:border-indigo-500"
                  />
                  <input
                    type="text"
                    value={payRef}
                    onChange={(e) => setPayRef(e.target.value)}
                    placeholder="Transfer reference (optional)"
                    className="p-2.5 rounded-xl bg-slate-50 border border-slate-200 text-sm focus:bg-white focus:outline-none focus:border-indigo-500"
                  />
                  <input
                    type="number"
                    min="0.01"
                    step="0.01"
                    value={payAmount}
                    onChange={(e) => setPayAmount(e.target.value)}
                    placeholder={`Amount (${currencySymbol})`}
                    required
                    className="p-2.5 rounded-xl bg-slate-50 border border-slate-200 text-sm focus:bg-white focus:outline-none focus:border-indigo-500"
                  />
                </div>
                <div className="flex justify-end">
                  <button
                    type="submit"
                    disabled={paySaving}
                    className="px-5 py-2 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-60 text-white rounded-xl text-sm font-semibold"
                  >
                    {paySaving ? 'Saving...' : '+ Log Transfer'}
                  </button>
                </div>
              </form>

              <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs">
                {payments.length === 0 ? (
                  <p className="text-center text-sm text-slate-400 py-8">
                    No unmatched bank transfers right now.
                  </p>
                ) : (
                  <div className="divide-y divide-slate-100">
                    {payments.map((p) => (
                      <div key={p.id} className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                        <div>
                          <p className="text-sm font-bold text-slate-900">{p.sender}</p>
                          <p className="text-xs text-slate-400 font-mono">
                            {p.reference} · {formatDate(p.date)}
                          </p>
                        </div>
                        <div className="flex items-center gap-3">
                          <span className="text-sm font-extrabold text-emerald-600">
                            {formatMoney(p.amount)}
                          </span>
                          <select
                            defaultValue=""
                            onChange={(e) => handleMatchPaymentToOrder(p, e.target.value)}
                            className="text-xs font-semibold bg-indigo-50 text-indigo-700 border border-indigo-200 rounded-lg px-2.5 py-1.5 cursor-pointer"
                          >
                            <option value="">Match to order...</option>
                            {orders
                              .filter((o) => o.status === 'Awaiting payment')
                              .map((o) => (
                                <option key={o.id} value={o.id}>
                                  {o.code} — {o.customer} ({formatMoney(o.amount)})
                                </option>
                              ))}
                          </select>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Sub-tab: Payment setup */}
          {orderSubTab === 'payment' && (
            <form
              onSubmit={handleSavePaymentSetup}
              className="bg-white border border-slate-200 rounded-2xl p-6 shadow-xs space-y-4 max-w-2xl"
            >
              <div>
                <h3 className="text-base font-bold text-slate-900">Bank Transfer Payment Setup</h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Customers pay directly into your account. Save your bank details to activate ordering.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Bank Name</label>
                  <input
                    type="text"
                    value={bankName}
                    onChange={(e) => setBankName(e.target.value)}
                    placeholder="e.g. GTBank / Access / Chase"
                    required
                    className="w-full p-2.5 rounded-xl bg-slate-50 border border-slate-200 text-sm focus:bg-white focus:outline-none focus:border-indigo-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Account Number</label>
                  <input
                    type="text"
                    value={accountNumber}
                    onChange={(e) => setAccountNumber(e.target.value)}
                    placeholder="0123456789"
                    required
                    className="w-full p-2.5 rounded-xl bg-slate-50 border border-slate-200 text-sm font-mono focus:bg-white focus:outline-none focus:border-indigo-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Account Name</label>
                <input
                  type="text"
                  value={accountName}
                  onChange={(e) => setAccountName(e.target.value)}
                  placeholder="Business or owner account name"
                  required
                  className="w-full p-2.5 rounded-xl bg-slate-50 border border-slate-200 text-sm focus:bg-white focus:outline-none focus:border-indigo-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Instructions for buyers (optional)
                </label>
                <textarea
                  rows={3}
                  value={paymentInstructions}
                  onChange={(e) => setPaymentInstructions(e.target.value)}
                  placeholder="e.g. Include your order code in the transfer narration."
                  className="w-full p-2.5 rounded-xl bg-slate-50 border border-slate-200 text-sm focus:bg-white focus:outline-none focus:border-indigo-500"
                />
              </div>

              <div className="flex items-center justify-between pt-2">
                <span className={`text-xs font-semibold ${isPaymentConfigured ? 'text-emerald-600' : 'text-amber-600'}`}>
                  {isPaymentConfigured ? '✓ Ordering details active' : 'Not yet configured'}
                </span>
                <button
                  type="submit"
                  disabled={setupSaving}
                  className="px-6 py-2.5 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-60 text-white rounded-xl text-sm font-bold shadow-sm"
                >
                  {setupSaving ? 'Saving...' : 'Save Payment Details'}
                </button>
              </div>
            </form>
          )}
        </div>
      )}

      {/* ───────── CATALOG TAB ───────── */}
      {mainTab === 'catalog' && (
        <div className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-2xl font-extrabold text-slate-900">Catalog</h2>
              <p className="text-sm text-slate-500">Products and services available for orders and invoices</p>
            </div>
            <Link
              to="/catalog"
              className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-sm font-semibold"
            >
              Manage Full Catalog →
            </Link>
          </div>

          {catalog.length === 0 ? (
            <div className="bg-white border border-slate-200 rounded-2xl p-10 text-center">
              <p className="text-sm font-bold text-slate-800">Your catalog is empty</p>
              <p className="text-xs text-slate-400 mt-1 mb-4">Add items in Catalog to sell them quickly here.</p>
              <Link
                to="/catalog"
                className="inline-block px-4 py-2 bg-indigo-600 text-white rounded-xl text-xs font-semibold"
              >
                + Add First Item
              </Link>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {catalog.map((item) => (
                <div key={item.id} className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs hover:shadow-md transition">
                  <span className="text-[11px] font-semibold bg-indigo-50 text-indigo-700 px-2 py-0.5 rounded-md">
                    {item.category}
                  </span>
                  <h3 className="font-bold text-slate-900 mt-2.5">{item.name}</h3>
                  <p className="text-xl font-extrabold text-indigo-600 mt-1">
                    {formatMoney(item.price)}
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setMainTab('orders')
                      setOrderSubTab('orders')
                      setOrderItem(item.name)
                      setOrderAmount(String(item.price))
                      setShowOrderForm(true)
                    }}
                    className="mt-4 w-full py-2 rounded-xl bg-slate-900 hover:bg-indigo-600 text-white text-xs font-semibold transition"
                  >
                    Create Order for This
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* ───────── STOREFRONT TAB ───────── */}
      {mainTab === 'storefront' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <form
            onSubmit={handleSaveStorefront}
            className="lg:col-span-2 bg-white border border-slate-200 rounded-2xl p-6 shadow-xs space-y-4"
          >
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-xl font-extrabold text-slate-900">Storefront Setup</h2>
                <p className="text-xs text-slate-500 mt-0.5">Configure your public order page identity and contact details.</p>
              </div>
              <label className="inline-flex items-center gap-2 text-xs font-bold text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={storeActive}
                  onChange={(e) => setStoreActive(e.target.checked)}
                  className="rounded accent-indigo-600 w-4 h-4"
                />
                <span>{storeActive ? 'Open' : 'Paused'}</span>
              </label>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Store URL Handle</label>
              <div className="flex items-center rounded-xl border border-slate-200 bg-slate-50 overflow-hidden focus-within:border-indigo-500 focus-within:bg-white">
                <span className="px-3 text-xs text-slate-400 font-mono">zayvoo.app/</span>
                <input
                  type="text"
                  value={storeSlug}
                  onChange={(e) => setStoreSlug(e.target.value)}
                  placeholder="my-shop"
                  required
                  className="flex-1 p-2.5 text-sm bg-transparent focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">WhatsApp / Contact Phone</label>
              <input
                type="text"
                value={storePhone}
                onChange={(e) => setStorePhone(e.target.value)}
                placeholder="+234 800 000 0000"
                className="w-full p-2.5 rounded-xl bg-slate-50 border border-slate-200 text-sm focus:bg-white focus:outline-none focus:border-indigo-500"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Short Business Bio</label>
              <textarea
                rows={3}
                value={storeBio}
                onChange={(e) => setStoreBio(e.target.value)}
                placeholder="Tell customers what you sell and how fast you deliver."
                className="w-full p-2.5 rounded-xl bg-slate-50 border border-slate-200 text-sm focus:bg-white focus:outline-none focus:border-indigo-500"
              />
            </div>

            <div className="flex justify-end pt-2">
              <button
                type="submit"
                disabled={setupSaving}
                className="px-6 py-2.5 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-60 text-white rounded-xl text-sm font-bold shadow-sm"
              >
                {setupSaving ? 'Saving...' : 'Save Storefront'}
              </button>
            </div>
          </form>

          {/* Storefront Card Preview */}
          <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-xs flex flex-col justify-between">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-4">
                Live Preview
              </p>
              <div className="flex items-center gap-3 mb-4">
                {business.logoUrl ? (
                  <img src={business.logoUrl} alt={business.businessName} className="w-12 h-12 rounded-xl object-cover border border-slate-200" />
                ) : (
                  <div className="w-12 h-12 rounded-xl bg-indigo-600 text-white font-bold text-lg flex items-center justify-center">
                    {(business.businessName || 'Z').charAt(0).toUpperCase()}
                  </div>
                )}
                <div>
                  <h3 className="font-extrabold text-slate-900">{business.businessName || 'ZAYVOO'}</h3>
                  <p className="text-xs text-slate-400 font-mono">
                    zayvoo.app/{storeSlug || 'your-store'}
                  </p>
                </div>
              </div>
              <p className="text-xs text-slate-600 leading-relaxed">
                {storeBio || 'Your business description will appear here for customers.'}
              </p>
            </div>
            <div className="mt-6 pt-4 border-t border-slate-100 flex items-center justify-between text-xs">
              <span className="text-slate-500">{catalog.length} listed items</span>
              <span className={`font-bold ${storeActive ? 'text-emerald-600' : 'text-amber-600'}`}>
                {storeActive ? '● Open' : '● Paused'}
              </span>
            </div>
          </div>
        </div>
      )}

      {/* ───────── PROPOSALS TAB ───────── */}
      {mainTab === 'proposals' && (
        <div className="space-y-5">
          <div>
            <h2 className="text-2xl font-extrabold text-slate-900">Proposals</h2>
            <p className="text-sm text-slate-500">Draft quotes for clients and convert accepted proposals into Invoices in one click.</p>
          </div>

          <form
            onSubmit={handleAddProposal}
            className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs space-y-4"
          >
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <input
                type="text"
                value={propClient}
                onChange={(e) => setPropClient(e.target.value)}
                placeholder="Client name"
                required
                className="p-2.5 rounded-xl bg-slate-50 border border-slate-200 text-sm focus:bg-white focus:outline-none focus:border-indigo-500"
              />
              <input
                type="text"
                value={propTitle}
                onChange={(e) => setPropTitle(e.target.value)}
                placeholder="Proposal title / scope"
                required
                className="p-2.5 rounded-xl bg-slate-50 border border-slate-200 text-sm focus:bg-white focus:outline-none focus:border-indigo-500"
              />
              <input
                type="number"
                min="0.01"
                step="0.01"
                value={propAmount}
                onChange={(e) => setPropAmount(e.target.value)}
                placeholder={`Quote amount (${currencySymbol})`}
                required
                className="p-2.5 rounded-xl bg-slate-50 border border-slate-200 text-sm focus:bg-white focus:outline-none focus:border-indigo-500"
              />
            </div>
            <div className="flex justify-end">
              <button
                type="submit"
                disabled={propSaving}
                className="px-5 py-2 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-60 text-white rounded-xl text-sm font-semibold"
              >
                {propSaving ? 'Saving...' : '+ New Proposal'}
              </button>
            </div>
          </form>

          <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs overflow-x-auto">
            {proposals.length === 0 ? (
              <p className="text-center text-sm text-slate-400 py-8">No proposals drafted yet.</p>
            ) : (
              <div className="divide-y divide-slate-100">
                {proposals.map((prop) => (
                  <div key={prop.id} className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div>
                      <p className="font-bold text-slate-900 text-sm">{prop.title}</p>
                      <p className="text-xs text-slate-500">{prop.client} · {formatDate(prop.date)}</p>
                    </div>
                    <div className="flex items-center gap-3 flex-wrap">
                      <span className="font-extrabold text-slate-900 text-sm">
                        {formatMoney(prop.amount)}
                      </span>
                      <span className={`text-xs font-semibold px-2.5 py-0.5 rounded-full border ${
                        PROPOSAL_STATUS_BADGE[prop.status] || PROPOSAL_STATUS_BADGE.Draft
                      }`}>
                        {prop.status}
                      </span>
                      {prop.status !== 'Accepted' && (
                        <button
                          type="button"
                          onClick={() => handleConvertProposalToInvoice(prop)}
                          className="text-xs font-semibold bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200 px-3 py-1 rounded-lg transition"
                        >
                          Convert to Invoice
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* ───────── PROFIT TAB ───────── */}
      {mainTab === 'profit' && (
        <div className="space-y-5">
          <div>
            <h2 className="text-2xl font-extrabold text-slate-900">Sell Profit Summary</h2>
            <p className="text-sm text-slate-500">Live earnings combining paid orders, recorded income, and expenses.</p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <StatCard
              title="Paid Orders"
              value={formatMoney(profitMetrics.paidOrdersTotal)}
              subtitle={`${formatMoney(profitMetrics.awaitingTotal)} awaiting payment`}
              color="text-indigo-600"
            />
            <StatCard
              title="Total Gross Sales"
              value={formatMoney(profitMetrics.totalSales)}
              subtitle="Orders + Income entries"
              color="text-emerald-600"
            />
            <StatCard
              title="Total Expenses"
              value={formatMoney(profitMetrics.txExpenses)}
              subtitle="From Transactions"
              color="text-rose-600"
            />
            <StatCard
              title="Net Profit"
              value={formatMoney(profitMetrics.netProfit)}
              subtitle={profitMetrics.totalSales > 0 ? `${profitMetrics.margin}% margin` : 'No sales yet'}
              color={profitMetrics.netProfit >= 0 ? 'text-slate-900' : 'text-rose-600'}
            />
          </div>
        </div>
      )}
    </div>
  )
}

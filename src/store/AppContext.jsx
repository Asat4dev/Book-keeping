import { createContext, useContext, useState, useEffect, useCallback } from 'react'
import { onAuthStateChanged } from 'firebase/auth'
import { doc, onSnapshot, setDoc, collection, query, where } from 'firebase/firestore'
import { auth, db } from '../../firebase'
import { CURRENCIES, formatCurrency, getCurrencySymbol } from '../utils/helpers'

const AppContext = createContext(null)

const CURRENCY_STORAGE_KEY = 'zayvoo_currency'

const DEFAULT_BUSINESS = {
  businessName: 'ZAYVOO',
  roleLabel: 'Admin',
  logoUrl: '',
  phone: '',
  storeSlug: '',
  storeBio: '',
  storeActive: false,
  bankName: '',
  accountName: '',
  accountNumber: '',
  paymentInstructions: '',
}

export function AppProvider({ children }) {
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(true)
  const [business, setBusiness] = useState(DEFAULT_BUSINESS)
  const [alerts, setAlerts] = useState({ pendingInvoices: 0, awaitingOrders: 0 })
  const [currency, setCurrencyState] = useState(() => {
    try {
      const saved = localStorage.getItem(CURRENCY_STORAGE_KEY)
      return saved && CURRENCIES[saved] ? saved : 'USD'
    } catch {
      return 'USD'
    }
  })

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser)
      if (!currentUser) {
        setBusiness(DEFAULT_BUSINESS)
        setAlerts({ pendingInvoices: 0, awaitingOrders: 0 })
      }
      setLoading(false)
    })
    return () => unsubscribe()
  }, [])

  // Subscribe to business settings & badge counts when signed in
  useEffect(() => {
    if (!user) return

    const settingsRef = doc(db, 'users', user.uid, 'settings', 'store')
    const unsubSettings = onSnapshot(
      settingsRef,
      (snap) => {
        if (snap.exists()) {
          setBusiness({ ...DEFAULT_BUSINESS, ...snap.data() })
        } else {
          setBusiness(DEFAULT_BUSINESS)
        }
      },
      (err) => console.error('Settings listener error:', err)
    )

    const unsubInv = onSnapshot(
      query(collection(db, 'users', user.uid, 'invoices'), where('status', '==', 'Pending')),
      (snap) => setAlerts((prev) => ({ ...prev, pendingInvoices: snap.size })),
      () => {}
    )

    const unsubOrders = onSnapshot(
      query(collection(db, 'users', user.uid, 'orders'), where('status', '==', 'Awaiting payment')),
      (snap) => setAlerts((prev) => ({ ...prev, awaitingOrders: snap.size })),
      () => {}
    )

    return () => {
      unsubSettings()
      unsubInv()
      unsubOrders()
    }
  }, [user])

  const updateBusiness = useCallback(
    async (partial) => {
      if (!user) return
      const next = { ...business, ...partial }
      setBusiness(next)
      await setDoc(doc(db, 'users', user.uid, 'settings', 'store'), next, { merge: true })
    },
    [user, business]
  )

  const setCurrency = useCallback((code) => {
    if (!CURRENCIES[code]) return
    setCurrencyState(code)
    try {
      localStorage.setItem(CURRENCY_STORAGE_KEY, code)
    } catch {
      // Ignore storage errors (e.g. private browsing)
    }
  }, [])

  const formatMoney = useCallback(
    (amount, options) => formatCurrency(amount, currency, options),
    [currency]
  )

  const currencySymbol = getCurrencySymbol(currency)
  const isPaymentConfigured = Boolean(
    business.bankName?.trim() && business.accountNumber?.trim() && business.accountName?.trim()
  )
  const isStoreConfigured = Boolean(business.storeSlug?.trim() && isPaymentConfigured)

  return (
    <AppContext.Provider
      value={{
        user,
        loading,
        business,
        updateBusiness,
        isPaymentConfigured,
        isStoreConfigured,
        alerts,
        currency,
        setCurrency,
        currencySymbol,
        formatMoney,
      }}
    >
      {children}
    </AppContext.Provider>
  )
}

export function useAppContext() {
  return useContext(AppContext)
}

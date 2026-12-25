import { createContext, useContext, useState, useEffect, useCallback } from 'react'
import { onAuthStateChanged } from 'firebase/auth'
import { auth } from '../../firebase'
import { CURRENCIES, formatCurrency, getCurrencySymbol } from '../utils/helpers'

const AppContext = createContext(null)

const CURRENCY_STORAGE_KEY = 'zayvoo_currency'

export function AppProvider({ children }) {
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(true)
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
      setLoading(false)
    })
    return () => unsubscribe()
  }, [])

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

  return (
    <AppContext.Provider
      value={{
        user,
        loading,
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

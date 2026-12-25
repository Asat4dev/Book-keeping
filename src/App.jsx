import { Routes, Route, Navigate } from 'react-router-dom'
import { AppProvider, useAppContext } from './store/AppContext'

// Public Auth Pages
import Landing from './pages/Landing'
import Login from './pages/Login'
import Signup from './pages/Signup'

// Layout with Sidebar and Header
import Layout from './components/Layout'

// Main App Pages
import Dashboard from './pages/Dashboard'
import Transactions from './pages/Transactions'
import Clients from './pages/Clients'
import Invoices from './pages/Invoices'
import Receipts from './pages/Receipts'
import Catalog from './pages/Catalog'
import Sell from './pages/Sell'
import Finance from './pages/Finance'
import Settings from './pages/Settings'

function LoadingScreen() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-[#f8f9fc]">
      <div className="flex flex-col items-center gap-3">
        <div className="w-8 h-8 border-4 border-indigo-600 border-t-transparent rounded-full animate-spin" />
        <p className="text-sm text-slate-500 font-medium">Loading...</p>
      </div>
    </div>
  )
}

function AppRoutes() {
  const { user, loading } = useAppContext()

  if (loading) return <LoadingScreen />

  return (
    <Routes>
      {/* Public Pages */}
      <Route
        path="/"
        element={user ? <Navigate to="/dashboard" replace /> : <Landing />}
      />
      <Route
        path="/login"
        element={user ? <Navigate to="/dashboard" replace /> : <Login />}
      />
      <Route
        path="/signup"
        element={user ? <Navigate to="/dashboard" replace /> : <Signup />}
      />

      {/* App Pages inside Layout (Protected) */}
      <Route
        element={user ? <Layout /> : <Navigate to="/login" replace />}
      >
        <Route path="/dashboard" element={<Dashboard />} />
        <Route path="/transactions" element={<Transactions />} />
        <Route path="/clients" element={<Clients />} />
        <Route path="/invoices" element={<Invoices />} />
        <Route path="/receipts" element={<Receipts />} />
        <Route path="/catalog" element={<Catalog />} />
        <Route path="/sell" element={<Sell />} />
        <Route path="/finance" element={<Finance />} />
        <Route path="/settings" element={<Settings />} />
      </Route>

      {/* Redirect any other link */}
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}

export default function App() {
  return (
    <AppProvider>
      <AppRoutes />
    </AppProvider>
  )
}

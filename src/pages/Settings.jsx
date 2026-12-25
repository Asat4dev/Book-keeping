import React, { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { updateProfile } from 'firebase/auth'
import { auth } from '../../firebase'
import { useAppContext } from '../store/AppContext'
import { CURRENCIES } from '../utils/helpers'

export default function Settings() {
  const { user, business, updateBusiness, currency, setCurrency, isPaymentConfigured } = useAppContext()

  const [displayName, setDisplayName] = useState(user?.displayName || '')
  const [businessName, setBusinessName] = useState(business.businessName || 'ZAYVOO')
  const [roleLabel, setRoleLabel] = useState(business.roleLabel || 'Admin')
  const [logoUrl, setLogoUrl] = useState(business.logoUrl || '')
  const [phone, setPhone] = useState(business.phone || '')
  const [saving, setSaving] = useState(false)
  const [feedback, setFeedback] = useState({ type: '', text: '' })

  useEffect(() => {
    setDisplayName(user?.displayName || '')
  }, [user])

  useEffect(() => {
    setBusinessName(business.businessName || 'ZAYVOO')
    setRoleLabel(business.roleLabel || 'Admin')
    setLogoUrl(business.logoUrl || '')
    setPhone(business.phone || '')
  }, [business])

  const handleLogoFile = (e) => {
    const file = e.target.files?.[0]
    if (!file) return
    if (file.size > 400_000) {
      setFeedback({ type: 'error', text: 'Please choose an image smaller than 400 KB.' })
      return
    }
    const reader = new FileReader()
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setLogoUrl(reader.result)
        setFeedback({ type: 'success', text: 'Logo preview loaded. Click Save Changes to apply.' })
      }
    }
    reader.readAsDataURL(file)
  }

  const handleSave = async (e) => {
    e.preventDefault()
    setSaving(true)
    setFeedback({ type: '', text: '' })

    try {
      if (auth.currentUser && displayName.trim() !== (user?.displayName || '')) {
        await updateProfile(auth.currentUser, { displayName: displayName.trim() })
      }
      await updateBusiness({
        businessName: businessName.trim() || 'ZAYVOO',
        roleLabel: roleLabel.trim() || 'Admin',
        logoUrl: logoUrl.trim(),
        phone: phone.trim(),
      })
      setFeedback({ type: 'success', text: 'Settings saved successfully!' })
    } catch (err) {
      console.error('Save settings error:', err)
      setFeedback({ type: 'error', text: 'Could not save settings. Please try again.' })
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="space-y-6 max-w-3xl animate-fade-up">
      <div>
        <h2 className="text-2xl font-extrabold text-slate-900">Settings</h2>
        <p className="text-sm text-slate-500">Manage your business logo, display name, currency, and profile.</p>
      </div>

      {feedback.text && (
        <p
          role="alert"
          className={`text-xs font-semibold px-4 py-2.5 rounded-xl border ${
            feedback.type === 'error'
              ? 'bg-rose-50 text-rose-700 border-rose-200'
              : 'bg-emerald-50 text-emerald-700 border-emerald-200'
          }`}
        >
          {feedback.text}
        </p>
      )}

      <form onSubmit={handleSave} className="bg-white border border-slate-200 rounded-2xl p-6 shadow-xs space-y-6">
        {/* Branding & Logo */}
        <div>
          <h3 className="text-sm font-bold text-slate-900 mb-3">Business Logo & Branding</h3>
          <div className="flex flex-col sm:flex-row sm:items-center gap-4">
            {logoUrl ? (
              <img
                src={logoUrl}
                alt="Business logo"
                className="w-16 h-16 rounded-2xl object-cover border border-slate-200 shrink-0"
              />
            ) : (
              <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-indigo-500 to-violet-600 text-white font-bold text-2xl flex items-center justify-center shrink-0">
                {(businessName || 'Z').charAt(0).toUpperCase()}
              </div>
            )}

            <div className="flex-1 space-y-2">
              <div className="flex flex-wrap items-center gap-2">
                <label className="px-3.5 py-2 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200 rounded-xl text-xs font-semibold cursor-pointer transition">
                  Upload Logo Image
                  <input type="file" accept="image/*" onChange={handleLogoFile} className="hidden" />
                </label>
                {logoUrl && (
                  <button
                    type="button"
                    onClick={() => setLogoUrl('')}
                    className="px-3 py-2 text-xs font-semibold text-rose-600 hover:bg-rose-50 rounded-xl transition"
                  >
                    Remove Logo
                  </button>
                )}
              </div>
              <p className="text-[11px] text-slate-400">PNG, JPG, or SVG under 400 KB — shown in sidebar and storefront.</p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mt-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Business Name</label>
              <input
                type="text"
                value={businessName}
                onChange={(e) => setBusinessName(e.target.value)}
                placeholder="ZAYVOO"
                className="w-full p-2.5 rounded-xl bg-slate-50 border border-slate-200 text-sm focus:bg-white focus:outline-none focus:border-indigo-500"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Business Phone</label>
              <input
                type="text"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+234 800 000 0000"
                className="w-full p-2.5 rounded-xl bg-slate-50 border border-slate-200 text-sm focus:bg-white focus:outline-none focus:border-indigo-500"
              />
            </div>
          </div>
        </div>

        <hr className="border-slate-100" />

        {/* Profile */}
        <div>
          <h3 className="text-sm font-bold text-slate-900 mb-3">Account Profile</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Your Display Name</label>
              <input
                type="text"
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                placeholder="Your name"
                className="w-full p-2.5 rounded-xl bg-slate-50 border border-slate-200 text-sm focus:bg-white focus:outline-none focus:border-indigo-500"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Role Label</label>
              <input
                type="text"
                value={roleLabel}
                onChange={(e) => setRoleLabel(e.target.value)}
                placeholder="Admin / Owner"
                className="w-full p-2.5 rounded-xl bg-slate-50 border border-slate-200 text-sm focus:bg-white focus:outline-none focus:border-indigo-500"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-slate-700 mb-1">Email Address</label>
              <input
                type="email"
                value={user?.email || ''}
                disabled
                className="w-full p-2.5 rounded-xl bg-slate-100 border border-slate-200 text-sm text-slate-500"
              />
            </div>
          </div>
        </div>

        <hr className="border-slate-100" />

        {/* Default Currency */}
        <div>
          <h3 className="text-sm font-bold text-slate-900 mb-3">Default Currency</h3>
          <select
            value={currency}
            onChange={(e) => setCurrency(e.target.value)}
            className="sm:w-56 p-2.5 rounded-xl bg-slate-50 border border-slate-200 text-sm font-semibold text-slate-800 focus:bg-white focus:outline-none focus:border-indigo-500 cursor-pointer"
          >
            {Object.values(CURRENCIES).map((c) => (
              <option key={c.code} value={c.code}>
                {c.label}
              </option>
            ))}
          </select>
        </div>

        <div className="flex justify-end pt-2">
          <button
            type="submit"
            disabled={saving}
            className="px-6 py-2.5 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-60 text-white rounded-xl text-sm font-bold shadow-sm transition"
          >
            {saving ? 'Saving...' : 'Save Changes'}
          </button>
        </div>
      </form>

      {/* Payment shortcut card */}
      <div className="bg-indigo-50/70 border border-indigo-200/80 rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h3 className="text-sm font-bold text-slate-900">Bank Transfer & Ordering</h3>
          <p className="text-xs text-indigo-700 mt-0.5">
            {isPaymentConfigured
              ? `Configured: ${business.bankName} — ${business.accountNumber}`
              : 'Add your bank account details so customers can pay for orders.'}
          </p>
        </div>
        <Link
          to="/sell"
          className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold self-start sm:self-auto"
        >
          Open Sell Setup →
        </Link>
      </div>
    </div>
  )
}

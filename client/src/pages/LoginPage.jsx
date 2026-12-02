import { useState } from 'react'
import { ArrowRight, LockKeyhole, School } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../auth/AuthContext.jsx'

export default function LoginPage() {
  const { login } = useAuth()
  const navigate = useNavigate()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  async function submit(event) {
    event.preventDefault()
    setError('')
    setSubmitting(true)
    try {
      await login(email, password)
      navigate('/dashboard')
    } catch (loginError) {
      setError(loginError.message)
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <main className="grid min-h-screen bg-white lg:grid-cols-[1.05fr_.95fr]">
      <section className="relative hidden overflow-hidden bg-[#222a5c] p-12 text-white lg:flex lg:flex-col lg:justify-between">
        <div className="absolute -right-36 -top-32 h-[520px] w-[520px] rounded-full border border-white/10" />
        <div className="absolute -right-14 -top-10 h-[330px] w-[330px] rounded-full border border-white/10" />
        <div className="relative flex items-center gap-3"><div className="grid h-11 w-11 place-items-center rounded-xl bg-white/15"><School size={22} /></div><span className="text-lg font-bold">CampusDesk</span></div>
        <div className="relative max-w-xl pb-16">
          <p className="mb-4 text-xs font-bold uppercase tracking-[.2em] text-indigo-200">One campus, one clear view</p>
          <h1 className="text-5xl font-bold leading-[1.08] tracking-tight">Make every campus day count.</h1>
          <p className="mt-6 max-w-md text-base leading-7 text-indigo-100/80">Manage academic records, attendance, and results in one secure workspace built for your whole campus.</p>
        </div>
        <p className="relative text-xs text-indigo-200/70">Secure access for administrators, faculty, and students.</p>
      </section>
      <section className="grid place-items-center px-5 py-12">
        <div className="w-full max-w-[420px]">
          <div className="mb-10 flex items-center gap-3 lg:hidden"><div className="grid h-10 w-10 place-items-center rounded-xl bg-indigo-600 text-white"><School size={20} /></div><span className="font-bold text-slate-900">CampusDesk</span></div>
          <div className="mb-8 grid h-12 w-12 place-items-center rounded-2xl bg-indigo-50 text-indigo-600"><LockKeyhole size={21} /></div>
          <p className="text-xs font-bold uppercase tracking-[.16em] text-indigo-600">Welcome back</p>
          <h2 className="mt-2 text-3xl font-bold tracking-tight text-slate-900">Sign in to your account</h2>
          <p className="mt-2 text-sm leading-6 text-slate-500">Use your campus email and password to continue.</p>

          <form onSubmit={submit} className="mt-8 space-y-5">
            <label className="block text-sm font-semibold text-slate-700">Email address
              <input className="field mt-2" type="email" autoComplete="username" required value={email} onChange={(event) => setEmail(event.target.value)} placeholder="you@campus.edu" />
            </label>
            <label className="block text-sm font-semibold text-slate-700">Password
              <input className="field mt-2" type="password" autoComplete="current-password" required value={password} onChange={(event) => setPassword(event.target.value)} placeholder="Enter your password" />
            </label>
            {error && <p role="alert" className="rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-700">{error}</p>}
            <button className="btn-primary w-full py-3" disabled={submitting}>{submitting ? 'Signing in…' : 'Sign in'}<ArrowRight size={16} /></button>
          </form>
          <p className="mt-8 text-center text-xs text-slate-400">Your session is protected with a secure HTTP-only cookie.</p>
        </div>
      </section>
    </main>
  )
}

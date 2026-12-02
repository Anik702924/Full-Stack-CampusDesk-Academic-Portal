import { useState } from 'react'
import {
  BarChart3, BookOpen, Building2, CalendarCheck, ClipboardCheck, GraduationCap, LayoutDashboard,
  LogOut, Menu, School, Settings2, Users, X
} from 'lucide-react'
import { NavLink, useNavigate } from 'react-router-dom'
import { useAuth } from '../auth/AuthContext.jsx'

const linksByRole = {
  admin: [
    ['Dashboard', '/dashboard', LayoutDashboard],
    ['Students', '/students', GraduationCap],
    ['Faculty', '/faculty', Users],
    ['Departments', '/departments', Building2],
    ['Courses', '/courses', BookOpen],
    ['Subjects', '/subjects', School],
    ['Attendance', '/attendance', CalendarCheck],
    ['Marks', '/marks', BarChart3],
    ['Results', '/results', ClipboardCheck],
    ['User accounts', '/users', Settings2],
  ],
  faculty: [
    ['Dashboard', '/dashboard', LayoutDashboard],
    ['My students', '/students', GraduationCap],
    ['My subjects', '/subjects', BookOpen],
    ['Attendance', '/attendance', CalendarCheck],
    ['Marks', '/marks', BarChart3],
    ['Results', '/results', ClipboardCheck],
  ],
  student: [
    ['Dashboard', '/dashboard', LayoutDashboard],
    ['Subjects', '/subjects', BookOpen],
    ['Attendance', '/attendance', CalendarCheck],
    ['Marks', '/marks', BarChart3],
    ['Results', '/results', ClipboardCheck],
  ],
}

export default function Layout({ children }) {
  const { user, logout } = useAuth()
  const [menuOpen, setMenuOpen] = useState(false)
  const [error, setError] = useState('')
  const navigate = useNavigate()
  const links = linksByRole[user.role] || linksByRole.student

  async function handleLogout() {
    setError('')
    try {
      await logout()
      navigate('/login')
    } catch (logoutError) {
      setError(logoutError.message)
    }
  }

  return (
    <div className="min-h-screen bg-[#f6f7fb] text-slate-800">
      <aside className={`no-print fixed inset-y-0 left-0 z-30 flex w-64 flex-col border-r border-slate-200 bg-white transition-transform lg:translate-x-0 ${menuOpen ? 'translate-x-0' : '-translate-x-full'}`}>
        <div className="flex h-[76px] items-center gap-3 border-b border-slate-100 px-6">
          <div className="grid h-10 w-10 place-items-center rounded-xl bg-indigo-600 text-white"><School size={22} /></div>
          <div><p className="font-bold tracking-tight text-slate-900">CampusDesk</p><p className="text-[11px] text-slate-500">Student management</p></div>
          <button className="ml-auto rounded-lg p-2 text-slate-500 lg:hidden" onClick={() => setMenuOpen(false)} aria-label="Close menu"><X size={18} /></button>
        </div>
        <div className="px-5 pb-2 pt-6 text-[10px] font-bold uppercase tracking-[.16em] text-slate-400">Workspace</div>
        <nav className="flex-1 space-y-1 px-3">
          {links.map(([label, path, Icon]) => (
            <NavLink
              key={path}
              to={path}
              onClick={() => setMenuOpen(false)}
              className={({ isActive }) => `flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition ${isActive ? 'bg-indigo-50 text-indigo-700' : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'}`}
            >
              <Icon size={18} strokeWidth={1.8} />{label}
            </NavLink>
          ))}
        </nav>
        <div className="border-t border-slate-100 p-4">
          <div className="mb-3 flex items-center gap-3 rounded-xl bg-slate-50 px-3 py-2.5">
            <div className="grid h-9 w-9 place-items-center rounded-full bg-indigo-100 text-xs font-bold uppercase text-indigo-700">{user.email.slice(0, 2)}</div>
            <div className="min-w-0 flex-1"><p className="truncate text-xs font-semibold">{user.email}</p><p className="mt-0.5 capitalize text-[11px] text-slate-500">{user.role}</p></div>
          </div>
          <button onClick={handleLogout} className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-sm text-slate-500 hover:bg-rose-50 hover:text-rose-600"><LogOut size={16} />Sign out</button>
          {error && <p className="mt-2 text-xs text-rose-600">{error}</p>}
        </div>
      </aside>
      {menuOpen && <button className="fixed inset-0 z-20 bg-slate-950/30 lg:hidden" onClick={() => setMenuOpen(false)} aria-label="Close navigation" />}
      <div className="min-h-screen lg:pl-64">
        <header className="no-print sticky top-0 z-10 flex h-[76px] items-center justify-between border-b border-slate-200/80 bg-white/90 px-4 backdrop-blur sm:px-7">
          <button className="rounded-lg p-2 text-slate-600 hover:bg-slate-100 lg:hidden" onClick={() => setMenuOpen(true)} aria-label="Open menu"><Menu size={20} /></button>
          <div className="hidden text-sm text-slate-500 sm:block">A clearer view of your campus</div>
          <div className="ml-auto flex items-center gap-3"><span className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold capitalize text-emerald-700">{user.role} portal</span></div>
        </header>
        <main className="mx-auto max-w-[1500px] px-4 py-7 sm:px-7 lg:px-9">{children}</main>
      </div>
    </div>
  )
}

import { useEffect, useState } from 'react'
import {
  ArrowUpRight, BookOpen, Building2, CalendarCheck, GraduationCap, Users,
} from 'lucide-react'
import { Link } from 'react-router-dom'
import { apiGet } from '../api.js'
import { useAuth } from '../auth/AuthContext.jsx'
import PageTitle from '../components/PageTitle.jsx'

const cardDetails = {
  students: ['Students', GraduationCap, 'text-blue-700 bg-blue-50'],
  faculty: ['Faculty', Users, 'text-violet-700 bg-violet-50'],
  departments: ['Departments', Building2, 'text-amber-700 bg-amber-50'],
  courses: ['Courses', BookOpen, 'text-emerald-700 bg-emerald-50'],
  subjects: ['Subjects', BookOpen, 'text-indigo-700 bg-indigo-50'],
  users: ['Active accounts', Users, 'text-cyan-700 bg-cyan-50'],
  attendanceToday: ['Attendance today', CalendarCheck, 'text-rose-700 bg-rose-50'],
}

function StatCard({ label, value, Icon, color }) {
  return (
    <div className="surface p-5">
      <div className="flex items-start justify-between"><div className={`grid h-10 w-10 place-items-center rounded-xl ${color}`}><Icon size={19} /></div><ArrowUpRight size={16} className="text-slate-300" /></div>
      <p className="mt-5 text-2xl font-bold tracking-tight text-slate-900">{value ?? 0}</p>
      <p className="mt-1 text-sm text-slate-500">{label}</p>
    </div>
  )
}

function QuickLink({ to, title, description }) {
  return <Link to={to} className="group rounded-xl border border-slate-100 p-4 transition hover:border-indigo-100 hover:bg-indigo-50/40"><p className="font-semibold text-slate-800 group-hover:text-indigo-700">{title}</p><p className="mt-1 text-xs leading-5 text-slate-500">{description}</p></Link>
}

export default function DashboardPage() {
  const { user } = useAuth()
  const [data, setData] = useState(null)
  const [error, setError] = useState('')
  const [now] = useState(() => new Date())

  useEffect(() => {
    let active = true
    apiGet('/dashboard')
      .then((payload) => { if (active) setData(payload) })
      .catch((loadError) => { if (active) setError(loadError.message) })
    return () => { active = false }
  }, [])

  const adminCards = data?.role === 'admin'
    ? Object.entries(data.totals).map(([key, value]) => ({ key, value }))
    : []
  const hour = now.getHours()
  const greeting = hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening'

  return (
    <>
      <section className="relative mb-7 flex min-h-64 items-end overflow-hidden rounded-2xl sm:min-h-80 lg:min-h-[360px]">
        <img
          src="/jis-campus.jpg"
          alt="I LOVE JISCE campus"
          className="absolute inset-0 h-full w-full object-cover object-center"
        />
        <div className="absolute inset-x-0 bottom-0 h-2/3 bg-gradient-to-t from-slate-950/85 via-slate-950/35 to-transparent" />
        <div className="relative z-10 p-6 sm:p-9 lg:p-12">
          <h1 className="text-2xl font-bold tracking-tight text-white sm:text-3xl lg:text-4xl">
            JIS College of Engineering
          </h1>
          <p className="mt-2 text-sm text-white/85 sm:text-base">
            Kalyani, West Bengal • CampusDesk ERP Portal
          </p>
        </div>
      </section>
      <PageTitle
        eyebrow={`${now.toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' })} · ${user.role} portal`}
        title={`${greeting}, ${user.email.split('@')[0]}`}
        description="Here is the latest overview for your campus workspace."
      />
      {error && <div role="alert" className="mb-5 rounded-xl bg-rose-50 px-4 py-3 text-sm text-rose-700">{error}</div>}
      {!data && !error && <div className="surface p-8 text-sm text-slate-500">Loading your campus overview…</div>}

      {data?.role === 'admin' && (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {adminCards.map(({ key, value }) => {
            const [label, Icon, color] = cardDetails[key] || [key, Users, 'text-slate-700 bg-slate-100']
            return <StatCard key={key} label={label} value={value} Icon={Icon} color={color} />
          })}
        </div>
      )}

      {data?.role === 'faculty' && (
        <>
          <div className="surface mb-5 flex flex-wrap items-center justify-between gap-5 p-6">
            <div><p className="text-sm text-slate-500">Welcome,</p><h2 className="mt-1 text-xl font-bold">{data.faculty.name}</h2><p className="mt-1 text-xs text-slate-500">Employee ID: {data.faculty.employeeId}</p></div>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              {Object.entries(data.totals).map(([key, value]) => <div key={key} className="min-w-24 rounded-xl bg-slate-50 px-4 py-3"><p className="text-lg font-bold">{value}</p><p className="text-[11px] capitalize text-slate-500">{key.replace(/([A-Z])/g, ' $1')}</p></div>)}
            </div>
          </div>
        </>
      )}

      {data?.role === 'student' && (
        <>
          <div className="surface mb-5 flex flex-wrap items-center justify-between gap-5 p-6">
            <div>
              <p className="text-sm text-slate-500">Student profile</p>
              <h2 className="mt-1 text-xl font-bold">{data.student.name}</h2>
              <p className="mt-1 text-sm text-slate-500">Roll number: {data.student.rollNumber}</p>
              <div className="mt-3 flex flex-wrap gap-x-6 gap-y-2 text-sm">
                <p><span className="text-slate-500">Department: </span><span className="font-medium text-slate-800">{data.student.department?.name || 'Not assigned'}</span></p>
                <p><span className="text-slate-500">Course: </span><span className="font-medium text-slate-800">{data.student.course?.name || 'Not assigned'}</span></p>
                <p><span className="text-slate-500">Semester: </span><span className="font-medium text-slate-800">{data.student.semester}</span></p>
              </div>
            </div>
            <div className="rounded-2xl bg-indigo-50 px-6 py-4 text-center"><p className="text-3xl font-bold text-indigo-700">{data.totals.attendancePercentage}%</p><p className="mt-1 text-xs font-medium text-indigo-700">Attendance</p></div>
          </div>
          <div className="mb-5 grid gap-4 sm:grid-cols-3">
            {['present', 'absent', 'leave'].map((key) => <StatCard key={key} label={`${key[0].toUpperCase()}${key.slice(1)} days`} value={data.totals[key]} Icon={CalendarCheck} color={key === 'present' ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-600'} />)}
          </div>
          <div className="grid gap-5 xl:grid-cols-2">
            <div className="surface p-5"><h2 className="font-semibold">Recent marks</h2><div className="mt-4 space-y-3">{data.recentMarks.length ? data.recentMarks.map((mark) => <div key={mark._id} className="flex justify-between border-b border-slate-100 pb-3 text-sm"><span>{mark.subject?.name || 'Subject'} · {mark.assessmentName}</span><strong>{mark.marksObtained}/{mark.maxMarks}</strong></div>) : <p className="text-sm text-slate-500">No marks have been entered yet.</p>}</div></div>
            <div className="surface p-5"><h2 className="font-semibold">Published results</h2><div className="mt-4 space-y-3">{data.recentResults.length ? data.recentResults.map((result) => <div key={result._id} className="flex justify-between border-b border-slate-100 pb-3 text-sm"><span>{result.course?.name} · Semester {result.semester}</span><strong>{result.percentage}% · {result.grade}</strong></div>) : <p className="text-sm text-slate-500">No results have been published yet.</p>}</div></div>
          </div>
        </>
      )}

      <section className="surface mt-6 p-5 sm:p-6">
        <div className="mb-4"><p className="text-xs font-bold uppercase tracking-[.15em] text-indigo-600">Get things done</p><h2 className="mt-1 text-lg font-semibold">Quick actions</h2></div>
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {user.role === 'admin' && <QuickLink to="/students" title="Manage students" description="Review student profiles and enrollment." />}
          {user.role === 'admin' && <QuickLink to="/departments" title="Academic structure" description="Organize departments and courses." />}
          {user.role !== 'student' && <QuickLink to="/attendance" title="Take attendance" description="Mark attendance for an assigned subject." />}
          {user.role !== 'student' && <QuickLink to="/marks" title="Enter marks" description="Record an assessment for your class." />}
          {user.role === 'student' && <QuickLink to="/attendance" title="Check attendance" description="Review your records and percentage." />}
          {user.role === 'student' && <QuickLink to="/results" title="View results" description="See semester results published by the admin." />}
          {user.role === 'admin' && <QuickLink to="/users" title="User accounts" description="Create accounts and manage access." />}
          {user.role === 'faculty' && <QuickLink to="/students" title="My students" description="View students in your assigned courses." />}
        </div>
      </section>
    </>
  )
}

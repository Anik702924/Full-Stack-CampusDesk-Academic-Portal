import { useEffect, useMemo, useState } from 'react'
import { CheckCheck } from 'lucide-react'
import { apiGet, apiPost, getItems } from '../api.js'
import { useAuth } from '../auth/AuthContext.jsx'
import DataTable from '../components/DataTable.jsx'
import PageTitle from '../components/PageTitle.jsx'

function todayString() {
  const now = new Date()
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`
}

export default function AttendancePage() {
  const { user } = useAuth()
  const [subjects, setSubjects] = useState([])
  const [students, setStudents] = useState([])
  const [records, setRecords] = useState([])
  const [summary, setSummary] = useState(null)
  const [subjectId, setSubjectId] = useState('')
  const [date, setDate] = useState(todayString())
  const [statuses, setStatuses] = useState({})
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const isFaculty = user.role === 'faculty'
  const selectedSubject = useMemo(() => subjects.find((subject) => subject._id === subjectId), [subjects, subjectId])

  async function loadRecords() {
    setLoading(true)
    try {
      const suffix = subjectId ? `?subject=${encodeURIComponent(subjectId)}&limit=100` : '?limit=100'
      const [attendance, totals] = await Promise.all([apiGet(`/attendance${suffix}`), apiGet(`/attendance/summary${suffix}`)])
      setRecords(getItems(attendance))
      setSummary(totals)
    } catch (loadError) {
      setError(loadError.message)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    let active = true
    apiGet('/subjects')
      .then((payload) => { if (active) setSubjects(getItems(payload)) })
      .catch((loadError) => { if (active) setError(loadError.message) })
    return () => { active = false }
  }, [])

  useEffect(() => {
    loadRecords()
  }, [subjectId])

  useEffect(() => {
    if (!isFaculty || !selectedSubject) {
      setStudents([])
      return
    }
    let active = true
    const courseId = selectedSubject.course?._id || selectedSubject.course
    apiGet(`/students?course=${encodeURIComponent(courseId)}&limit=100`)
      .then((payload) => {
        if (!active) return
        const enrolled = getItems(payload)
        setStudents(enrolled)
        setStatuses(Object.fromEntries(enrolled.map((student) => [student._id, 'present'])))
      })
      .catch((loadError) => setError(loadError.message))
    return () => { active = false }
  }, [isFaculty, selectedSubject])

  async function submitAttendance(event) {
    event.preventDefault()
    setSaving(true)
    setError('')
    setNotice('')
    try {
      const entries = students.map((student) => ({ student: student._id, status: statuses[student._id] || 'present' }))
      const payload = await apiPost('/attendance/batch', { subject: subjectId, date, entries })
      setNotice(`Saved attendance for ${payload.items.length} students.`)
      await loadRecords()
    } catch (saveError) {
      setError(saveError.message)
    } finally {
      setSaving(false)
    }
  }

  const columns = [
    { key: 'date', label: 'Date', render: (row) => new Date(row.date).toLocaleDateString() },
    { key: 'student.name', label: 'Student' },
    { key: 'student.rollNumber', label: 'Roll number' },
    { key: 'subject.name', label: 'Subject' },
    { key: 'status', label: 'Status', render: (row) => <span className={`rounded-full px-2.5 py-1 text-xs font-semibold capitalize ${row.status === 'present' ? 'bg-emerald-50 text-emerald-700' : row.status === 'absent' ? 'bg-rose-50 text-rose-700' : 'bg-amber-50 text-amber-700'}`}>{row.status}</span> },
  ]

  return (
    <>
      <PageTitle eyebrow="Attendance" title={user.role === 'student' ? 'My attendance' : 'Attendance register'} description="Attendance percentage counts present days against present and absent days; approved leave is excluded." />
      {error && <div role="alert" className="mb-4 rounded-xl bg-rose-50 px-4 py-3 text-sm text-rose-700">{error}</div>}
      {notice && <div className="mb-4 rounded-xl bg-emerald-50 px-4 py-3 text-sm text-emerald-700">{notice}</div>}

      {summary && (
        <div className="mb-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {[['Attendance rate', `${summary.percentage}%`], ['Present', summary.present], ['Absent', summary.absent], ['Leave', summary.leave]].map(([label, value]) => (
            <div key={label} className="surface p-4"><p className="text-xs font-semibold uppercase tracking-wide text-slate-500">{label}</p><p className="mt-2 text-2xl font-bold text-slate-900">{value}</p></div>
          ))}
        </div>
      )}

      {isFaculty && (
        <form className="surface mb-5 p-5" onSubmit={submitAttendance}>
          <div className="mb-4 flex items-center gap-2"><CheckCheck size={18} className="text-indigo-600" /><h2 className="font-semibold">Mark class attendance</h2></div>
          <div className="grid gap-3 sm:grid-cols-[1fr_200px_auto]">
            <select className="field" value={subjectId} required onChange={(event) => setSubjectId(event.target.value)}><option value="">Choose assigned subject</option>{subjects.map((subject) => <option key={subject._id} value={subject._id}>{subject.name} · {subject.code}</option>)}</select>
            <input className="field" type="date" value={date} required onChange={(event) => setDate(event.target.value)} />
            <button className="btn-primary" disabled={saving || !students.length}>{saving ? 'Saving…' : `Save attendance (${students.length})`}</button>
          </div>
          {subjectId && students.length === 0 && <p className="mt-3 text-sm text-slate-500">No active students are enrolled in this course.</p>}
          {students.length > 0 && (
            <div className="mt-4 max-h-80 overflow-auto rounded-xl border border-slate-100">
              <table className="data-table">
                <thead><tr><th>Student</th><th>Roll number</th><th>Attendance</th></tr></thead>
                <tbody>{students.map((student) => <tr key={student._id}>
                  <td>{student.name}</td><td>{student.rollNumber}</td>
                  <td><select className="field max-w-40 py-2" value={statuses[student._id] || 'present'} onChange={(event) => setStatuses({ ...statuses, [student._id]: event.target.value })}>
                    {['present', 'absent', 'leave'].map((status) => <option key={status} value={status}>{status}</option>)}
                  </select></td>
                </tr>)}</tbody>
              </table>
            </div>
          )}
        </form>
      )}

      <DataTable rows={records} columns={columns} title="Attendance records" filename="attendance" loading={loading} />
    </>
  )
}

import { useEffect, useState } from 'react'
import { ClipboardCheck } from 'lucide-react'
import { apiGet, apiPatch, apiPost, getItems } from '../api.js'
import { useAuth } from '../auth/AuthContext.jsx'
import DataTable from '../components/DataTable.jsx'
import PageTitle from '../components/PageTitle.jsx'

function currentAcademicYear() {
  const year = new Date().getFullYear()
  return `${year}-${year + 1}`
}

export default function ResultsPage() {
  const { user } = useAuth()
  const [courses, setCourses] = useState([])
  const [results, setResults] = useState([])
  const [form, setForm] = useState({ course: '', semester: '', academicYear: currentAcademicYear() })
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')

  async function loadResults() {
    setLoading(true)
    try {
      setResults(getItems(await apiGet('/results?limit=100')))
    } catch (loadError) {
      setError(loadError.message)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    let active = true
    Promise.all([
      apiGet('/results?limit=100'),
      user.role === 'admin' ? apiGet('/courses?limit=100') : Promise.resolve({ items: [] }),
    ])
      .then(([resultPayload, coursePayload]) => {
        if (!active) return
        setResults(getItems(resultPayload))
        setCourses(getItems(coursePayload))
        setLoading(false)
      })
      .catch((loadError) => { if (active) { setError(loadError.message); setLoading(false) } })
    return () => { active = false }
  }, [user.role])

  async function generate(event) {
    event.preventDefault()
    setError('')
    setNotice('')
    setSaving(true)
    try {
      const payload = await apiPost('/results/generate', { ...form, semester: Number(form.semester) })
      setResults(getItems(payload))
      setNotice(`${payload.items.length} draft result${payload.items.length === 1 ? '' : 's'} generated from marks.`)
    } catch (generateError) {
      setError(generateError.message)
    } finally {
      setSaving(false)
    }
  }

  async function publish(result) {
    try {
      await apiPatch(`/results/${result._id}/publish`, {})
      setNotice(`Result for ${result.student?.name || 'student'} published.`)
      await loadResults()
    } catch (publishError) {
      setError(publishError.message)
    }
  }

  const columns = [
    { key: 'student.name', label: 'Student' },
    { key: 'student.rollNumber', label: 'Roll number' },
    { key: 'course.name', label: 'Course' },
    { key: 'semester', label: 'Semester' },
    { key: 'academicYear', label: 'Academic year' },
    { key: 'totalMarks', label: 'Score' },
    { key: 'maxMarks', label: 'Out of' },
    { key: 'percentage', label: 'Percentage', render: (result) => `${result.percentage}%` },
    { key: 'grade', label: 'Grade' },
    { key: 'status', label: 'Status', render: (result) => <span className={`rounded-full px-2.5 py-1 text-xs font-semibold capitalize ${result.status === 'published' ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-700'}`}>{result.status}</span> },
  ]

  return (
    <>
      <PageTitle eyebrow="Academic performance" title="Semester results" description="Generate draft results from recorded marks. Students only see results after an admin publishes them." />
      {error && <div role="alert" className="mb-4 rounded-xl bg-rose-50 px-4 py-3 text-sm text-rose-700">{error}</div>}
      {notice && <div className="mb-4 rounded-xl bg-emerald-50 px-4 py-3 text-sm text-emerald-700">{notice}</div>}

      {user.role === 'admin' && (
        <form onSubmit={generate} className="surface mb-5 p-5">
          <div className="mb-4 flex items-center gap-2"><ClipboardCheck size={18} className="text-indigo-600" /><h2 className="font-semibold">Generate semester results</h2></div>
          <div className="grid gap-3 sm:grid-cols-3">
            <select className="field" required value={form.course} onChange={(event) => setForm({ ...form, course: event.target.value })}><option value="">Choose course</option>{courses.map((course) => <option key={course._id} value={course._id}>{course.name}</option>)}</select>
            <input className="field" type="number" min="1" required placeholder="Semester" value={form.semester} onChange={(event) => setForm({ ...form, semester: event.target.value })} />
            <input className="field" required pattern="\d{4}-\d{4}" placeholder="Academic year (YYYY-YYYY)" value={form.academicYear} onChange={(event) => setForm({ ...form, academicYear: event.target.value })} />
          </div>
          <button className="btn-primary mt-4" disabled={saving}>{saving ? 'Generating…' : 'Generate drafts'}</button>
          <p className="mt-3 text-xs text-slate-500">Grades are assigned automatically: A ≥ 90%, B ≥ 80%, C ≥ 70%, D ≥ 60%, otherwise F.</p>
        </form>
      )}

      <DataTable
        rows={results}
        columns={columns}
        title={user.role === 'student' ? 'Published results' : 'Result records'}
        filename="results"
        loading={loading}
        renderActions={user.role === 'admin' ? (result) => result.status === 'draft' ? <button className="btn-primary px-3 py-1.5 text-xs" onClick={() => publish(result)}>Publish</button> : <span className="text-xs text-slate-400">Published</span> : undefined}
      />
    </>
  )
}

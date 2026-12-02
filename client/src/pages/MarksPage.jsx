import { useEffect, useState } from 'react'
import { Award } from 'lucide-react'
import { apiGet, apiPost, getItems } from '../api.js'
import { useAuth } from '../auth/AuthContext.jsx'
import DataTable from '../components/DataTable.jsx'
import PageTitle from '../components/PageTitle.jsx'

function currentAcademicYear() {
  const year = new Date().getFullYear()
  return `${year}-${year + 1}`
}

export default function MarksPage() {
  const { user } = useAuth()
  const isFaculty = user.role === 'faculty'
  const [subjects, setSubjects] = useState([])
  const [students, setStudents] = useState([])
  const [marks, setMarks] = useState([])
  const [subjectId, setSubjectId] = useState('')
  const [form, setForm] = useState({ academicYear: currentAcademicYear(), assessmentName: '', marksObtained: '', maxMarks: '' })
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')

  async function loadMarks() {
    setLoading(true)
    try {
      setMarks(getItems(await apiGet('/marks?limit=100')))
    } catch (loadError) {
      setError(loadError.message)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    let active = true
    Promise.all([apiGet('/subjects'), apiGet('/marks?limit=100')])
      .then(([subjectsPayload, marksPayload]) => {
        if (!active) return
        setSubjects(getItems(subjectsPayload))
        setMarks(getItems(marksPayload))
        setLoading(false)
      })
      .catch((loadError) => {
        if (active) { setError(loadError.message); setLoading(false) }
      })
    return () => { active = false }
  }, [])

  const selectedSubject = subjects.find((subject) => subject._id === subjectId)
  useEffect(() => {
    if (!isFaculty || !selectedSubject) {
      setStudents([])
      return
    }
    let active = true
    const courseId = selectedSubject.course?._id || selectedSubject.course
    apiGet(`/students?course=${encodeURIComponent(courseId)}&limit=100`)
      .then((payload) => { if (active) setStudents(getItems(payload)) })
      .catch((loadError) => setError(loadError.message))
    return () => { active = false }
  }, [isFaculty, selectedSubject])

  async function submit(event) {
    event.preventDefault()
    setError('')
    setNotice('')
    setSaving(true)
    try {
      const payload = {
        ...form,
        subject: subjectId,
        student: form.student,
        marksObtained: Number(form.marksObtained),
        maxMarks: Number(form.maxMarks),
      }
      await apiPost('/marks', payload)
      setNotice('Assessment mark saved.')
      setForm({ ...form, student: '', assessmentName: '', marksObtained: '', maxMarks: '' })
      await loadMarks()
    } catch (saveError) {
      setError(saveError.message)
    } finally {
      setSaving(false)
    }
  }

  const columns = [
    { key: 'student.name', label: 'Student' },
    { key: 'student.rollNumber', label: 'Roll number' },
    { key: 'subject.name', label: 'Subject' },
    { key: 'assessmentName', label: 'Assessment' },
    { key: 'marksObtained', label: 'Score' },
    { key: 'maxMarks', label: 'Out of' },
    { key: 'academicYear', label: 'Academic year' },
  ]

  return (
    <>
      <PageTitle eyebrow="Academic performance" title="Marks & results" description="Faculty record assessment marks. Admins can generate semester results, and students can view their own marks." actions={<a className="btn-secondary" href="/results">Go to results</a>} />
      {error && <div role="alert" className="mb-4 rounded-xl bg-rose-50 px-4 py-3 text-sm text-rose-700">{error}</div>}
      {notice && <div className="mb-4 rounded-xl bg-emerald-50 px-4 py-3 text-sm text-emerald-700">{notice}</div>}

      {isFaculty && (
        <form onSubmit={submit} className="surface mb-5 p-5">
          <div className="mb-4 flex items-center gap-2"><Award size={18} className="text-indigo-600" /><h2 className="font-semibold">Enter assessment marks</h2></div>
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
            <select className="field" value={subjectId} required onChange={(event) => setSubjectId(event.target.value)}><option value="">Assigned subject</option>{subjects.map((subject) => <option key={subject._id} value={subject._id}>{subject.name} · {subject.code}</option>)}</select>
            <select className="field" value={form.student || ''} required onChange={(event) => setForm({ ...form, student: event.target.value })}><option value="">Student</option>{students.map((student) => <option key={student._id} value={student._id}>{student.name} · {student.rollNumber}</option>)}</select>
            <input className="field" value={form.assessmentName} required maxLength={100} placeholder="Assessment name" onChange={(event) => setForm({ ...form, assessmentName: event.target.value })} />
            <input className="field" value={form.academicYear} required pattern="\d{4}-\d{4}" placeholder="Academic year (YYYY-YYYY)" onChange={(event) => setForm({ ...form, academicYear: event.target.value })} />
            <input className="field" type="number" min="0" step="0.01" value={form.marksObtained} required placeholder="Marks obtained" onChange={(event) => setForm({ ...form, marksObtained: event.target.value })} />
            <input className="field" type="number" min="0.01" step="0.01" value={form.maxMarks} required placeholder="Maximum marks" onChange={(event) => setForm({ ...form, maxMarks: event.target.value })} />
          </div>
          <button className="btn-primary mt-4" disabled={saving || !students.length}>{saving ? 'Saving…' : 'Save mark'}</button>
        </form>
      )}

      <DataTable rows={marks} columns={columns} title="Assessment records" filename="marks" loading={loading} />
    </>
  )
}

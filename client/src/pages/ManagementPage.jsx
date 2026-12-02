import { useEffect, useMemo, useState } from 'react'
import { Pencil, Plus, Search, X } from 'lucide-react'
import { apiDelete, apiGet, apiPatch, apiPost, getItems } from '../api.js'
import { useAuth } from '../auth/AuthContext.jsx'
import DataTable from '../components/DataTable.jsx'
import PageTitle from '../components/PageTitle.jsx'

const resources = {
  students: {
    title: 'Students',
    description: 'Student profiles, course enrollment, and account access.',
    endpoint: '/students',
    createFields: [
      { name: 'rollNumber', label: 'Roll number', required: true },
      { name: 'name', label: 'Full name', required: true },
      { name: 'email', label: 'Campus email', type: 'email', required: true },
      { name: 'password', label: 'Login password (new account)', type: 'password' },
      { name: 'phone', label: 'Phone', required: true },
      { name: 'department', label: 'Department', type: 'select', source: '/departments', optionLabel: 'name', required: true },
      { name: 'course', label: 'Course', type: 'select', source: '/courses', optionLabel: 'name', required: true },
      { name: 'semester', label: 'Semester', type: 'number', required: true },
    ],
    editFields: [
      { name: 'rollNumber', label: 'Roll number', required: true },
      { name: 'name', label: 'Full name', required: true },
      { name: 'phone', label: 'Phone' },
      { name: 'department', label: 'Department', type: 'select', source: '/departments', optionLabel: 'name', required: true },
      { name: 'course', label: 'Course', type: 'select', source: '/courses', optionLabel: 'name', required: true },
      { name: 'semester', label: 'Semester', type: 'number', required: true },
      { name: 'status', label: 'Status', type: 'select', options: ['active', 'inactive', 'graduated', 'suspended'] },
    ],
    columns: [
      { key: 'name', label: 'Student' }, { key: 'rollNumber', label: 'Roll number' },
      { key: 'email', label: 'Email' }, { key: 'department.name', label: 'Department' },
      { key: 'course.name', label: 'Course' }, { key: 'semester', label: 'Semester' },
      { key: 'status', label: 'Status' },
    ],
  },
  faculty: {
    title: 'Faculty',
    description: 'Faculty accounts, departments, and teaching assignments.',
    endpoint: '/faculty',
    createFields: [
      { name: 'employeeId', label: 'Employee ID', required: true },
      { name: 'name', label: 'Full name', required: true },
      { name: 'email', label: 'Campus email', type: 'email', required: true },
      { name: 'password', label: 'Login password (new account)', type: 'password' },
      { name: 'phone', label: 'Phone' },
      { name: 'department', label: 'Department', type: 'select', source: '/departments', optionLabel: 'name', required: true },
      { name: 'designation', label: 'Designation' },
    ],
    editFields: [
      { name: 'employeeId', label: 'Employee ID', required: true },
      { name: 'name', label: 'Full name', required: true },
      { name: 'phone', label: 'Phone' },
      { name: 'department', label: 'Department', type: 'select', source: '/departments', optionLabel: 'name', required: true },
      { name: 'designation', label: 'Designation' },
      { name: 'isActive', label: 'Account status', type: 'select', valueType: 'boolean', options: [{ value: true, label: 'Active' }, { value: false, label: 'Inactive' }] },
    ],
    columns: [
      { key: 'name', label: 'Faculty member' }, { key: 'employeeId', label: 'Employee ID' },
      { key: 'email', label: 'Email' }, { key: 'department.name', label: 'Department' },
      { key: 'designation', label: 'Designation' }, { key: 'isActive', label: 'Status' },
    ],
  },
  departments: {
    title: 'Departments',
    description: 'Organize academic programs into departments.',
    endpoint: '/departments',
    createFields: [
      { name: 'name', label: 'Department name', required: true },
      { name: 'code', label: 'Department code', required: true },
      { name: 'description', label: 'Description', type: 'textarea' },
    ],
    editFields: [
      { name: 'name', label: 'Department name', required: true },
      { name: 'code', label: 'Department code', required: true },
      { name: 'description', label: 'Description', type: 'textarea' },
      { name: 'isActive', label: 'Status', type: 'select', valueType: 'boolean', options: [{ value: true, label: 'Active' }, { value: false, label: 'Inactive' }] },
    ],
    columns: [{ key: 'name', label: 'Department' }, { key: 'code', label: 'Code' }, { key: 'description', label: 'Description' }, { key: 'isActive', label: 'Status' }],
  },
  courses: {
    title: 'Courses',
    description: 'Set up courses and connect them to their department.',
    endpoint: '/courses',
    createFields: [
      { name: 'name', label: 'Course name', required: true },
      { name: 'code', label: 'Course code', required: true },
      { name: 'department', label: 'Department', type: 'select', source: '/departments', optionLabel: 'name', required: true },
      { name: 'durationSemesters', label: 'Duration (semesters)', type: 'number', required: true },
    ],
    editFields: [
      { name: 'name', label: 'Course name', required: true },
      { name: 'code', label: 'Course code', required: true },
      { name: 'department', label: 'Department', type: 'select', source: '/departments', optionLabel: 'name', required: true },
      { name: 'durationSemesters', label: 'Duration (semesters)', type: 'number', required: true },
      { name: 'isActive', label: 'Status', type: 'select', valueType: 'boolean', options: [{ value: true, label: 'Active' }, { value: false, label: 'Inactive' }] },
    ],
    columns: [{ key: 'name', label: 'Course' }, { key: 'code', label: 'Code' }, { key: 'department.name', label: 'Department' }, { key: 'durationSemesters', label: 'Semesters' }, { key: 'isActive', label: 'Status' }],
  },
  subjects: {
    title: 'Subjects',
    description: 'Assign subjects to a course, semester, and faculty member.',
    endpoint: '/subjects',
    createFields: [
      { name: 'name', label: 'Subject name', required: true },
      { name: 'code', label: 'Subject code', required: true },
      { name: 'course', label: 'Course', type: 'select', source: '/courses', optionLabel: 'name', required: true },
      { name: 'semester', label: 'Semester', type: 'number', required: true },
      { name: 'credits', label: 'Credits', type: 'number' },
      { name: 'faculty', label: 'Assigned faculty', type: 'select', source: '/faculty', optionLabel: 'name' },
    ],
    editFields: [
      { name: 'name', label: 'Subject name', required: true },
      { name: 'code', label: 'Subject code', required: true },
      { name: 'course', label: 'Course', type: 'select', source: '/courses', optionLabel: 'name', required: true },
      { name: 'semester', label: 'Semester', type: 'number', required: true },
      { name: 'credits', label: 'Credits', type: 'number' },
      { name: 'faculty', label: 'Assigned faculty', type: 'select', source: '/faculty', optionLabel: 'name' },
      { name: 'isActive', label: 'Status', type: 'select', valueType: 'boolean', options: [{ value: true, label: 'Active' }, { value: false, label: 'Inactive' }] },
    ],
    columns: [
      { key: 'name', label: 'Subject' }, { key: 'code', label: 'Code' },
      { key: 'course.name', label: 'Course' }, { key: 'semester', label: 'Semester' },
      { key: 'faculty.name', label: 'Faculty' }, { key: 'isActive', label: 'Status' },
    ],
  },
  users: {
    title: 'User accounts',
    description: 'Create accounts and manage roles and sign-in access.',
    endpoint: '/users',
    createFields: [
      { name: 'email', label: 'Email address', type: 'email', required: true },
      { name: 'password', label: 'Initial password', type: 'password', required: true },
      { name: 'role', label: 'Role', type: 'select', options: ['admin', 'faculty', 'student'], required: true },
    ],
    editFields: [
      { name: 'role', label: 'Role', type: 'select', options: ['admin', 'faculty', 'student'], required: true },
      { name: 'isActive', label: 'Account status', type: 'select', valueType: 'boolean', options: [{ value: true, label: 'Active' }, { value: false, label: 'Inactive' }] },
      { name: 'password', label: 'Reset password (optional)', type: 'password' },
    ],
    columns: [{ key: 'email', label: 'Email' }, { key: 'role', label: 'Role' }, { key: 'isActive', label: 'Status' }, { key: 'createdAt', label: 'Created' }],
  },
}

function nestedValue(value) {
  if (value && typeof value === 'object') return value._id || value.id || ''
  if (typeof value === 'boolean') return String(value)
  return value ?? ''
}

function formatField(field, value) {
  if (value === '' || value === undefined || value === null) return undefined
  if (field.valueType === 'boolean') return value === true || value === 'true'
  if (field.type === 'number') return Number(value)
  return value
}

export default function ManagementPage({ resource }) {
  const config = resources[resource]
  const singular = resource === 'faculty'
    ? 'Faculty member'
    : resource === 'users'
      ? 'User account'
      : config.title.slice(0, -1)
  const { user } = useAuth()
  const canEdit = user.role === 'admin'
  const formDescription = resource === 'students' || resource === 'faculty'
    ? 'Enter a password only if this email needs a new login account.'
    : resource === 'users'
      ? 'Use a long, unique password. Leave password blank when you do not want to reset it.'
      : 'Fields marked required must be filled in.'
  const [rows, setRows] = useState([])
  const [options, setOptions] = useState({})
  const [optionsLoading, setOptionsLoading] = useState(true)
  const [courseOptions, setCourseOptions] = useState([])
  const [courseOptionsLoading, setCourseOptionsLoading] = useState(false)
  const [search, setSearch] = useState('')
  const [form, setForm] = useState({})
  const [editingId, setEditingId] = useState('')
  const [formOpen, setFormOpen] = useState(false)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const fields = useMemo(() => editingId ? config.editFields : config.createFields, [config, editingId])

  async function loadRows() {
    setLoading(true)
    setError('')
    try {
      const query = search.trim() ? `?search=${encodeURIComponent(search.trim())}` : ''
      const payload = await apiGet(`${config.endpoint}${query}`)
      setRows(getItems(payload))
    } catch (loadError) {
      setError(loadError.message)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    const timer = setTimeout(loadRows, 180)
    return () => clearTimeout(timer)
  }, [resource, search])

  useEffect(() => {
    const sources = [...new Set([...config.createFields, ...config.editFields].map((field) => field.source).filter(Boolean))]
    let active = true
    setOptionsLoading(true)
    Promise.all(sources.map(async (source) => [source, getItems(await apiGet(`${source}?limit=100`))]))
      .then((entries) => {
        if (active) setOptions(Object.fromEntries(entries))
      })
      .catch((loadError) => {
        if (active) setError(loadError.message)
      })
      .finally(() => {
        if (active) setOptionsLoading(false)
      })
    return () => {
      active = false
    }
  }, [resource])

  useEffect(() => {
    if (resource !== 'students') {
      setCourseOptions([])
      setCourseOptionsLoading(false)
      return
    }

    const departmentId = form.department
    if (!departmentId) {
      setCourseOptions([])
      setCourseOptionsLoading(false)
      return
    }

    let active = true
    setCourseOptions([])
    setCourseOptionsLoading(true)
    apiGet(`/courses?department=${encodeURIComponent(departmentId)}&limit=100`)
      .then((payload) => {
        if (active) setCourseOptions(getItems(payload))
      })
      .catch((loadError) => {
        if (active) setError(loadError.message)
      })
      .finally(() => {
        if (active) setCourseOptionsLoading(false)
      })

    return () => {
      active = false
    }
  }, [resource, form.department])

  function resetForm() {
    setForm({})
    setEditingId('')
    setFormOpen(false)
  }

  function beginEdit(row) {
    const next = Object.fromEntries(config.editFields.map((field) => [field.name, nestedValue(row[field.name])]))
    setForm(next)
    setEditingId(row._id || row.id)
    setFormOpen(true)
    setNotice('')
  }

  async function submit(event) {
    event.preventDefault()
    setSaving(true)
    setError('')
    setNotice('')
    const payload = Object.fromEntries(fields
      .map((field) => [field.name, formatField(field, form[field.name])])
      .filter(([, value]) => value !== undefined))

    try {
      if (editingId) {
        await apiPatch(`${config.endpoint}/${editingId}`, payload)
        setNotice(`${singular} updated.`)
      } else {
        await apiPost(config.endpoint, payload)
        setNotice(`${singular} added.`)
      }
      resetForm()
      await loadRows()
    } catch (saveError) {
      setError(saveError.message)
    } finally {
      setSaving(false)
    }
  }

  async function removeRow(row) {
    const label = row.name || row.email || row.code || 'this record'
    if (!window.confirm(`Remove or deactivate ${label}?`)) return
    try {
      await apiDelete(`${config.endpoint}/${row._id || row.id}`)
      setNotice('Record removed or deactivated.')
      await loadRows()
    } catch (removeError) {
      setError(removeError.message)
    }
  }

  return (
    <>
      <PageTitle
        eyebrow="Campus directory"
        title={config.title}
        description={config.description}
        actions={canEdit && (
          <button className="btn-primary" onClick={() => { setForm({}); setEditingId(''); setFormOpen(true); setError('') }}>
            <Plus size={16} /> Add {singular}
          </button>
        )}
      />

      {error && <div role="alert" className="mb-4 rounded-xl border border-rose-100 bg-rose-50 px-4 py-3 text-sm text-rose-700">{error}</div>}
      {notice && <div className="mb-4 rounded-xl border border-emerald-100 bg-emerald-50 px-4 py-3 text-sm text-emerald-700">{notice}</div>}

      <div className="surface mb-5 flex items-center gap-3 p-3">
        <Search size={18} className="ml-2 text-slate-400" />
        <input className="min-w-0 flex-1 border-0 bg-transparent py-2 text-sm outline-none" value={search} onChange={(event) => setSearch(event.target.value)} placeholder={`Search ${config.title.toLowerCase()}…`} />
      </div>

      {formOpen && canEdit && (
        <section className="surface mb-6 p-5 sm:p-6">
          <div className="mb-5 flex items-start justify-between gap-3">
            <div><h2 className="font-semibold text-slate-900">{editingId ? 'Update record' : `Add ${singular}`}</h2><p className="mt-1 text-xs text-slate-500">{formDescription}</p></div>
            <button className="rounded-lg p-2 text-slate-500 hover:bg-slate-100" onClick={resetForm} aria-label="Close form"><X size={18} /></button>
          </div>
          <form onSubmit={submit} className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {fields.map((field) => (
              <label key={field.name} className={`block text-sm font-medium text-slate-700 ${field.type === 'textarea' ? 'sm:col-span-2 lg:col-span-3' : ''}`}>
                {field.label}
                {field.type === 'textarea' ? (
                  <textarea className="field mt-1.5 min-h-24" value={form[field.name] || ''} required={field.required} onChange={(event) => setForm({ ...form, [field.name]: event.target.value })} />
                ) : field.type === 'select' ? (
                  (() => {
                    const isStudentCourse = resource === 'students' && field.name === 'course'
                    const selectOptions = field.options || (isStudentCourse ? courseOptions : options[field.source]) || []
                    const sourceOptionsLoading = Boolean(field.source && optionsLoading)
                    const departmentMissing = resource === 'students' && field.name === 'department' && !sourceOptionsLoading && !selectOptions.length
                    const courseDisabled = isStudentCourse && (!form.department || courseOptionsLoading)
                    return (
                      <>
                        <select
                          className="field mt-1.5"
                          value={form[field.name] ?? ''}
                          required={field.required}
                          disabled={sourceOptionsLoading || courseDisabled}
                          onChange={(event) => {
                            const value = event.target.value
                            if (resource === 'students' && field.name === 'department') {
                              setCourseOptions([])
                              setForm({ ...form, department: value, course: '' })
                            } else {
                              setForm({ ...form, [field.name]: value })
                            }
                          }}
                        >
                          <option value="">
                            {isStudentCourse
                              ? !form.department
                                ? 'Choose a department first'
                                : courseOptionsLoading
                                  ? 'Loading courses…'
                                  : selectOptions.length
                                    ? 'Select course'
                                    : 'No courses available'
                              : sourceOptionsLoading
                                ? `Loading ${field.label.toLowerCase()} options…`
                              : departmentMissing
                                ? 'No departments available'
                                : `Select ${field.label.toLowerCase()}`}
                          </option>
                          {selectOptions.map((option) => {
                            const optionValue = typeof option === 'object' ? option.value ?? option._id ?? option.id : option
                            const optionLabel = typeof option === 'object' ? option.label || option[field.optionLabel] || option.name || option.email : option
                            return <option key={String(optionValue)} value={String(optionValue)}>{optionLabel}</option>
                          })}
                        </select>
                        {departmentMissing && <span className="mt-1 block text-xs text-amber-700">Add a department before creating a student.</span>}
                        {isStudentCourse && form.department && !courseOptionsLoading && !selectOptions.length && (
                          <span className="mt-1 block text-xs text-amber-700">Add an active course to this department before creating a student.</span>
                        )}
                      </>
                    )
                  })()
                ) : (
                  <input className="field mt-1.5" type={field.type || 'text'} min={field.type === 'number' ? '0' : undefined} value={form[field.name] ?? ''} required={field.required} onChange={(event) => setForm({ ...form, [field.name]: event.target.value })} />
                )}
              </label>
            ))}
            <div className="flex items-center gap-2 sm:col-span-2 lg:col-span-3">
              <button className="btn-primary" disabled={saving}>{saving ? 'Saving…' : editingId ? 'Save changes' : 'Create record'}</button>
              <button className="btn-secondary" type="button" onClick={resetForm}>Cancel</button>
            </div>
          </form>
        </section>
      )}

      <DataTable
        rows={rows}
        columns={config.columns}
        title={`${config.title} list`}
        filename={resource}
        loading={loading}
        renderActions={canEdit ? (row) => (
          <div className="flex gap-2">
            <button className="btn-secondary inline-flex items-center gap-1 px-2.5 py-1.5 text-xs" onClick={() => beginEdit(row)}><Pencil size={13} />Edit</button>
            <button className="btn-danger" onClick={() => removeRow(row)}>Remove</button>
          </div>
        ) : undefined}
      />
    </>
  )
}

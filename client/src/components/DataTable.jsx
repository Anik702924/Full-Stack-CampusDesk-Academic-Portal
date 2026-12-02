import { Download, FileText } from 'lucide-react'
import { exportCsv, exportPdf } from './Exports.jsx'

function valueAtPath(item, path) {
  return path.split('.').reduce((value, part) => value?.[part], item)
}

function displayValue(value) {
  if (value === null || value === undefined || value === '') return '—'
  if (typeof value === 'boolean') return value ? 'Active' : 'Inactive'
  if (typeof value === 'object') return value.name || value.code || value.email || '—'
  return String(value)
}

export default function DataTable({ rows, columns, title, filename, renderActions, loading }) {
  return (
    <div className="surface overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-5 py-4">
        <div>
          <h2 className="font-semibold text-slate-800">{title}</h2>
          <p className="mt-1 text-xs text-slate-500">{rows.length} record{rows.length === 1 ? '' : 's'} shown</p>
        </div>
        <div className="no-print flex gap-2">
          <button className="btn-secondary inline-flex items-center gap-2" onClick={() => exportCsv(rows, filename)} disabled={!rows.length}>
            <Download size={15} /> CSV
          </button>
          <button className="btn-secondary inline-flex items-center gap-2" onClick={() => exportPdf(rows, filename, title)} disabled={!rows.length}>
            <FileText size={15} /> PDF
          </button>
        </div>
      </div>
      <div className="table-wrap">
        <table className="data-table">
          <thead>
            <tr>
              {columns.map((column) => <th key={column.key}>{column.label}</th>)}
              {renderActions && <th className="no-print">Actions</th>}
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr><td className="py-8 text-center text-slate-500" colSpan={columns.length + (renderActions ? 1 : 0)}>Loading records…</td></tr>
            ) : rows.length ? rows.map((row) => (
              <tr key={row._id || row.id}>
                {columns.map((column) => (
                  <td key={column.key}>{column.render ? column.render(row) : displayValue(valueAtPath(row, column.key))}</td>
                ))}
                {renderActions && <td className="no-print">{renderActions(row)}</td>}
              </tr>
            )) : (
              <tr><td className="py-10 text-center text-slate-500" colSpan={columns.length + (renderActions ? 1 : 0)}>No records found. Add one to get started.</td></tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  )
}

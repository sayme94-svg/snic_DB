import React, { useMemo, useState } from 'react'

function emptyData(fields) {
  return Object.fromEntries(fields.map((field) => [field.key, '']))
}

export default function RecordForm({ fields, initialData = {}, submitLabel = '저장', onSubmit }) {
  const orderedFields = useMemo(() => [...fields].sort((a, b) => a.display_order - b.display_order), [fields])
  const [form, setForm] = useState({ ...emptyData(orderedFields), ...initialData })
  const [errors, setErrors] = useState({})
  const [saving, setSaving] = useState(false)

  function update(key, value) {
    setForm((prev) => ({ ...prev, [key]: value }))
  }

  function validate() {
    const nextErrors = {}
    for (const field of orderedFields) {
      if (field.is_required && !String(form[field.key] || '').trim()) {
        nextErrors[field.key] = '필수 입력 항목입니다.'
      }
    }
    setErrors(nextErrors)
    return Object.keys(nextErrors).length === 0
  }

  async function handleSubmit(event) {
    event.preventDefault()
    if (!validate()) return
    setSaving(true)
    const cleaned = {}
    for (const field of orderedFields) {
      const value = form[field.key]
      if (value !== undefined && value !== null && String(value).trim() !== '') {
        cleaned[field.key] = String(value).trim()
      }
    }
    await onSubmit(cleaned)
    setSaving(false)
  }

  return (
    <form className="record-form" onSubmit={handleSubmit}>
      {orderedFields.map((field) => (
        <label className="field" key={field.id || field.key}>
          <span>
            {field.label}
            {field.is_required && <em>*</em>}
          </span>
          {field.input_type === 'textarea' ? (
            <textarea
              value={form[field.key] || ''}
              onChange={(event) => update(field.key, event.target.value)}
              rows={3}
            />
          ) : (
            <input
              type={field.input_type || 'text'}
              value={form[field.key] || ''}
              onChange={(event) => update(field.key, event.target.value)}
            />
          )}
          {errors[field.key] && <small className="field-error">{errors[field.key]}</small>}
        </label>
      ))}
      <div className="form-actions">
        <button className="primary" disabled={saving}>{saving ? '저장 중' : submitLabel}</button>
      </div>
    </form>
  )
}

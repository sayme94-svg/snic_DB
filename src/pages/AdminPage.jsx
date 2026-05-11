import React, { useEffect, useState } from 'react'
import * as XLSX from 'xlsx'
import { supabase } from '../lib/supabase.js'
import { useFields } from '../hooks/useFields.js'

const inputTypes = ['text', 'textarea', 'number', 'tel', 'email', 'url', 'date']

const blankField = {
  key: '',
  label: '',
  input_type: 'text',
  is_required: false,
  is_searchable: true,
  show_in_list: false,
  display_order: 100,
  is_active: true,
  options: []
}

export default function AdminPage() {
  const { fields, loading, error, reload } = useFields({ activeOnly: false })
  const [rows, setRows] = useState([])
  const [newField, setNewField] = useState(blankField)
  const [message, setMessage] = useState('')
  const [exporting, setExporting] = useState(false)

  useEffect(() => setRows(fields), [fields])

  function updateRow(index, patch) {
    setRows((prev) => prev.map((row, i) => i === index ? { ...row, ...patch } : row))
  }

  function updateNew(patch) {
    setNewField((prev) => ({ ...prev, ...patch }))
  }

  async function saveRow(row) {
    setMessage('')
    const payload = {
      key: row.key,
      label: row.label,
      input_type: row.input_type,
      is_required: row.is_required,
      is_searchable: row.is_searchable,
      show_in_list: row.show_in_list,
      display_order: Number(row.display_order) || 100,
      is_active: row.is_active,
      options: row.options || []
    }
    const { error } = await supabase.from('field_definitions').update(payload).eq('id', row.id)
    if (error) setMessage(error.message)
    else {
      setMessage('필드 설정이 저장되었습니다.')
      reload()
    }
  }

  async function addField() {
    setMessage('')
    if (!/^[a-z][a-z0-9_]*$/.test(newField.key)) {
      setMessage('필드 key는 영문 소문자로 시작하고 영문/숫자/밑줄만 사용할 수 있습니다. 예: export_country')
      return
    }
    if (!newField.label.trim()) {
      setMessage('필드명을 입력하세요.')
      return
    }
    const payload = {
      ...newField,
      display_order: Number(newField.display_order) || 100,
      options: []
    }
    const { error } = await supabase.from('field_definitions').insert(payload)
    if (error) setMessage(error.message)
    else {
      setMessage('새 필드가 추가되었습니다.')
      setNewField(blankField)
      reload()
    }
  }

  async function fetchAllRecords() {
    const all = []
    const size = 1000
    for (let from = 0; ; from += size) {
      const { data, error } = await supabase
        .from('company_records')
        .select('id,data,created_at,updated_at')
        .order('updated_at', { ascending: false })
        .range(from, from + size - 1)
      if (error) throw error
      all.push(...(data || []))
      if (!data || data.length < size) break
    }
    return all
  }

  async function exportExcel() {
    setExporting(true)
    setMessage('')
    try {
      const allRecords = await fetchAllRecords()
      const activeFields = rows.filter((field) => field.is_active).sort((a, b) => a.display_order - b.display_order)
      const sheetRows = allRecords.map((record) => {
        const row = {}
        for (const field of activeFields) row[field.label] = record.data?.[field.key] || ''
        row['등록일'] = record.created_at
        row['수정일'] = record.updated_at
        return row
      })
      const workbook = XLSX.utils.book_new()
      const worksheet = XLSX.utils.json_to_sheet(sheetRows)
      XLSX.utils.book_append_sheet(workbook, worksheet, '기업DB')
      const date = new Date().toISOString().slice(0, 10)
      XLSX.writeFile(workbook, `성남상생협동조합_기업DB_${date}.xlsx`)
      setMessage(`엑셀 다운로드를 생성했습니다. 총 ${sheetRows.length.toLocaleString()}건`)
    } catch (err) {
      setMessage(err.message)
    } finally {
      setExporting(false)
    }
  }

  return (
    <section className="page wide">
      <div className="page-title split">
        <div>
          <h1>관리자 설정</h1>
          <p>DB 필드 수정·확장, 필수 입력 지정, 목록 노출 설정, 전체 데이터 엑셀 다운로드를 관리합니다.</p>
        </div>
        <button className="primary" onClick={exportExcel} disabled={exporting}>{exporting ? '엑셀 생성 중' : 'DB 엑셀 다운로드'}</button>
      </div>

      {error && <div className="notice danger">{error}</div>}
      {message && <div className="notice">{message}</div>}

      <div className="card admin-card">
        <h2>새 필드 추가</h2>
        <div className="admin-new-field">
          <input placeholder="key 예: export_country" value={newField.key} onChange={(e) => updateNew({ key: e.target.value })} />
          <input placeholder="필드명 예: 수출국가" value={newField.label} onChange={(e) => updateNew({ label: e.target.value })} />
          <select value={newField.input_type} onChange={(e) => updateNew({ input_type: e.target.value })}>
            {inputTypes.map((type) => <option key={type}>{type}</option>)}
          </select>
          <input type="number" value={newField.display_order} onChange={(e) => updateNew({ display_order: e.target.value })} />
          <label><input type="checkbox" checked={newField.is_required} onChange={(e) => updateNew({ is_required: e.target.checked })} /> 필수</label>
          <label><input type="checkbox" checked={newField.show_in_list} onChange={(e) => updateNew({ show_in_list: e.target.checked })} /> 목록</label>
          <button className="secondary" onClick={addField}>추가</button>
        </div>
      </div>

      <div className="card admin-card">
        <h2>필드 목록</h2>
        {loading && <p>필드 정보를 불러오는 중입니다.</p>}
        <div className="table-wrap">
          <table className="data-table admin-table">
            <thead>
              <tr>
                <th>순서</th>
                <th>key</th>
                <th>필드명</th>
                <th>입력타입</th>
                <th>필수</th>
                <th>검색</th>
                <th>목록</th>
                <th>활성</th>
                <th>저장</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row, index) => (
                <tr key={row.id}>
                  <td><input type="number" value={row.display_order} onChange={(e) => updateRow(index, { display_order: e.target.value })} /></td>
                  <td><input value={row.key} onChange={(e) => updateRow(index, { key: e.target.value })} /></td>
                  <td><input value={row.label} onChange={(e) => updateRow(index, { label: e.target.value })} /></td>
                  <td>
                    <select value={row.input_type} onChange={(e) => updateRow(index, { input_type: e.target.value })}>
                      {inputTypes.map((type) => <option key={type}>{type}</option>)}
                    </select>
                  </td>
                  <td><input type="checkbox" checked={row.is_required} onChange={(e) => updateRow(index, { is_required: e.target.checked })} /></td>
                  <td><input type="checkbox" checked={row.is_searchable} onChange={(e) => updateRow(index, { is_searchable: e.target.checked })} /></td>
                  <td><input type="checkbox" checked={row.show_in_list} onChange={(e) => updateRow(index, { show_in_list: e.target.checked })} /></td>
                  <td><input type="checkbox" checked={row.is_active} onChange={(e) => updateRow(index, { is_active: e.target.checked })} /></td>
                  <td><button className="table-action" onClick={() => saveRow(row)}>저장</button></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="muted small">key를 바꾸면 기존 데이터의 저장 위치와 불일치할 수 있으므로, 운영 중에는 필드명·순서·필수 여부 중심으로 수정하는 방식을 권장합니다.</p>
      </div>
    </section>
  )
}

import React from 'react'
import { useNavigate } from 'react-router-dom'
import RecordForm from '../components/RecordForm.jsx'
import { useFields } from '../hooks/useFields.js'
import { supabase } from '../lib/supabase.js'

export default function RegisterPage() {
  const { fields, loading, error } = useFields()
  const navigate = useNavigate()

  async function createRecord(data) {
    const { error } = await supabase.from('company_records').insert({ data })
    if (error) {
      alert(error.message)
      return
    }
    navigate('/search')
  }

  return (
    <section className="page">
      <div className="page-title">
        <h1>신규 기업 등록</h1>
        <p>관리자 화면에서 필수 입력 항목을 지정하면 이 등록 화면에 바로 반영됩니다.</p>
      </div>
      <div className="card">
        {loading && <p>필드 정보를 불러오는 중입니다.</p>}
        {error && <div className="notice danger">{error}</div>}
        {!loading && <RecordForm fields={fields} submitLabel="신규 등록" onSubmit={createRecord} />}
      </div>
    </section>
  )
}

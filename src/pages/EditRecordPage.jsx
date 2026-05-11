import React, { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import RecordForm from '../components/RecordForm.jsx'
import { useFields } from '../hooks/useFields.js'
import { supabase } from '../lib/supabase.js'

export default function EditRecordPage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { fields, loading: fieldsLoading } = useFields()
  const [record, setRecord] = useState(null)
  const [loading, setLoading] = useState(true)
  const [message, setMessage] = useState('')

  useEffect(() => {
    async function load() {
      setLoading(true)
      const { data, error } = await supabase
        .from('company_records')
        .select('id,data,created_by,created_at,updated_at')
        .eq('id', id)
        .single()
      if (error) setMessage(error.message)
      else setRecord(data)
      setLoading(false)
    }
    load()
  }, [id])

  async function updateRecord(data) {
    const { error } = await supabase
      .from('company_records')
      .update({ data })
      .eq('id', id)
    if (error) {
      alert('수정 권한이 없거나 저장에 실패했습니다: ' + error.message)
      return
    }
    navigate('/search')
  }

  return (
    <section className="page">
      <div className="page-title">
        <h1>기업 정보 수정</h1>
        <p>수정 권한은 최초 등록자와 관리자에게만 부여됩니다.</p>
      </div>
      <div className="card">
        {(loading || fieldsLoading) && <p>데이터를 불러오는 중입니다.</p>}
        {message && <div className="notice danger">{message}</div>}
        {!loading && !fieldsLoading && record && <RecordForm fields={fields} initialData={record.data} submitLabel="수정 저장" onSubmit={updateRecord} />}
        <Link className="secondary" to="/search">검색 화면으로 돌아가기</Link>
      </div>
    </section>
  )
}

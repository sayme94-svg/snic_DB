import React, { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../lib/auth.jsx'
import { supabase } from '../lib/supabase.js'
import { useFields } from '../hooks/useFields.js'

const PAGE_SIZE = 30

export default function SearchPage() {
  const { user } = useAuth()
  const { fields, loading: fieldsLoading, error: fieldError } = useFields()
  const [query, setQuery] = useState('')
  const [filters, setFilters] = useState({})
  const [records, setRecords] = useState([])
  const [total, setTotal] = useState(0)
  const [page, setPage] = useState(0)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const listFields = useMemo(() => {
    const selected = fields.filter((field) => field.show_in_list)
    return selected.length ? selected : fields.slice(0, 8)
  }, [fields])

  const filterFields = useMemo(() => fields.filter((field) => field.is_searchable).slice(0, 8), [fields])

  async function loadRecords(nextPage = page) {
    setLoading(true)
    setError('')
    const activeFilters = Object.fromEntries(
      Object.entries(filters).filter(([, value]) => String(value || '').trim() !== '')
    )
    const { data, error } = await supabase.rpc('search_company_records', {
      p_query: query,
      p_filters: activeFilters,
      p_limit: PAGE_SIZE,
      p_offset: nextPage * PAGE_SIZE
    })
    if (error) {
      setError(error.message)
      setRecords([])
      setTotal(0)
    } else {
      setRecords(data || [])
      setTotal(data?.[0]?.total_count || 0)
    }
    setLoading(false)
  }

  useEffect(() => {
    if (!fieldsLoading) loadRecords(0)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fieldsLoading])

  function handleSearch(event) {
    event.preventDefault()
    setPage(0)
    loadRecords(0)
  }

  function changePage(next) {
    const nextPage = Math.max(0, next)
    setPage(nextPage)
    loadRecords(nextPage)
  }

  return (
    <section>
      <div className="hero">
        <div className="hero-overlay">
          <p className="eyebrow">성남산업단지 입주기업 통합 검색</p>
          <h1>기업 정보를 빠르게 검색하고, 필요한 데이터는 권한에 따라 수정하세요.</h1>
          <p>검색은 누구나 이용할 수 있고, 신규 등록·수정은 회원 계정 기준으로 관리됩니다.</p>
          <div className="hero-actions">
            <Link className="primary" to="/register">신규 등록</Link>
            {!user && <Link className="secondary light" to="/signup">회원가입</Link>}
          </div>
        </div>
      </div>

      <div className="page">
        <form className="search-panel" onSubmit={handleSearch}>
          <div className="search-main">
            <input
              className="big-search"
              placeholder="회사명, 대표자, 주소, 생산품, 전화번호 등 통합검색"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
            />
            <button className="primary">검색</button>
          </div>
          <div className="filter-grid">
            {filterFields.map((field) => (
              <label key={field.key}>
                <span>{field.label}</span>
                <input
                  value={filters[field.key] || ''}
                  onChange={(event) => setFilters((prev) => ({ ...prev, [field.key]: event.target.value }))}
                  placeholder={`${field.label} 필터`}
                />
              </label>
            ))}
          </div>
        </form>

        {fieldError && <div className="notice danger">{fieldError}</div>}
        {error && <div className="notice danger">{error}</div>}

        <div className="result-header">
          <strong>검색 결과 {total.toLocaleString()}건</strong>
          <span>{loading ? '불러오는 중' : `현재 페이지 ${page + 1}`}</span>
        </div>

        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                {listFields.map((field) => <th key={field.key}>{field.label}</th>)}
                <th>관리</th>
              </tr>
            </thead>
            <tbody>
              {records.map((record) => (
                <tr key={record.id}>
                  {listFields.map((field) => <td key={field.key}>{record.data?.[field.key] || '-'}</td>)}
                  <td>
                    {record.can_edit ? (
                      <Link className="table-action" to={`/records/${record.id}/edit`}>수정</Link>
                    ) : (
                      <span className="muted small">조회</span>
                    )}
                  </td>
                </tr>
              ))}
              {!loading && records.length === 0 && (
                <tr><td colSpan={listFields.length + 1} className="empty">검색 결과가 없습니다.</td></tr>
              )}
            </tbody>
          </table>
        </div>

        <div className="pager">
          <button className="secondary" onClick={() => changePage(page - 1)} disabled={page === 0}>이전</button>
          <span>{page + 1} / {Math.max(1, Math.ceil(total / PAGE_SIZE))}</span>
          <button className="secondary" onClick={() => changePage(page + 1)} disabled={(page + 1) * PAGE_SIZE >= total}>다음</button>
        </div>
      </div>
    </section>
  )
}

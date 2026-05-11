import React, { useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { supabase } from '../lib/supabase.js'

export default function LoginPage() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [message, setMessage] = useState('')
  const [busy, setBusy] = useState(false)
  const navigate = useNavigate()
  const location = useLocation()

  async function handleSubmit(event) {
    event.preventDefault()
    setBusy(true)
    setMessage('')
    const { error } = await supabase.auth.signInWithPassword({ email, password })
    setBusy(false)
    if (error) {
      setMessage(error.message)
      return
    }
    navigate(location.state?.from || '/search')
  }

  return (
    <section className="page narrow">
      <div className="card">
        <h1>로그인</h1>
        <p className="muted">신규 등록·수정은 로그인 계정으로만 가능합니다.</p>
        <form className="stack" onSubmit={handleSubmit}>
          <label className="field"><span>이메일</span><input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required /></label>
          <label className="field"><span>비밀번호</span><input type="password" value={password} onChange={(e) => setPassword(e.target.value)} required /></label>
          {message && <div className="notice danger">{message}</div>}
          <button className="primary" disabled={busy}>{busy ? '확인 중' : '로그인'}</button>
        </form>
        <p className="muted small">계정이 없으면 <Link to="/signup">회원가입</Link>을 진행하세요.</p>
      </div>
    </section>
  )
}

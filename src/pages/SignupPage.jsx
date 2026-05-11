import React, { useState } from 'react'
import { Link } from 'react-router-dom'
import { supabase } from '../lib/supabase.js'

export default function SignupPage() {
  const [fullName, setFullName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [message, setMessage] = useState('')
  const [busy, setBusy] = useState(false)

  async function handleSubmit(event) {
    event.preventDefault()
    setBusy(true)
    setMessage('')
    const { error } = await supabase.auth.signUp({
      email,
      password,
      options: { data: { full_name: fullName } }
    })
    setBusy(false)
    if (error) {
      setMessage(error.message)
      return
    }
    setMessage('회원가입이 접수되었습니다. Supabase Auth 설정에 따라 이메일 인증 후 로그인할 수 있습니다.')
  }

  return (
    <section className="page narrow">
      <div className="card">
        <h1>회원가입</h1>
        <p className="muted">등록자 계정은 자신이 등록한 데이터만 수정할 수 있습니다. 관리자는 모든 데이터를 수정할 수 있습니다.</p>
        <form className="stack" onSubmit={handleSubmit}>
          <label className="field"><span>이름/기관명</span><input value={fullName} onChange={(e) => setFullName(e.target.value)} required /></label>
          <label className="field"><span>이메일</span><input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required /></label>
          <label className="field"><span>비밀번호</span><input type="password" minLength="6" value={password} onChange={(e) => setPassword(e.target.value)} required /></label>
          {message && <div className="notice">{message}</div>}
          <button className="primary" disabled={busy}>{busy ? '처리 중' : '회원가입'}</button>
        </form>
        <p className="muted small">이미 계정이 있으면 <Link to="/login">로그인</Link>하세요.</p>
      </div>
    </section>
  )
}

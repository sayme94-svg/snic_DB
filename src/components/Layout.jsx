import React from 'react'
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom'
import { useAuth } from '../lib/auth.jsx'

export default function Layout() {
  const { user, profile, isAdmin, signOut } = useAuth()
  const navigate = useNavigate()

  async function handleLogout() {
    await signOut()
    navigate('/search')
  }

  return (
    <div className="app-shell">
      <header className="topbar">
        <Link to="/search" className="brand">
          <span className="brand-mark">상생</span>
          <span>
            <strong>성남상생협동조합</strong>
            <small>입주기업 DB</small>
          </span>
        </Link>
        <nav className="nav">
          <NavLink to="/search">검색</NavLink>
          <NavLink to="/register">신규 등록</NavLink>
          {isAdmin && <NavLink to="/admin">관리자</NavLink>}
          {!user && <NavLink to="/login">로그인</NavLink>}
          {!user && <NavLink to="/signup">회원가입</NavLink>}
          {user && <button className="link-button" onClick={handleLogout}>로그아웃</button>}
        </nav>
        {user && (
          <div className="user-chip">
            {profile?.full_name || user.email}
            {isAdmin && <b>관리자</b>}
          </div>
        )}
      </header>
      <main>
        <Outlet />
      </main>
    </div>
  )
}

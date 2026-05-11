-- 첫 관리자 계정 지정 템플릿
-- 1) 웹앱 /signup에서 관리자 이메일로 회원가입
-- 2) Supabase SQL Editor에서 아래 이메일을 실제 관리자 이메일로 바꿔 실행

update public.profiles
set role = 'admin', updated_at = now()
where email = '관리자이메일@example.com';

-- 확인
select id, email, full_name, role, created_at
from public.profiles
where role = 'admin';

# 성남상생협동조합 입주기업 DB 웹앱

업로드된 `산단입주기업전체리스트(3).xlsx`의 34개 필드 구조를 기준으로 만든 웹브라우저용 기업 DB입니다.

## 구현 기능

- 웹브라우저 기업 검색 화면
- 신규 등록 화면 분리
- 회원가입/로그인 화면 분리
- 등록자 본인 및 관리자만 데이터 수정 가능
- 관리자 전용 필드 관리 화면
  - DB 필드명 수정
  - 신규 필드 추가
  - 필수 입력 필드 지정
  - 검색 필드/목록 노출 필드 지정
  - 필드 활성/비활성 관리
- 관리자 전용 전체 DB 엑셀 다운로드
- 성남상생협동조합 대표 배경 이미지 포함
- Supabase + Vercel 무료 운영 구조

## 폴더 구조

```text
src/                 웹앱 소스
supabase/            DB 생성 및 초기 데이터 SQL
data/                엑셀에서 추출한 필드/기업 데이터 JSON
scripts/             Supabase 대량 등록 스크립트
public/              배경 이미지 등 정적 파일
```

## 1. Supabase DB 만들기

1. Supabase에서 새 프로젝트 생성
2. SQL Editor에서 아래 파일을 순서대로 실행

```text
supabase/01_schema.sql
supabase/02_seed_fields_from_excel.sql
```

기존 엑셀 데이터 4,031건까지 바로 넣으려면 이어서 실행합니다.

```text
supabase/03_seed_records_from_excel.sql
```

SQL Editor에서 대용량 실행이 불편하면 아래 스크립트를 사용합니다.

```bash
npm install
cp .env.example .env
# .env에 SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY 입력
npm run import:seed
```

## 2. 첫 관리자 계정 만들기

1. 웹앱 `/signup`에서 관리자 이메일로 회원가입
2. Supabase SQL Editor에서 아래 파일의 이메일을 수정 후 실행

```text
supabase/04_first_admin_template.sql
```

예시:

```sql
update public.profiles
set role = 'admin', updated_at = now()
where email = 'admin@example.com';
```

## 3. 로컬에서 확인

```bash
npm install
cp .env.example .env
```

`.env`에 Supabase Project URL과 anon key를 입력합니다.

```text
VITE_SUPABASE_URL=https://프로젝트ID.supabase.co
VITE_SUPABASE_ANON_KEY=anon public key
```

실행:

```bash
npm run dev
```

브라우저에서 표시되는 주소로 접속합니다.

## 4. Vercel 배포

1. 이 폴더를 GitHub 저장소에 업로드
2. Vercel에서 `Import Project`
3. Framework Preset은 `Vite`
4. Environment Variables에 아래 2개 등록

```text
VITE_SUPABASE_URL
VITE_SUPABASE_ANON_KEY
```

5. Deploy 실행

## 5. 운영 권한 구조

| 기능 | 비로그인 | 일반 회원 | 관리자 |
|---|---:|---:|---:|
| 검색 | 가능 | 가능 | 가능 |
| 신규 등록 | 불가 | 가능 | 가능 |
| 본인 등록 데이터 수정 | 불가 | 가능 | 가능 |
| 타인 등록 데이터 수정 | 불가 | 불가 | 가능 |
| 필드 추가/수정 | 불가 | 불가 | 가능 |
| 엑셀 다운로드 | 불가 | 불가 | 가능 |

## 6. 운영 메모

- 기존 엑셀에서 가져온 데이터는 `created_by`가 비어 있으므로 관리자만 수정할 수 있습니다.
- 새로 등록한 데이터는 등록자 계정이 `created_by`로 저장됩니다.
- 운영 중에는 관리자 화면에서 `key` 변경보다 `필드명`, `필수`, `검색`, `목록`, `활성` 설정 변경을 권장합니다.
- 개인정보성 항목을 공개 검색에서 제외하려면 관리자 화면에서 해당 필드의 `목록` 체크를 해제하고, 필요시 `검색` 체크도 해제하세요.

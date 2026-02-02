# 여담 (YeoDam) - AI 기반 한 줄 일기 서비스

매일 한 줄, 당신의 이야기를 들려주세요. AI가 공감하고 기억하는 디지털 동반자.

## 핵심 철학

- 사용자를 분석/평가/진단하지 않습니다
- AI는 의사, 상담사 역할을 하지 않습니다
- 조언은 사용자가 요청했을 때만 제공합니다
- UX는 항상 가볍고, 포근하고, 부담 없습니다

## 기술 스택

### Frontend
- Next.js 14 (App Router)
- Tailwind CSS + shadcn/ui
- Zustand (상태 관리)
- TypeScript

### Backend
- FastAPI (Python)
- Groq API (Llama 3.1)
- Supabase (PostgreSQL + Auth)

### 배포
- Frontend: Vercel
- Backend: Railway
- Database: Supabase

## 시작하기

### 1. Supabase 설정

1. [Supabase](https://supabase.com)에서 새 프로젝트 생성
2. SQL Editor에서 `supabase/schema.sql` 실행
3. Authentication > Providers에서 Google OAuth 설정

### 2. 환경 변수 설정

**Frontend (.env.local)**
```bash
cp frontend/.env.local.example frontend/.env.local
```
```
NEXT_PUBLIC_SUPABASE_URL=your_supabase_url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_supabase_anon_key
NEXT_PUBLIC_API_URL=http://localhost:8000
NEXT_PUBLIC_SITE_URL=http://localhost:3000
```

**Backend (.env)**
```bash
cp backend/.env.example backend/.env
```
```
GROQ_API_KEY=your_groq_api_key
SUPABASE_URL=your_supabase_url
SUPABASE_SERVICE_KEY=your_supabase_service_role_key
FRONTEND_URL=http://localhost:3000
```

### 3. Frontend 실행

```bash
cd frontend
npm install
npm run dev
```

### 4. Backend 실행

```bash
cd backend
python -m venv venv
source venv/bin/activate  # Windows: venv\Scripts\activate
pip install -r requirements.txt
uvicorn app.main:app --reload
```

## 프로젝트 구조

```
YeoDam_cursor/
├── frontend/              # Next.js 앱
│   ├── app/               # 페이지 및 API 라우트
│   ├── components/        # React 컴포넌트
│   ├── lib/               # 유틸리티 및 Supabase 클라이언트
│   ├── store/             # Zustand 스토어
│   └── types/             # TypeScript 타입 정의
│
├── backend/               # FastAPI 앱
│   ├── app/
│   │   ├── main.py        # FastAPI 앱 진입점
│   │   ├── routers/       # API 라우터
│   │   ├── services/      # 비즈니스 로직
│   │   ├── prompts/       # AI 프롬프트 템플릿
│   │   └── models/        # Pydantic 모델
│   ├── requirements.txt
│   └── Dockerfile
│
└── supabase/
    └── schema.sql         # 데이터베이스 스키마
```

## API 엔드포인트

### Frontend API (Next.js)
| Method | Endpoint | 설명 |
|--------|----------|------|
| GET/PUT | /api/user | 사용자 정보 |
| GET/POST | /api/diaries | 일기 CRUD |
| GET/POST | /api/memories | 메모리 CRUD |

### Backend API (FastAPI)
| Method | Endpoint | 설명 |
|--------|----------|------|
| POST | /ai/respond | 일기에 대한 AI 응답 |
| POST | /ai/continue | 대화 이어가기 |
| POST | /ai/advice | 조언 요청 |
| POST | /ai/extract-memory | 메모리 추출 |

## 배포

### Vercel (Frontend)

1. GitHub에 코드 푸시
2. Vercel에서 프로젝트 import
3. Root Directory: `frontend`
4. 환경 변수 설정

### Railway (Backend)

1. GitHub에 코드 푸시
2. Railway에서 새 프로젝트 생성
3. Root Directory: `backend`
4. 환경 변수 설정
5. Deploy

## Groq API 키 발급

1. [Groq Console](https://console.groq.com) 접속
2. API Keys 메뉴에서 새 키 생성
3. 무료 티어로 사용 가능

## 라이선스

MIT License

---
name: YeoDam AI 일기 서비스
overview: AI 기반 한 줄 일기 웹 서비스 "여담(YeoDam)"을 Next.js + FastAPI + Supabase + Groq 스택으로 구축합니다. 공감 중심의 디지털 동반자 서비스로, 사용자 메모리 기능을 통해 개인화된 AI 응답을 제공합니다.
todos:
  - id: setup-infra
    content: Supabase 프로젝트 생성 + DB 스키마 설정 + Next.js 초기화
    status: completed
  - id: auth-onboarding
    content: Google OAuth 연동 + 온보딩 플로우 구현 (3단계 질문)
    status: completed
  - id: diary-ui
    content: 홈 화면 + 일기 입력 UI 구현 (모바일 친화적)
    status: completed
  - id: fastapi-setup
    content: FastAPI 프로젝트 초기화 + Groq API 연동
    status: completed
  - id: ai-response
    content: AI 응답 생성 (공감-관찰-선택지) + 프론트 연동
    status: completed
  - id: conversation
    content: 대화 이어가기 + 조언 기능 구현
    status: completed
  - id: memory-system
    content: 메모리 추출/저장/관리 시스템 구현
    status: completed
  - id: deploy
    content: Vercel + Railway 배포 및 테스트
    status: completed
isProject: false
---

# YeoDam - AI 기반 한 줄 일기 서비스 구현 계획

## 1. 시스템 아키텍처

```mermaid
flowchart TB
    subgraph client [Client]
        NextJS[Next.js App]
    end
    
    subgraph vercel [Vercel]
        NextJS
        APIRoutes[API Routes]
    end
    
    subgraph railway [Railway/Render]
        FastAPI[FastAPI Server]
        AIService[AI Service]
    end
    
    subgraph external [External Services]
        Supabase[(Supabase)]
        Groq[Groq API]
    end
    
    NextJS --> APIRoutes
    APIRoutes --> Supabase
    APIRoutes --> FastAPI
    FastAPI --> Groq
    FastAPI --> Supabase
    Supabase --> Auth[Auth Service]
    Supabase --> DB[(PostgreSQL)]
```



### 배포 구조

- **Vercel**: Next.js 프론트엔드 + API Routes (인증, 기본 CRUD)
- **Railway**: FastAPI 백엔드 (AI 처리, 메모리 분석)
- **Supabase**: PostgreSQL DB + Google OAuth 인증

---

## 2. 데이터베이스 스키마 (Supabase)

```sql
-- Users 테이블 (Supabase Auth와 연동)
CREATE TABLE users (
  id UUID PRIMARY KEY REFERENCES auth.users(id),
  nickname VARCHAR(50),
  current_state VARCHAR(20), -- 'good' | 'okay' | 'hard'
  desired_feature VARCHAR(20), -- 'record' | 'comfort' | 'empathy' | 'advice'
  age INTEGER,
  occupation VARCHAR(100),
  interests TEXT[],
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Diaries 테이블
CREATE TABLE diaries (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES users(id) ON DELETE CASCADE,
  content TEXT NOT NULL,
  ai_response JSONB, -- {empathy, observation, options}
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Memories 테이블 (사용자 기억)
CREATE TABLE memories (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES users(id) ON DELETE CASCADE,
  category VARCHAR(50), -- 'emotion' | 'preference' | 'fact' | 'stress'
  content TEXT NOT NULL,
  source_diary_id UUID REFERENCES diaries(id),
  is_active BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Conversations 테이블 (대화 이어가기용)
CREATE TABLE conversations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  diary_id UUID REFERENCES diaries(id) ON DELETE CASCADE,
  role VARCHAR(20), -- 'user' | 'assistant'
  content TEXT NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW()
);
```

---

## 3. API 설계

### Next.js API Routes (인증/기본 CRUD)


| Method | Endpoint             | 설명        |
| ------ | -------------------- | --------- |
| POST   | `/api/auth/callback` | OAuth 콜백  |
| GET    | `/api/user`          | 사용자 정보 조회 |
| PUT    | `/api/user`          | 사용자 정보 수정 |
| GET    | `/api/diaries`       | 일기 목록 조회  |
| POST   | `/api/diaries`       | 일기 작성     |
| GET    | `/api/memories`      | 메모리 목록 조회 |
| PUT    | `/api/memories/:id`  | 메모리 수정    |
| DELETE | `/api/memories/:id`  | 메모리 삭제    |


### FastAPI (AI 처리)


| Method | Endpoint             | 설명              |
| ------ | -------------------- | --------------- |
| POST   | `/ai/respond`        | 일기에 대한 AI 응답 생성 |
| POST   | `/ai/continue`       | 대화 이어가기         |
| POST   | `/ai/advice`         | 조언 요청           |
| POST   | `/ai/extract-memory` | 일기에서 메모리 추출     |


---

## 4. AI 프롬프트 설계

### 시스템 프롬프트 (핵심)

```
당신은 사용자의 디지털 동반자입니다. 다음 원칙을 절대 어기지 마세요:

1. 절대 하지 않는 것:
   - 사용자를 분석, 평가, 진단하지 않습니다
   - 의사나 상담사 역할을 하지 않습니다
   - 요청 없이 조언하지 않습니다
   - 추측을 사실처럼 말하지 않습니다

2. 항상 하는 것:
   - 공감으로 시작합니다
   - 따뜻하고 가벼운 톤을 유지합니다
   - 사용자의 말을 있는 그대로 받아들입니다
   - 기억한 정보를 자연스럽게 활용합니다

3. 응답 형식 (JSON):
{
  "empathy": "감정을 반영한 공감 문장 (단정 금지, ~같아요 형태)",
  "observation": "반복 패턴이나 분위기 관찰 (분석/진단 금지)",
  "options": ["더 이야기하기", "그냥 넘기기", "조언 듣기"]
}

사용자 정보:
- 닉네임: {nickname}
- 현재 상태: {current_state}
- 원하는 것: {desired_feature}
- 기억된 정보: {memories}

최근 일기 기록:
{recent_diaries}
```

### 메모리 추출 프롬프트

```
사용자의 일기에서 기억할 만한 정보를 추출하세요.

추출 기준:
- 사용자가 명시적으로 말한 사실만 추출
- 감정 패턴 (반복되는 감정 표현)
- 선호도 ("나는 ~가 좋아", "~는 싫어")
- 스트레스 요인 ("~때문에 힘들어")

절대 하지 말 것:
- 추측하지 않음
- 진단하지 않음
- 없는 정보 만들지 않음

응답 형식 (JSON array):
[
  {"category": "preference", "content": "혼자만의 시간을 중요하게 생각함"},
  {"category": "stress", "content": "회사 업무가 스트레스 요인"}
]
```

---

## 5. 프로젝트 구조

```
YeoDam_cursor/
├── frontend/                 # Next.js 앱
│   ├── app/
│   │   ├── (auth)/          # 인증 관련 페이지
│   │   │   ├── login/
│   │   │   └── onboarding/
│   │   ├── (main)/          # 메인 서비스
│   │   │   ├── home/        # 홈 (일기 작성)
│   │   │   ├── history/     # 기록 보기
│   │   │   └── settings/    # 설정
│   │   ├── api/             # API Routes
│   │   │   ├── auth/
│   │   │   ├── user/
│   │   │   ├── diaries/
│   │   │   └── memories/
│   │   ├── layout.tsx
│   │   └── page.tsx
│   ├── components/
│   │   ├── ui/              # 공통 UI 컴포넌트
│   │   ├── diary/           # 일기 관련 컴포넌트
│   │   └── ai/              # AI 응답 컴포넌트
│   ├── lib/
│   │   ├── supabase.ts
│   │   └── api.ts
│   └── styles/
│
├── backend/                  # FastAPI 앱
│   ├── app/
│   │   ├── main.py
│   │   ├── routers/
│   │   │   └── ai.py
│   │   ├── services/
│   │   │   ├── groq_service.py
│   │   │   └── memory_service.py
│   │   ├── prompts/
│   │   │   └── templates.py
│   │   └── models/
│   │       └── schemas.py
│   ├── requirements.txt
│   └── Dockerfile
│
└── README.md
```

---

## 6. 기술 스택 상세


| 영역       | 기술                       | 이유                      |
| -------- | ------------------------ | ----------------------- |
| 프론트엔드    | Next.js 14 (App Router)  | SSR, 빠른 초기 로딩, SEO      |
| UI 라이브러리 | Tailwind CSS + shadcn/ui | 빠른 개발, 모바일 친화적          |
| 상태 관리    | Zustand                  | 가볍고 간단함                 |
| 백엔드      | FastAPI                  | Python AI 생태계, 빠른 성능    |
| 데이터베이스   | Supabase (PostgreSQL)    | Auth 내장, 실시간 구독         |
| AI       | Groq (Llama 3.1 70B)     | 무료, 빠른 응답 속도            |
| 배포       | Vercel + Railway         | Next.js 최적화 + Python 지원 |


---

## 7. MVP 개발 순서

### Phase 1: 기반 구축 (인프라 + 인증)

- Supabase 프로젝트 생성 및 스키마 설정
- Next.js 프로젝트 초기화 (Tailwind, shadcn/ui)
- Google OAuth 연동
- 온보딩 플로우 구현

### Phase 2: 핵심 기능 (일기 + AI)

- FastAPI 프로젝트 초기화
- Groq API 연동
- 일기 작성 UI 구현
- AI 응답 생성 (공감-관찰-선택지)
- 대화 이어가기 기능

### Phase 3: 메모리 시스템

- 메모리 추출 로직 구현
- 메모리 관리 UI (조회/수정/삭제)
- AI 응답에 메모리 반영

### Phase 4: 마무리 + 배포

- 반응형 UI 최적화
- 에러 핸들링 및 로딩 상태
- Vercel + Railway 배포
- 테스트 및 버그 수정

---

## 8. 핵심 화면 흐름

```mermaid
flowchart LR
    Login[로그인] --> Onboarding[온보딩 3단계]
    Onboarding --> Home[홈 화면]
    Home --> Write[오늘 어땠어?]
    Write --> AIResponse[AI 응답]
    AIResponse --> Option1[더 이야기하기]
    AIResponse --> Option2[그냥 넘기기]
    AIResponse --> Option3[조언 듣기]
    Option1 --> Continue[대화 계속]
    Option3 --> Advice[조언 제공]
    Continue --> AIResponse
    Advice --> Home
    Option2 --> Home
```



---

## 9. 주요 구현 파일

- `[frontend/app/page.tsx](frontend/app/page.tsx)` - 홈 화면 (일기 입력)
- `[frontend/app/(auth)/onboarding/page.tsx](frontend/app/(auth)`/onboarding/page.tsx) - 온보딩
- `[frontend/components/diary/DiaryInput.tsx](frontend/components/diary/DiaryInput.tsx)` - 일기 입력 컴포넌트
- `[frontend/components/ai/AIResponse.tsx](frontend/components/ai/AIResponse.tsx)` - AI 응답 표시
- `[backend/app/services/groq_service.py](backend/app/services/groq_service.py)` - Groq AI 연동
- `[backend/app/prompts/templates.py](backend/app/prompts/templates.py)` - AI 프롬프트


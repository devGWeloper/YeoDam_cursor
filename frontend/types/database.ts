// Database Types
export type CurrentState = 'good' | 'okay' | 'hard'
export type DesiredFeature = 'record' | 'comfort' | 'empathy' | 'advice'
export type MemoryCategory = 'emotion' | 'preference' | 'fact' | 'stress'
export type ConversationRole = 'user' | 'assistant'

export interface User {
  id: string
  nickname: string | null
  current_state: CurrentState | null
  desired_feature: DesiredFeature | null
  age: number | null
  occupation: string | null
  interests: string[] | null
  onboarding_completed: boolean
  created_at: string
  updated_at: string
}

export interface Diary {
  id: string
  user_id: string
  content: string
  ai_response: AIResponse | null
  created_at: string
}

export interface AIResponse {
  empathy: string
  observation: string
  options: string[]
}

export interface Memory {
  id: string
  user_id: string
  category: MemoryCategory
  content: string
  source_diary_id: string | null
  is_active: boolean
  created_at: string
  updated_at: string
}

export interface Conversation {
  id: string
  diary_id: string
  role: ConversationRole
  content: string
  created_at: string
}

// API Request/Response Types
export interface CreateDiaryRequest {
  content: string
}

export interface UpdateUserRequest {
  nickname?: string
  current_state?: CurrentState
  desired_feature?: DesiredFeature
  age?: number
  occupation?: string
  interests?: string[]
  onboarding_completed?: boolean
}

export interface AIRespondRequest {
  diary_id: string
  content: string
  user_id: string
}

export interface AIContinueRequest {
  diary_id: string
  message: string
  user_id: string
}

export interface AIAdviceRequest {
  diary_id: string
  user_id: string
}

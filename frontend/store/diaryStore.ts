import { create } from 'zustand'
import { Diary, AIResponse, Conversation } from '@/types/database'

interface DiaryState {
  currentDiary: Diary | null
  diaries: Diary[]
  conversations: Conversation[]
  isLoading: boolean
  isAIResponding: boolean
  aiError: boolean  // AI 응답 실패 상태
  
  setCurrentDiary: (diary: Diary | null) => void
  setDiaries: (diaries: Diary[]) => void
  addDiary: (diary: Diary) => void
  updateDiaryAIResponse: (diaryId: string, response: AIResponse) => void
  setConversations: (conversations: Conversation[]) => void
  addConversation: (conversation: Conversation) => void
  setLoading: (loading: boolean) => void
  setAIResponding: (responding: boolean) => void
  setAIError: (error: boolean) => void
  reset: () => void
}

export const useDiaryStore = create<DiaryState>((set) => ({
  currentDiary: null,
  diaries: [],
  conversations: [],
  isLoading: false,
  isAIResponding: false,
  aiError: false,

  setCurrentDiary: (currentDiary) => set({ currentDiary }),
  setDiaries: (diaries) => set({ diaries }),
  addDiary: (diary) =>
    set((state) => ({
      diaries: [diary, ...state.diaries],
      currentDiary: diary,
    })),
  updateDiaryAIResponse: (diaryId, response) =>
    set((state) => ({
      diaries: state.diaries.map((d) =>
        d.id === diaryId ? { ...d, ai_response: response } : d
      ),
      currentDiary:
        state.currentDiary?.id === diaryId
          ? { ...state.currentDiary, ai_response: response }
          : state.currentDiary,
    })),
  setConversations: (conversations) => set({ conversations }),
  addConversation: (conversation) =>
    set((state) => ({
      conversations: [...state.conversations, conversation],
    })),
  setLoading: (isLoading) => set({ isLoading }),
  setAIResponding: (isAIResponding) => set({ isAIResponding }),
  setAIError: (aiError) => set({ aiError }),
  reset: () =>
    set({
      currentDiary: null,
      conversations: [],
      isAIResponding: false,
      aiError: false,
    }),
}))

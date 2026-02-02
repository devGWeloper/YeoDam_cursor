'use client'

import { useState, useEffect } from 'react'
import { User, Diary } from '@/types/database'
import DiaryInput from '@/components/diary/DiaryInput'
import AIResponseCard from '@/components/ai/AIResponseCard'
import ConversationView from '@/components/ai/ConversationView'
import Header from '@/components/Header'
import { useDiaryStore } from '@/store/diaryStore'
import { createClient } from '@/lib/supabase/client'
import { aiAPI } from '@/lib/api'

interface HomeClientProps {
  user: User
  todayDiary: Diary | null
}

export default function HomeClient({ user, todayDiary }: HomeClientProps) {
  const [showConversation, setShowConversation] = useState(false)
  const { currentDiary, setCurrentDiary, reset, isAIResponding, setAIResponding, setAIError } = useDiaryStore()
  const supabase = createClient()
  
  // 미완성 일기 (ai_response가 없는 일기) - 서버에서 가져온 것
  const incompleteDiary = todayDiary && !todayDiary.ai_response ? todayDiary : null

  useEffect(() => {
    // ai_response가 있는 일기만 currentDiary로 설정
    if (todayDiary && todayDiary.ai_response) {
      setCurrentDiary(todayDiary)
    }
    
    return () => reset()
  }, [todayDiary, setCurrentDiary, reset])

  // 실제로 표시할 일기: currentDiary가 있고 ai_response가 있을 때만
  const diary = currentDiary?.ai_response ? currentDiary : null
  const hasAIResponse = diary?.ai_response !== null

  // 미완성 일기 AI 응답 재시도
  const handleRetryIncomplete = async () => {
    if (!incompleteDiary) return
    
    setAIError(false)
    setAIResponding(true)
    
    try {
      const { data: { session } } = await supabase.auth.getSession()
      if (!session?.access_token) throw new Error('인증 필요')
      
      const aiResponse = await aiAPI.respond(
        {
          diary_id: incompleteDiary.id,
          content: incompleteDiary.content,
          user_id: user.id,
        },
        session.access_token
      )
      
      // AI 응답 저장
      await supabase
        .from('diaries')
        .update({ ai_response: aiResponse })
        .eq('id', incompleteDiary.id)
      
      // UI 업데이트 - 이제 완성된 일기로 표시
      setCurrentDiary({ ...incompleteDiary, ai_response: aiResponse })
      setAIError(false)
    } catch (error) {
      console.error('AI 응답 재시도 오류:', error)
      setAIError(true)
    } finally {
      setAIResponding(false)
    }
  }

  const getGreeting = () => {
    const hour = new Date().getHours()
    const name = user.nickname || '친구'
    
    if (hour < 12) return `좋은 아침이에요, ${name}`
    if (hour < 18) return `안녕하세요, ${name}`
    return `수고했어요, ${name}`
  }

  const handleDiarySubmitted = (newDiary: Diary) => {
    setCurrentDiary(newDiary)
  }

  const handleOptionSelect = (option: string) => {
    if (option === '더 이야기하기') {
      setShowConversation(true)
    } else if (option === '그냥 넘기기') {
      // 그냥 넘기기 - 상태 유지
    } else if (option === '조언 듣기') {
      setShowConversation(true)
    }
  }

  const handleNewDiary = () => {
    reset()
  }

  if (showConversation && diary) {
    return (
      <div className="min-h-screen bg-gradient-to-b from-amber-50 to-orange-50">
        <Header user={user} />
        <ConversationView
          diary={diary}
          user={user}
          onBack={() => setShowConversation(false)}
        />
      </div>
    )
  }

  // 방금 제출해서 AI 응답 대기 중인 상태
  const isWaitingForAI = currentDiary && !currentDiary.ai_response && isAIResponding

  return (
    <div className="min-h-screen bg-gradient-to-b from-amber-50 to-orange-50">
      <Header user={user} />
      
      <main className="max-w-lg mx-auto px-4 pt-6 pb-20">
        {/* 인사말 */}
        <div className="text-center mb-8">
          <h1 className="text-xl font-medium text-gray-700">{getGreeting()}</h1>
          {!diary && !isWaitingForAI && (
            <p className="text-gray-500 mt-2">오늘은 어떤 하루였나요?</p>
          )}
        </div>

        {/* AI 응답 대기 중 (방금 제출한 일기) */}
        {isWaitingForAI ? (
          <div className="space-y-4">
            <div className="bg-white/80 backdrop-blur-sm rounded-2xl p-4 shadow-sm">
              <p className="text-gray-700">{currentDiary.content}</p>
            </div>
            <div className="flex items-center justify-center py-8">
              <div className="animate-pulse flex items-center gap-2 text-gray-500">
                <div className="w-2 h-2 bg-amber-400 rounded-full animate-bounce" />
                <div className="w-2 h-2 bg-amber-400 rounded-full animate-bounce delay-100" />
                <div className="w-2 h-2 bg-amber-400 rounded-full animate-bounce delay-200" />
                <span className="ml-2">생각하고 있어요...</span>
              </div>
            </div>
          </div>
        ) : diary && hasAIResponse ? (
          /* 완성된 일기 + AI 응답 */
          <div className="space-y-4">
            {/* 오늘 쓴 일기 표시 */}
            <div className="bg-white/80 backdrop-blur-sm rounded-2xl p-4 shadow-sm">
              <p className="text-sm text-gray-500 mb-2">오늘의 일기</p>
              <p className="text-gray-700">{diary.content}</p>
            </div>
            
            {/* AI 응답 */}
            <AIResponseCard 
              response={diary.ai_response!} 
              onOptionSelect={handleOptionSelect}
            />

            {/* 새 일기 작성 버튼 */}
            <button
              onClick={handleNewDiary}
              className="w-full py-3 text-amber-600 text-sm hover:text-amber-700 transition-colors"
            >
              다른 이야기도 쓰고 싶어요
            </button>
          </div>
        ) : (
          /* 초기 화면: 일기 입력 + 미완성 일기 재시도 옵션 */
          <div className="space-y-4">
            {/* 미완성 일기가 있으면 알림 배너 표시 */}
            {incompleteDiary && (
              <div className="bg-amber-50 border border-amber-200 rounded-2xl p-4">
                <p className="text-sm text-amber-800 mb-2">
                  이전에 작성하던 일기가 있어요
                </p>
                <p className="text-xs text-amber-600 mb-3 line-clamp-2">
                  "{incompleteDiary.content}"
                </p>
                <button
                  onClick={handleRetryIncomplete}
                  disabled={isAIResponding}
                  className="text-sm text-amber-600 font-medium hover:text-amber-700 disabled:opacity-50"
                >
                  {isAIResponding ? '요청 중...' : '이어서 응답 받기 →'}
                </button>
              </div>
            )}
            
            {/* 일기 입력 */}
            <DiaryInput onSubmit={handleDiarySubmitted} userId={user.id} />
          </div>
        )}
      </main>
    </div>
  )
}

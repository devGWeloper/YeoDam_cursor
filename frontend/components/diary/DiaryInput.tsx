'use client'

import { useState, useRef, useEffect } from 'react'
import { createClient } from '@/lib/supabase/client'
import { Diary } from '@/types/database'
import { Textarea } from '@/components/ui/textarea'
import { aiAPI } from '@/lib/api'
import { useDiaryStore } from '@/store/diaryStore'

interface DiaryInputProps {
  onSubmit: (diary: Diary) => void
  userId: string
}

export default function DiaryInput({ onSubmit, userId }: DiaryInputProps) {
  const [content, setContent] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [isFocused, setIsFocused] = useState(false)
  const textareaRef = useRef<HTMLTextAreaElement>(null)
  const supabase = createClient()
  const { setAIResponding, setAIError } = useDiaryStore()

  useEffect(() => {
    // 자동 포커스
    if (textareaRef.current) {
      textareaRef.current.focus()
    }
  }, [])

  const handleSubmit = async () => {
    if (!content.trim() || isSubmitting) return

    setIsSubmitting(true)
    setAIError(false)

    try {
      // 1. 일기 저장
      const { data: diary, error } = await supabase
        .from('diaries')
        .insert({
          user_id: userId,
          content: content.trim(),
        })
        .select()
        .single()

      if (error) throw error

      // 일단 UI 업데이트
      onSubmit(diary)
      setContent('')

      // 2. AI 응답 요청 (백그라운드)
      setAIResponding(true)
      const { data: { session } } = await supabase.auth.getSession()
      if (session?.access_token) {
        try {
          const aiResponse = await aiAPI.respond(
            {
              diary_id: diary.id,
              content: diary.content,
              user_id: userId,
            },
            session.access_token
          )

          // 3. AI 응답 저장
          await supabase
            .from('diaries')
            .update({ ai_response: aiResponse })
            .eq('id', diary.id)

          // 4. UI 업데이트
          onSubmit({ ...diary, ai_response: aiResponse })
          setAIError(false)
        } catch (aiError) {
          console.error('AI 응답 오류:', aiError)
          setAIError(true)
          // AI 응답 실패해도 일기는 저장됨
        } finally {
          setAIResponding(false)
        }
      } else {
        setAIResponding(false)
        setAIError(true)
      }
    } catch (error) {
      console.error('일기 저장 오류:', error)
      setAIResponding(false)
      setAIError(true)
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleKeyDown = (e: React.KeyboardEvent) => {
    // Shift+Enter는 줄바꿈, Enter만 누르면 제출
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      handleSubmit()
    }
  }

  return (
    <div 
      className={`
        relative bg-white rounded-3xl shadow-lg transition-all duration-300
        ${isFocused ? 'shadow-xl ring-2 ring-amber-200' : ''}
      `}
    >
      <div className="p-6">
        <p className="text-center text-lg font-medium text-gray-600 mb-4">
          오늘 어땠어?
        </p>
        
        <Textarea
          ref={textareaRef}
          value={content}
          onChange={(e) => setContent(e.target.value)}
          onKeyDown={handleKeyDown}
          onFocus={() => setIsFocused(true)}
          onBlur={() => setIsFocused(false)}
          placeholder="한 줄이어도 좋아요..."
          className="
            min-h-[120px] resize-none border-0 shadow-none
            text-lg text-center placeholder:text-gray-300
            focus:ring-0 focus-visible:ring-0
            bg-transparent
          "
          disabled={isSubmitting}
        />

        {content.trim() && (
          <div className="mt-4 flex justify-center">
            <button
              onClick={handleSubmit}
              disabled={isSubmitting}
              className="
                px-6 py-2 bg-gradient-to-r from-amber-400 to-orange-400 
                text-white rounded-full font-medium
                hover:from-amber-500 hover:to-orange-500
                disabled:opacity-50 disabled:cursor-not-allowed
                transition-all duration-200
                shadow-md hover:shadow-lg
              "
            >
              {isSubmitting ? '보내는 중...' : '기록하기'}
            </button>
          </div>
        )}

        <p className="text-xs text-center text-gray-400 mt-4">
          Enter로 바로 기록해요
        </p>
      </div>
    </div>
  )
}

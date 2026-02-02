'use client'

import { useState, useEffect, useRef } from 'react'
import { createClient } from '@/lib/supabase/client'
import { Diary, User, Conversation } from '@/types/database'
import { Textarea } from '@/components/ui/textarea'
import { Button } from '@/components/ui/button'
import { aiAPI } from '@/lib/api'

interface ConversationViewProps {
  diary: Diary
  user: User
  onBack: () => void
}

export default function ConversationView({ diary, user, onBack }: ConversationViewProps) {
  const [conversations, setConversations] = useState<Conversation[]>([])
  const [message, setMessage] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const [isAdviceMode, setIsAdviceMode] = useState(false)
  const messagesEndRef = useRef<HTMLDivElement>(null)
  const supabase = createClient()

  useEffect(() => {
    loadConversations()
  }, [diary.id])

  useEffect(() => {
    scrollToBottom()
  }, [conversations])

  const loadConversations = async () => {
    const { data } = await supabase
      .from('conversations')
      .select('*')
      .eq('diary_id', diary.id)
      .order('created_at', { ascending: true })

    if (data) {
      setConversations(data)
    }
  }

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }

  const handleSend = async () => {
    if (!message.trim() || isLoading) return

    const userMessage = message.trim()
    setMessage('')
    setIsLoading(true)

    try {
      // 사용자 메시지 저장
      const { data: userConv } = await supabase
        .from('conversations')
        .insert({
          diary_id: diary.id,
          role: 'user',
          content: userMessage,
        })
        .select()
        .single()

      if (userConv) {
        setConversations(prev => [...prev, userConv])
      }

      // AI 응답 요청
      const { data: { session } } = await supabase.auth.getSession()
      if (session?.access_token) {
        const response = await aiAPI.continue(
          {
            diary_id: diary.id,
            message: userMessage,
            user_id: user.id,
          },
          session.access_token
        )

        // AI 응답 저장
        const { data: aiConv } = await supabase
          .from('conversations')
          .insert({
            diary_id: diary.id,
            role: 'assistant',
            content: response.response,
          })
          .select()
          .single()

        if (aiConv) {
          setConversations(prev => [...prev, aiConv])
        }
      }
    } catch (error) {
      console.error('대화 오류:', error)
    } finally {
      setIsLoading(false)
    }
  }

  const handleAdvice = async () => {
    if (isLoading) return
    
    setIsLoading(true)
    setIsAdviceMode(true)

    try {
      const { data: { session } } = await supabase.auth.getSession()
      if (session?.access_token) {
        const response = await aiAPI.advice(
          {
            diary_id: diary.id,
            user_id: user.id,
          },
          session.access_token
        )

        // 조언 메시지 저장
        const { data: adviceConv } = await supabase
          .from('conversations')
          .insert({
            diary_id: diary.id,
            role: 'assistant',
            content: response.advice,
          })
          .select()
          .single()

        if (adviceConv) {
          setConversations(prev => [...prev, adviceConv])
        }
      }
    } catch (error) {
      console.error('조언 요청 오류:', error)
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <div className="flex flex-col h-[calc(100vh-80px)]">
      {/* 헤더 */}
      <div className="flex items-center gap-3 px-4 py-3 border-b bg-white/80 backdrop-blur-sm">
        <button
          onClick={onBack}
          className="w-8 h-8 flex items-center justify-center rounded-full hover:bg-gray-100"
        >
          ←
        </button>
        <span className="font-medium text-gray-700">대화 이어가기</span>
      </div>

      {/* 메시지 목록 */}
      <div className="flex-1 overflow-y-auto px-4 py-4 space-y-4">
        {/* 원본 일기 */}
        <div className="flex justify-end">
          <div className="max-w-[80%] bg-amber-100 rounded-2xl rounded-br-md px-4 py-3">
            <p className="text-gray-700">{diary.content}</p>
            <p className="text-xs text-gray-400 mt-1">오늘의 일기</p>
          </div>
        </div>

        {/* AI 초기 응답 */}
        {diary.ai_response && (
          <div className="flex justify-start">
            <div className="max-w-[80%] bg-white rounded-2xl rounded-bl-md px-4 py-3 shadow-sm">
              <p className="text-gray-700">{diary.ai_response.empathy}</p>
              {diary.ai_response.observation && (
                <p className="text-sm text-gray-500 mt-2">{diary.ai_response.observation}</p>
              )}
            </div>
          </div>
        )}

        {/* 대화 기록 */}
        {conversations.map((conv) => (
          <div
            key={conv.id}
            className={`flex ${conv.role === 'user' ? 'justify-end' : 'justify-start'}`}
          >
            <div
              className={`max-w-[80%] rounded-2xl px-4 py-3 ${
                conv.role === 'user'
                  ? 'bg-amber-100 rounded-br-md'
                  : 'bg-white rounded-bl-md shadow-sm'
              }`}
            >
              <p className="text-gray-700 whitespace-pre-wrap">{conv.content}</p>
            </div>
          </div>
        ))}

        {/* 로딩 표시 */}
        {isLoading && (
          <div className="flex justify-start">
            <div className="bg-white rounded-2xl rounded-bl-md px-4 py-3 shadow-sm">
              <div className="flex items-center gap-1">
                <div className="w-2 h-2 bg-amber-400 rounded-full animate-bounce" />
                <div className="w-2 h-2 bg-amber-400 rounded-full animate-bounce delay-100" />
                <div className="w-2 h-2 bg-amber-400 rounded-full animate-bounce delay-200" />
              </div>
            </div>
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      {/* 입력 영역 */}
      <div className="border-t bg-white p-4 space-y-3">
        {!isAdviceMode && (
          <Button
            variant="outline"
            onClick={handleAdvice}
            disabled={isLoading}
            className="w-full rounded-full border-blue-300 text-blue-600 hover:bg-blue-50"
          >
            조언 듣기
          </Button>
        )}
        
        <div className="flex gap-2">
          <Textarea
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault()
                handleSend()
              }
            }}
            placeholder="더 이야기하고 싶은 게 있어요?"
            className="flex-1 min-h-[44px] max-h-[120px] resize-none rounded-full px-4 py-3"
            disabled={isLoading}
          />
          <Button
            onClick={handleSend}
            disabled={!message.trim() || isLoading}
            className="h-[44px] w-[44px] rounded-full bg-amber-500 hover:bg-amber-600 p-0"
          >
            <svg
              xmlns="http://www.w3.org/2000/svg"
              fill="none"
              viewBox="0 0 24 24"
              strokeWidth={2}
              stroke="currentColor"
              className="w-5 h-5"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M6 12L3.269 3.126A59.768 59.768 0 0121.485 12 59.77 59.77 0 013.27 20.876L5.999 12zm0 0h7.5"
              />
            </svg>
          </Button>
        </div>
      </div>
    </div>
  )
}

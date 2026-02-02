'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { User, Diary } from '@/types/database'
import Header from '@/components/Header'

interface HistoryClientProps {
  user: User
  diaries: Diary[]
}

export default function HistoryClient({ user, diaries }: HistoryClientProps) {
  const router = useRouter()
  const [selectedDiary, setSelectedDiary] = useState<Diary | null>(null)

  const formatDate = (dateString: string) => {
    const date = new Date(dateString)
    const now = new Date()
    const diff = now.getTime() - date.getTime()
    const days = Math.floor(diff / (1000 * 60 * 60 * 24))

    if (days === 0) return '오늘'
    if (days === 1) return '어제'
    if (days < 7) return `${days}일 전`
    
    return date.toLocaleDateString('ko-KR', {
      month: 'long',
      day: 'numeric',
    })
  }

  const groupDiariesByMonth = () => {
    const groups: { [key: string]: Diary[] } = {}
    
    diaries.forEach((diary) => {
      const date = new Date(diary.created_at)
      const key = `${date.getFullYear()}년 ${date.getMonth() + 1}월`
      
      if (!groups[key]) {
        groups[key] = []
      }
      groups[key].push(diary)
    })

    return groups
  }

  const groupedDiaries = groupDiariesByMonth()

  return (
    <div className="min-h-screen bg-gradient-to-b from-amber-50 to-orange-50">
      <Header user={user} />
      
      <main className="max-w-lg mx-auto px-4 pt-4 pb-20">
        {/* 헤더 */}
        <div className="flex items-center gap-3 mb-6">
          <button
            onClick={() => router.push('/')}
            className="w-8 h-8 flex items-center justify-center rounded-full hover:bg-white/50"
          >
            ←
          </button>
          <h1 className="text-xl font-bold text-gray-800">지난 일기</h1>
        </div>

        {diaries.length === 0 ? (
          <div className="text-center py-12">
            <p className="text-gray-500">아직 작성한 일기가 없어요</p>
            <button
              onClick={() => router.push('/')}
              className="mt-4 text-amber-600 hover:text-amber-700"
            >
              첫 일기 쓰러 가기
            </button>
          </div>
        ) : (
          <div className="space-y-6">
            {Object.entries(groupedDiaries).map(([month, monthDiaries]) => (
              <div key={month}>
                <h2 className="text-sm font-medium text-gray-500 mb-3">{month}</h2>
                <div className="space-y-3">
                  {monthDiaries.map((diary) => (
                    <button
                      key={diary.id}
                      onClick={() => setSelectedDiary(diary)}
                      className="w-full text-left bg-white rounded-2xl p-4 shadow-sm hover:shadow-md transition-shadow"
                    >
                      <p className="text-gray-700 line-clamp-2">{diary.content}</p>
                      <p className="text-xs text-gray-400 mt-2">
                        {formatDate(diary.created_at)}
                      </p>
                    </button>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}
      </main>

      {/* 일기 상세 모달 */}
      {selectedDiary && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50">
          <div className="bg-white rounded-3xl w-full max-w-md max-h-[80vh] overflow-y-auto">
            <div className="sticky top-0 bg-white p-4 border-b flex items-center justify-between">
              <span className="text-sm text-gray-500">
                {new Date(selectedDiary.created_at).toLocaleDateString('ko-KR', {
                  year: 'numeric',
                  month: 'long',
                  day: 'numeric',
                })}
              </span>
              <button
                onClick={() => setSelectedDiary(null)}
                className="w-8 h-8 flex items-center justify-center rounded-full hover:bg-gray-100"
              >
                ✕
              </button>
            </div>
            
            <div className="p-6 space-y-4">
              <p className="text-lg text-gray-700">{selectedDiary.content}</p>
              
              {selectedDiary.ai_response && (
                <div className="mt-6 pt-4 border-t space-y-3">
                  <p className="text-sm font-medium text-gray-500">AI의 말</p>
                  <p className="text-gray-600">{selectedDiary.ai_response.empathy}</p>
                  {selectedDiary.ai_response.observation && (
                    <p className="text-sm text-gray-500">{selectedDiary.ai_response.observation}</p>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

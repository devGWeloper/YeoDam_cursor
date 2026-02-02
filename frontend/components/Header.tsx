'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import { User } from '@/types/database'
import { Button } from '@/components/ui/button'

interface HeaderProps {
  user: User
}

export default function Header({ user }: HeaderProps) {
  const router = useRouter()
  const supabase = createClient()
  const [showMenu, setShowMenu] = useState(false)

  const handleLogout = async () => {
    await supabase.auth.signOut()
    router.push('/login')
  }

  return (
    <header className="sticky top-0 z-50 bg-gradient-to-b from-amber-50 to-transparent backdrop-blur-sm">
      <div className="max-w-lg mx-auto px-4 py-4 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 bg-gradient-to-br from-amber-400 to-orange-400 rounded-full flex items-center justify-center">
            <span className="text-sm">✨</span>
          </div>
          <span className="font-bold text-gray-800">여담</span>
        </div>

        <div className="relative">
          <button
            onClick={() => setShowMenu(!showMenu)}
            className="w-8 h-8 rounded-full bg-amber-100 flex items-center justify-center text-amber-700 hover:bg-amber-200 transition-colors"
          >
            {user.nickname?.charAt(0) || '?'}
          </button>

          {showMenu && (
            <>
              <div 
                className="fixed inset-0 z-40" 
                onClick={() => setShowMenu(false)}
              />
              <div className="absolute right-0 top-10 bg-white rounded-xl shadow-lg border z-50 min-w-[160px] py-2">
                <div className="px-4 py-2 border-b">
                  <p className="font-medium text-gray-800">{user.nickname || '익명'}</p>
                  <p className="text-xs text-gray-500">
                    {user.desired_feature === 'record' && '기록하러 온 사람'}
                    {user.desired_feature === 'comfort' && '위로받으러 온 사람'}
                    {user.desired_feature === 'empathy' && '공감받으러 온 사람'}
                    {user.desired_feature === 'advice' && '조언 듣으러 온 사람'}
                  </p>
                </div>
                <button
                  onClick={() => {
                    setShowMenu(false)
                    router.push('/history')
                  }}
                  className="w-full px-4 py-2 text-left text-sm text-gray-700 hover:bg-gray-50"
                >
                  지난 일기 보기
                </button>
                <button
                  onClick={() => {
                    setShowMenu(false)
                    router.push('/memories')
                  }}
                  className="w-full px-4 py-2 text-left text-sm text-gray-700 hover:bg-gray-50"
                >
                  나의 기억들
                </button>
                <button
                  onClick={() => {
                    setShowMenu(false)
                    router.push('/settings')
                  }}
                  className="w-full px-4 py-2 text-left text-sm text-gray-700 hover:bg-gray-50"
                >
                  설정
                </button>
                <hr className="my-1" />
                <button
                  onClick={handleLogout}
                  className="w-full px-4 py-2 text-left text-sm text-red-500 hover:bg-red-50"
                >
                  로그아웃
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </header>
  )
}

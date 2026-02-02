'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import { User, CurrentState, DesiredFeature } from '@/types/database'
import Header from '@/components/Header'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'

interface SettingsClientProps {
  user: User
  email: string
}

export default function SettingsClient({ user: initialUser, email }: SettingsClientProps) {
  const router = useRouter()
  const supabase = createClient()
  const [user, setUser] = useState(initialUser)
  const [isSaving, setIsSaving] = useState(false)
  const [message, setMessage] = useState('')

  const handleSave = async () => {
    setIsSaving(true)
    setMessage('')

    const { error } = await supabase
      .from('users')
      .update({
        nickname: user.nickname,
        current_state: user.current_state,
        desired_feature: user.desired_feature,
        age: user.age,
        occupation: user.occupation,
        interests: user.interests,
      })
      .eq('id', user.id)

    if (error) {
      setMessage('저장 중 오류가 발생했어요')
    } else {
      setMessage('저장되었어요')
      setTimeout(() => setMessage(''), 2000)
    }

    setIsSaving(false)
  }

  const handleLogout = async () => {
    await supabase.auth.signOut()
    router.push('/login')
  }

  const currentStateOptions: { value: CurrentState; label: string }[] = [
    { value: 'good', label: '괜찮아요' },
    { value: 'okay', label: '그냥 그래요' },
    { value: 'hard', label: '좀 버거워요' },
  ]

  const desiredFeatureOptions: { value: DesiredFeature; label: string }[] = [
    { value: 'record', label: '기록' },
    { value: 'comfort', label: '위로' },
    { value: 'empathy', label: '공감' },
    { value: 'advice', label: '조언' },
  ]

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
          <h1 className="text-xl font-bold text-gray-800">설정</h1>
        </div>

        <div className="space-y-6">
          {/* 계정 정보 */}
          <section className="bg-white rounded-2xl p-4 shadow-sm">
            <h2 className="font-medium text-gray-700 mb-4">계정 정보</h2>
            <div className="space-y-4">
              <div>
                <label className="text-sm text-gray-500 mb-1 block">이메일</label>
                <p className="text-gray-700">{email}</p>
              </div>
              <div>
                <label className="text-sm text-gray-500 mb-1 block">닉네임</label>
                <Input
                  value={user.nickname || ''}
                  onChange={(e) => setUser({ ...user, nickname: e.target.value })}
                  placeholder="닉네임"
                  className="h-11"
                />
              </div>
            </div>
          </section>

          {/* 개인 정보 */}
          <section className="bg-white rounded-2xl p-4 shadow-sm">
            <h2 className="font-medium text-gray-700 mb-4">개인 정보</h2>
            <div className="space-y-4">
              <div>
                <label className="text-sm text-gray-500 mb-1 block">나이</label>
                <Input
                  type="number"
                  value={user.age || ''}
                  onChange={(e) => setUser({ ...user, age: e.target.value ? parseInt(e.target.value) : null })}
                  placeholder="나이"
                  className="h-11"
                />
              </div>
              <div>
                <label className="text-sm text-gray-500 mb-1 block">직업</label>
                <Input
                  value={user.occupation || ''}
                  onChange={(e) => setUser({ ...user, occupation: e.target.value })}
                  placeholder="직업"
                  className="h-11"
                />
              </div>
              <div>
                <label className="text-sm text-gray-500 mb-1 block">관심사</label>
                <Input
                  value={user.interests?.join(', ') || ''}
                  onChange={(e) => setUser({ ...user, interests: e.target.value.split(',').map(s => s.trim()).filter(Boolean) })}
                  placeholder="쉼표로 구분"
                  className="h-11"
                />
              </div>
            </div>
          </section>

          {/* 서비스 설정 */}
          <section className="bg-white rounded-2xl p-4 shadow-sm">
            <h2 className="font-medium text-gray-700 mb-4">서비스 설정</h2>
            <div className="space-y-4">
              <div>
                <label className="text-sm text-gray-500 mb-2 block">요즘 상태</label>
                <div className="flex gap-2">
                  {currentStateOptions.map((option) => (
                    <button
                      key={option.value}
                      onClick={() => setUser({ ...user, current_state: option.value })}
                      className={`flex-1 py-2 px-3 rounded-lg border-2 text-sm transition-colors ${
                        user.current_state === option.value
                          ? 'border-amber-400 bg-amber-50 text-amber-700'
                          : 'border-gray-200 text-gray-600 hover:border-amber-200'
                      }`}
                    >
                      {option.label}
                    </button>
                  ))}
                </div>
              </div>
              <div>
                <label className="text-sm text-gray-500 mb-2 block">원하는 것</label>
                <div className="grid grid-cols-2 gap-2">
                  {desiredFeatureOptions.map((option) => (
                    <button
                      key={option.value}
                      onClick={() => setUser({ ...user, desired_feature: option.value })}
                      className={`py-2 px-3 rounded-lg border-2 text-sm transition-colors ${
                        user.desired_feature === option.value
                          ? 'border-amber-400 bg-amber-50 text-amber-700'
                          : 'border-gray-200 text-gray-600 hover:border-amber-200'
                      }`}
                    >
                      {option.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </section>

          {/* 저장 버튼 */}
          <Button
            onClick={handleSave}
            disabled={isSaving}
            className="w-full h-12 bg-amber-500 hover:bg-amber-600"
          >
            {isSaving ? '저장 중...' : '변경사항 저장'}
          </Button>

          {message && (
            <p className="text-center text-sm text-amber-600">{message}</p>
          )}

          {/* 로그아웃 */}
          <Button
            variant="ghost"
            onClick={handleLogout}
            className="w-full h-12 text-red-500 hover:text-red-600 hover:bg-red-50"
          >
            로그아웃
          </Button>
        </div>
      </main>
    </div>
  )
}

'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { CurrentState, DesiredFeature } from '@/types/database'

type OnboardingStep = 1 | 2 | 3 | 4

interface OnboardingData {
  nickname: string
  current_state: CurrentState | null
  desired_feature: DesiredFeature | null
  age: number | null
  occupation: string
  interests: string
}

const currentStateOptions: { value: CurrentState; label: string; emoji: string }[] = [
  { value: 'good', label: '괜찮아요', emoji: '😊' },
  { value: 'okay', label: '그냥 그래요', emoji: '😐' },
  { value: 'hard', label: '좀 버거워요', emoji: '😔' },
]

const desiredFeatureOptions: { value: DesiredFeature; label: string; description: string }[] = [
  { value: 'record', label: '기록', description: '하루를 기록하고 싶어요' },
  { value: 'comfort', label: '위로', description: '위로받고 싶어요' },
  { value: 'empathy', label: '공감', description: '누군가 들어줬으면 해요' },
  { value: 'advice', label: '조언', description: '도움이 되는 말을 듣고 싶어요' },
]

export default function OnboardingPage() {
  const router = useRouter()
  const supabase = createClient()
  const [step, setStep] = useState<OnboardingStep>(1)
  const [isLoading, setIsLoading] = useState(false)
  const [data, setData] = useState<OnboardingData>({
    nickname: '',
    current_state: null,
    desired_feature: null,
    age: null,
    occupation: '',
    interests: '',
  })

  const handleNext = () => {
    if (step < 4) {
      setStep((step + 1) as OnboardingStep)
    }
  }

  const handleSkip = () => {
    if (step < 4) {
      setStep((step + 1) as OnboardingStep)
    } else {
      handleComplete()
    }
  }

  const handleComplete = async () => {
    setIsLoading(true)
    
    try {
      const { data: { user } } = await supabase.auth.getUser()
      
      if (!user) {
        router.push('/login')
        return
      }

      const { error } = await supabase
        .from('users')
        .update({
          nickname: data.nickname || null,
          current_state: data.current_state,
          desired_feature: data.desired_feature,
          age: data.age,
          occupation: data.occupation || null,
          interests: data.interests ? data.interests.split(',').map(i => i.trim()) : null,
          onboarding_completed: true,
        })
        .eq('id', user.id)

      if (error) {
        console.error('온보딩 저장 오류:', error)
        return
      }

      router.push('/')
    } catch (error) {
      console.error('온보딩 오류:', error)
    } finally {
      setIsLoading(false)
    }
  }

  const canProceed = () => {
    switch (step) {
      case 1:
        return true // 닉네임은 선택
      case 2:
        return data.current_state !== null // 필수
      case 3:
        return data.desired_feature !== null // 필수
      case 4:
        return true // 선택
      default:
        return false
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-b from-amber-50 to-orange-50 p-4">
      <Card className="w-full max-w-md shadow-lg border-0">
        <CardHeader className="text-center pb-2">
          <div className="flex justify-center gap-2 mb-4">
            {[1, 2, 3, 4].map((s) => (
              <div
                key={s}
                className={`w-2 h-2 rounded-full transition-colors ${
                  s <= step ? 'bg-amber-500' : 'bg-gray-200'
                }`}
              />
            ))}
          </div>
          <CardTitle className="text-xl font-bold text-gray-800">
            {step === 1 && '반가워요!'}
            {step === 2 && '요즘 어떠세요?'}
            {step === 3 && '여담에서 뭘 원하세요?'}
            {step === 4 && '조금 더 알려주실래요?'}
          </CardTitle>
          <CardDescription className="text-gray-600">
            {step === 1 && '뭐라고 불러드릴까요?'}
            {step === 2 && '솔직하게 말해주세요'}
            {step === 3 && '하나만 골라주세요'}
            {step === 4 && '건너뛰어도 괜찮아요'}
          </CardDescription>
        </CardHeader>

        <CardContent className="space-y-6 pt-4">
          {/* Step 1: 닉네임 */}
          {step === 1 && (
            <div className="space-y-4">
              <Input
                placeholder="닉네임 (선택)"
                value={data.nickname}
                onChange={(e) => setData({ ...data, nickname: e.target.value })}
                className="h-12 text-center text-lg"
                maxLength={20}
              />
              <p className="text-xs text-center text-gray-400">
                이름이 아니어도 괜찮아요
              </p>
            </div>
          )}

          {/* Step 2: 현재 상태 */}
          {step === 2 && (
            <div className="space-y-3">
              {currentStateOptions.map((option) => (
                <button
                  key={option.value}
                  onClick={() => setData({ ...data, current_state: option.value })}
                  className={`w-full p-4 rounded-xl border-2 transition-all flex items-center gap-3 ${
                    data.current_state === option.value
                      ? 'border-amber-400 bg-amber-50'
                      : 'border-gray-200 hover:border-amber-200'
                  }`}
                >
                  <span className="text-2xl">{option.emoji}</span>
                  <span className="text-lg font-medium text-gray-700">{option.label}</span>
                </button>
              ))}
            </div>
          )}

          {/* Step 3: 원하는 기능 */}
          {step === 3 && (
            <div className="space-y-3">
              {desiredFeatureOptions.map((option) => (
                <button
                  key={option.value}
                  onClick={() => setData({ ...data, desired_feature: option.value })}
                  className={`w-full p-4 rounded-xl border-2 transition-all text-left ${
                    data.desired_feature === option.value
                      ? 'border-amber-400 bg-amber-50'
                      : 'border-gray-200 hover:border-amber-200'
                  }`}
                >
                  <span className="text-lg font-medium text-gray-700">{option.label}</span>
                  <p className="text-sm text-gray-500 mt-1">{option.description}</p>
                </button>
              ))}
            </div>
          )}

          {/* Step 4: 추가 정보 */}
          {step === 4 && (
            <div className="space-y-4">
              <div>
                <label className="text-sm text-gray-500 mb-1 block">나이</label>
                <Input
                  type="number"
                  placeholder="숫자만 입력"
                  value={data.age || ''}
                  onChange={(e) => setData({ ...data, age: e.target.value ? parseInt(e.target.value) : null })}
                  className="h-12"
                  min={1}
                  max={120}
                />
              </div>
              <div>
                <label className="text-sm text-gray-500 mb-1 block">직업</label>
                <Input
                  placeholder="예: 학생, 회사원, 프리랜서..."
                  value={data.occupation}
                  onChange={(e) => setData({ ...data, occupation: e.target.value })}
                  className="h-12"
                />
              </div>
              <div>
                <label className="text-sm text-gray-500 mb-1 block">관심사</label>
                <Input
                  placeholder="쉼표로 구분 (예: 독서, 음악, 운동)"
                  value={data.interests}
                  onChange={(e) => setData({ ...data, interests: e.target.value })}
                  className="h-12"
                />
              </div>
            </div>
          )}

          {/* 버튼 영역 */}
          <div className="flex gap-3 pt-2">
            {step < 4 ? (
              <>
                <Button
                  variant="ghost"
                  onClick={handleSkip}
                  className="flex-1 h-12"
                  disabled={isLoading}
                >
                  건너뛰기
                </Button>
                <Button
                  onClick={handleNext}
                  className="flex-1 h-12 bg-amber-500 hover:bg-amber-600"
                  disabled={!canProceed() || isLoading}
                >
                  다음
                </Button>
              </>
            ) : (
              <>
                <Button
                  variant="ghost"
                  onClick={handleSkip}
                  className="flex-1 h-12"
                  disabled={isLoading}
                >
                  건너뛰기
                </Button>
                <Button
                  onClick={handleComplete}
                  className="flex-1 h-12 bg-amber-500 hover:bg-amber-600"
                  disabled={isLoading}
                >
                  {isLoading ? '저장 중...' : '시작하기'}
                </Button>
              </>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  )
}

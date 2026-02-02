import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import HomeClient from '@/components/HomeClient'

export default async function HomePage() {
  const supabase = await createClient()
  
  const { data: { user } } = await supabase.auth.getUser()
  
  if (!user) {
    redirect('/login')
  }

  // 사용자 프로필 조회
  const { data: profile } = await supabase
    .from('users')
    .select('*')
    .eq('id', user.id)
    .single()

  // 온보딩 미완료시 리다이렉트
  if (!profile?.onboarding_completed) {
    redirect('/onboarding')
  }

  // 오늘 작성한 일기 조회
  const today = new Date()
  today.setHours(0, 0, 0, 0)
  
  const { data: todayDiary } = await supabase
    .from('diaries')
    .select('*')
    .eq('user_id', user.id)
    .gte('created_at', today.toISOString())
    .order('created_at', { ascending: false })
    .limit(1)
    .single()

  return <HomeClient user={profile} todayDiary={todayDiary} />
}

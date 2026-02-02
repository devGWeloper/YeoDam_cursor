import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import MemoriesClient from './MemoriesClient'

export default async function MemoriesPage() {
  const supabase = await createClient()
  
  const { data: { user } } = await supabase.auth.getUser()
  
  if (!user) {
    redirect('/login')
  }

  const { data: profile } = await supabase
    .from('users')
    .select('*')
    .eq('id', user.id)
    .single()

  const { data: memories } = await supabase
    .from('memories')
    .select('*')
    .eq('user_id', user.id)
    .eq('is_active', true)
    .order('created_at', { ascending: false })

  return <MemoriesClient user={profile!} memories={memories || []} />
}

'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import { User, Memory, MemoryCategory } from '@/types/database'
import Header from '@/components/Header'
import { Button } from '@/components/ui/button'

interface MemoriesClientProps {
  user: User
  memories: Memory[]
}

const categoryLabels: Record<MemoryCategory, { label: string; emoji: string }> = {
  emotion: { label: '감정', emoji: '💭' },
  preference: { label: '선호', emoji: '💛' },
  fact: { label: '사실', emoji: '📝' },
  stress: { label: '스트레스', emoji: '😮‍💨' },
}

export default function MemoriesClient({ user, memories: initialMemories }: MemoriesClientProps) {
  const router = useRouter()
  const supabase = createClient()
  const [memories, setMemories] = useState(initialMemories)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [editContent, setEditContent] = useState('')

  const handleEdit = (memory: Memory) => {
    setEditingId(memory.id)
    setEditContent(memory.content)
  }

  const handleSave = async (id: string) => {
    const { error } = await supabase
      .from('memories')
      .update({ content: editContent })
      .eq('id', id)

    if (!error) {
      setMemories(memories.map(m => 
        m.id === id ? { ...m, content: editContent } : m
      ))
    }
    setEditingId(null)
  }

  const handleDelete = async (id: string) => {
    if (!confirm('이 기억을 삭제할까요?')) return

    const { error } = await supabase
      .from('memories')
      .update({ is_active: false })
      .eq('id', id)

    if (!error) {
      setMemories(memories.filter(m => m.id !== id))
    }
  }

  const groupMemoriesByCategory = () => {
    const groups: Partial<Record<MemoryCategory, Memory[]>> = {}
    
    memories.forEach((memory) => {
      if (!groups[memory.category]) {
        groups[memory.category] = []
      }
      groups[memory.category]!.push(memory)
    })

    return groups
  }

  const groupedMemories = groupMemoriesByCategory()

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
          <h1 className="text-xl font-bold text-gray-800">나의 기억들</h1>
        </div>

        <p className="text-sm text-gray-500 mb-6">
          AI가 당신에 대해 기억하고 있는 것들이에요.<br />
          수정하거나 삭제할 수 있어요.
        </p>

        {memories.length === 0 ? (
          <div className="text-center py-12">
            <p className="text-gray-500">아직 기억된 것이 없어요</p>
            <p className="text-sm text-gray-400 mt-2">
              일기를 쓰다 보면 AI가 자연스럽게 기억해요
            </p>
          </div>
        ) : (
          <div className="space-y-6">
            {(Object.entries(groupedMemories) as [MemoryCategory, Memory[]][]).map(([category, categoryMemories]) => (
              <div key={category}>
                <h2 className="text-sm font-medium text-gray-600 mb-3 flex items-center gap-2">
                  <span>{categoryLabels[category].emoji}</span>
                  <span>{categoryLabels[category].label}</span>
                </h2>
                <div className="space-y-2">
                  {categoryMemories.map((memory) => (
                    <div
                      key={memory.id}
                      className="bg-white rounded-xl p-4 shadow-sm"
                    >
                      {editingId === memory.id ? (
                        <div className="space-y-2">
                          <input
                            type="text"
                            value={editContent}
                            onChange={(e) => setEditContent(e.target.value)}
                            className="w-full px-3 py-2 border rounded-lg"
                            autoFocus
                          />
                          <div className="flex gap-2 justify-end">
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => setEditingId(null)}
                            >
                              취소
                            </Button>
                            <Button
                              size="sm"
                              onClick={() => handleSave(memory.id)}
                              className="bg-amber-500 hover:bg-amber-600"
                            >
                              저장
                            </Button>
                          </div>
                        </div>
                      ) : (
                        <div className="flex items-start justify-between gap-3">
                          <p className="text-gray-700 flex-1">{memory.content}</p>
                          <div className="flex gap-1">
                            <button
                              onClick={() => handleEdit(memory)}
                              className="p-1.5 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded"
                            >
                              ✏️
                            </button>
                            <button
                              onClick={() => handleDelete(memory.id)}
                              className="p-1.5 text-gray-400 hover:text-red-500 hover:bg-red-50 rounded"
                            >
                              🗑️
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}
      </main>
    </div>
  )
}

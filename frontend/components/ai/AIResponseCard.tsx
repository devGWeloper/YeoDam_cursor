'use client'

import { AIResponse } from '@/types/database'
import { Button } from '@/components/ui/button'

interface AIResponseCardProps {
  response: AIResponse
  onOptionSelect: (option: string) => void
}

export default function AIResponseCard({ response, onOptionSelect }: AIResponseCardProps) {
  return (
    <div className="bg-white rounded-3xl shadow-lg overflow-hidden">
      {/* 공감 */}
      <div className="p-6 bg-gradient-to-br from-amber-50 to-orange-50">
        <p className="text-lg text-gray-700 leading-relaxed">
          {response.empathy}
        </p>
      </div>

      {/* 관찰 */}
      {response.observation && (
        <div className="px-6 py-4 border-t border-amber-100">
          <p className="text-sm text-gray-500">
            {response.observation}
          </p>
        </div>
      )}

      {/* 선택지 */}
      <div className="p-4 border-t border-gray-100 flex flex-wrap gap-2">
        {response.options.map((option, index) => (
          <Button
            key={index}
            variant="outline"
            onClick={() => onOptionSelect(option)}
            className={`
              flex-1 min-w-[100px] rounded-full border-2 transition-all
              ${option === '더 이야기하기' 
                ? 'border-amber-300 text-amber-700 hover:bg-amber-50' 
                : option === '조언 듣기'
                ? 'border-blue-300 text-blue-700 hover:bg-blue-50'
                : 'border-gray-200 text-gray-600 hover:bg-gray-50'
              }
            `}
          >
            {option}
          </Button>
        ))}
      </div>
    </div>
  )
}

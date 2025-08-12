'use client'

import { useEffect, useState } from 'react'
import { supabase } from '@/lib/supabaseClient'

interface Props {
  refresh: boolean
}

export default function QuizList({ refresh }: Props) {
  const [quizzes, setQuizzes] = useState<any[]>([])

  useEffect(() => {
    const fetch = async () => {
      const { data, error } = await supabase.from('quizzes').select('*')
      if (!error) setQuizzes(data || [])
    }
    fetch()
  }, [refresh])

  const togglePublish = async (quizId: string, current: boolean) => {
    await supabase
      .from('quizzes')
      .update({ is_published: !current })
      .eq('id', quizId)

    setQuizzes((prev) =>
      prev.map((q) =>
        q.id === quizId ? { ...q, is_published: !current } : q
      )
    )
  }

  const deleteQuiz = async (quizId: string) => {
    if (!confirm('Are you sure?')) return
    await supabase.from('quizzes').delete().eq('id', quizId)
    setQuizzes((prev) => prev.filter((q) => q.id !== quizId))
  }

  return (
    <div>
      <h2 className="text-xl font-semibold mb-2">My Quizzes</h2>
      <ul className="space-y-3">
        {quizzes.map((quiz) => (
          <li key={quiz.id} className="border p-4 rounded space-y-2">
            <div className="flex justify-between items-center">
              <div>
                <h3 className="font-bold">{quiz.title}</h3>
                <p className="text-sm text-gray-600">{quiz.description}</p>
              </div>
              <div className="space-x-2">
                <button
                  onClick={() => togglePublish(quiz.id, quiz.is_published)}
                  className={`px-2 py-1 text-sm rounded ${
                    quiz.is_published ? 'bg-green-200' : 'bg-yellow-200'
                  }`}
                >
                  {quiz.is_published ? 'Unpublish' : 'Publish'}
                </button>
                <button
                  onClick={() => deleteQuiz(quiz.id)}
                  className="text-sm text-red-500"
                >
                  Delete
                </button>
              </div>
            </div>
          </li>
        ))}
      </ul>
    </div>
  )
}

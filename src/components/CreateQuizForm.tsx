'use client'

import { useState } from 'react'
import { supabase } from '@/lib/supabaseClient'
import QuestionForm from './QuestionForm'

interface Props {
  onCreated: () => void
}

export default function CreateQuizForm({ onCreated }: Props) {
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [quizId, setQuizId] = useState<string | null>(null)

  const createQuiz = async () => {
    const { data: { user } } = await supabase.auth.getUser()

    const { data, error } = await supabase
      .from('quizzes')
      .insert([{ title, description, created_by: user?.id }])
      .select()
      .single()

    if (error) {
      alert(error.message)
    } else {
      setQuizId(data.id)
      onCreated()
    }
  }

  return (
    <div className="p-4 border rounded space-y-4">
      <h2 className="text-xl font-semibold">Create New Quiz</h2>
      <input
        placeholder="Title"
        className="w-full p-2 border rounded"
        value={title}
        onChange={(e) => setTitle(e.target.value)}
      />
      <textarea
        placeholder="Description"
        className="w-full p-2 border rounded"
        value={description}
        onChange={(e) => setDescription(e.target.value)}
      />
      <button onClick={createQuiz} className="bg-blue-600 text-white px-4 py-2 rounded">
        Create Quiz
      </button>

      {quizId && <QuestionForm quizId={quizId} />}
    </div>
  )
}

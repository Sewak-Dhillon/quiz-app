"use client"

import { useEffect, useState } from "react"
import { supabase } from "@/lib/supabaseClient"
import { useParams, useRouter } from "next/navigation"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Badge } from "@/components/ui/badge"
import { Checkbox } from "@/components/ui/checkbox"
import {
  Brain,
  Save,
  ArrowLeft,
  Plus,
  Trash2,
  Edit3,
  CheckCircle,
  AlertCircle,
  Loader2,
  FileText,
  HelpCircle,
} from "lucide-react"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"

type QuestionType = "mcq" | "essay"

interface Option {
  id?: string
  option_text: string
  is_correct: boolean
}

interface Question {
  id?: string
  question_text: string
  type: QuestionType
  options?: Option[]
}

export default function EditQuizPage() {
  const { id } = useParams()
  const router = useRouter()
  const [quizTitle, setQuizTitle] = useState("")
  const [description, setDescription] = useState("")
  const [questions, setQuestions] = useState<Question[]>([])
  const [saving, setSaving] = useState(false)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState("")
  const [deleteQuestionId, setDeleteQuestionId] = useState<number | null>(null)

  useEffect(() => {
    if (id) loadQuiz()
  }, [id])

  const loadQuiz = async () => {
    try {
      setLoading(true)
      const { data: quiz, error: quizError } = await supabase.from("quizzes").select("*").eq("id", id).single()

      const { data: questionsData, error: questionsError } = await supabase
        .from("questions")
        .select("*, options(*)")
        .eq("quiz_id", id)
        .order("created_at", { ascending: true })

      if (quizError || questionsError) {
        throw new Error("Failed to load quiz data")
      }

      setQuizTitle(quiz?.title || "")
      setDescription(quiz?.description || "")
      setQuestions(questionsData || [])
    } catch (error: any) {
      setError(error.message)
    } finally {
      setLoading(false)
    }
  }

  const handleQuestionChange = (index: number, key: keyof Question, value: any) => {
    const updated = [...questions]
    updated[index] = { ...updated[index], [key]: value }
    setQuestions(updated)
  }

  const handleOptionChange = (qIndex: number, oIndex: number, key: keyof Option, value: any) => {
    const updated = [...questions]
    const opts = updated[qIndex].options || []
    opts[oIndex] = { ...opts[oIndex], [key]: value }
    updated[qIndex].options = opts
    setQuestions(updated)
  }

  const addOption = (qIndex: number) => {
    const updated = [...questions]
    updated[qIndex].options = [...(updated[qIndex].options || []), { option_text: "", is_correct: false }]
    setQuestions(updated)
  }

  const removeOption = (qIndex: number, oIndex: number) => {
    const updated = [...questions]
    updated[qIndex].options = updated[qIndex].options?.filter((_, i) => i !== oIndex)
    setQuestions(updated)
  }

  const addQuestion = () => {
    const newQuestion: Question = {
      question_text: "",
      type: "mcq",
      options: [{ option_text: "", is_correct: false }],
    }
    setQuestions([...questions, newQuestion])
  }

  const removeQuestion = (index: number) => {
    setQuestions(questions.filter((_, i) => i !== index))
    setDeleteQuestionId(null)
  }

  const handleSave = async () => {
    if (!quizTitle.trim()) {
      setError("Quiz title is required")
      return
    }

    if (questions.length === 0) {
      setError("At least one question is required")
      return
    }

    setSaving(true)
    setError("")

    try {
      // Update quiz details
      const { error: quizError } = await supabase
        .from("quizzes")
        .update({
          title: quizTitle,
          description,
        })
        .eq("id", id)

      if (quizError) throw quizError

      // Update questions
      for (const question of questions) {
        if (question.id) {
          // Update existing question
          const { id: qId, question_text, type } = question
          const { error: questionError } = await supabase
            .from("questions")
            .update({
              question_text,
              type,
            })
            .eq("id", qId)

          if (questionError) throw questionError

          if (type === "mcq") {
            // Delete all options and re-insert
            await supabase.from("options").delete().eq("question_id", qId)
            const newOptions = question.options
              ?.filter((opt) => opt.option_text.trim())
              .map((opt) => ({
                ...opt,
                question_id: qId,
              }))
            if (newOptions?.length) {
              const { error: optionsError } = await supabase.from("options").insert(newOptions)
              if (optionsError) throw optionsError
            }
          }
        } else {
          // Insert new question
          const { data: newQuestion, error: newQuestionError } = await supabase
            .from("questions")
            .insert({
              quiz_id: id,
              question_text: question.question_text,
              type: question.type,
            })
            .select()
            .single()

          if (newQuestionError) throw newQuestionError

          if (question.type === "mcq" && newQuestion?.id) {
            const newOptions = question.options
              ?.filter((opt) => opt.option_text.trim())
              .map((opt) => ({
                ...opt,
                question_id: newQuestion.id,
              }))
            if (newOptions?.length) {
              const { error: optionsError } = await supabase.from("options").insert(newOptions)
              if (optionsError) throw optionsError
            }
          }
        }
      }

      router.push("/dashboard/admin")
    } catch (error: any) {
      setError(error.message)
    } finally {
      setSaving(false)
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 via-indigo-50 to-purple-50 flex items-center justify-center">
        <div className="text-center">
          <Loader2 className="h-8 w-8 animate-spin mx-auto mb-4 text-blue-600" />
          <p className="text-gray-600">Loading quiz...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-indigo-50 to-purple-50">
      <div className="container mx-auto p-6 space-y-6">
        {/* Header */}
        <div className="flex items-center gap-4">
          <Button variant="outline" onClick={() => router.push("/dashboard/admin")} className="shrink-0">
            <ArrowLeft className="mr-2 h-4 w-4" />
            Back
          </Button>
          <div className="flex items-center gap-3">
            <div className="bg-gradient-to-r from-blue-600 to-purple-600 p-2 rounded-lg">
              <Brain className="h-5 w-5 text-white" />
            </div>
            <div>
              <h1 className="text-2xl font-bold bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">
                Edit Quiz
              </h1>
              <p className="text-gray-600 text-sm">Modify your quiz content and questions</p>
            </div>
          </div>
        </div>

        {error && (
          <Alert variant="destructive">
            <AlertCircle className="h-4 w-4" />
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}

        {/* Quiz Details */}
        <Card className="bg-white/80 backdrop-blur-sm border-0 shadow-lg">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Edit3 className="h-5 w-5" />
              Quiz Details
            </CardTitle>
            <CardDescription>Update the basic information about your quiz</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="title">Quiz Title *</Label>
              <Input
                id="title"
                value={quizTitle}
                onChange={(e) => setQuizTitle(e.target.value)}
                placeholder="Enter quiz title"
                className="text-lg font-medium"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="description">Description</Label>
              <Textarea
                id="description"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Enter quiz description"
                rows={3}
              />
            </div>
          </CardContent>
        </Card>

        {/* Questions */}
        <Card className="bg-white/80 backdrop-blur-sm border-0 shadow-lg">
          <CardHeader>
            <div className="flex items-center justify-between">
              <div>
                <CardTitle className="flex items-center gap-2">
                  <HelpCircle className="h-5 w-5" />
                  Questions
                  <Badge variant="secondary">{questions.length}</Badge>
                </CardTitle>
                <CardDescription>Add and manage your quiz questions</CardDescription>
              </div>
              <Button onClick={addQuestion} className="bg-gradient-to-r from-green-600 to-green-700">
                <Plus className="mr-2 h-4 w-4" />
                Add Question
              </Button>
            </div>
          </CardHeader>
          <CardContent className="space-y-6">
            {questions.length === 0 ? (
              <div className="text-center py-12">
                <HelpCircle className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                <h3 className="text-lg font-medium text-gray-900 mb-2">No questions yet</h3>
                <p className="text-gray-500 mb-4">Start building your quiz by adding your first question</p>
                <Button onClick={addQuestion} className="bg-gradient-to-r from-blue-600 to-purple-600">
                  <Plus className="mr-2 h-4 w-4" />
                  Add First Question
                </Button>
              </div>
            ) : (
              questions.map((question, qIndex) => (
                <Card key={qIndex} className="border-2 border-gray-200">
                  <CardHeader className="pb-4">
                    <div className="flex items-center justify-between">
                      <CardTitle className="text-lg">Question {qIndex + 1}</CardTitle>
                      <div className="flex items-center gap-2">
                        <Badge variant={question.type === "mcq" ? "default" : "secondary"}>
                          {question.type === "mcq" ? "Multiple Choice" : "Essay"}
                        </Badge>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => setDeleteQuestionId(qIndex)}
                          className="text-red-600 hover:text-red-700 hover:bg-red-50"
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </div>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="space-y-2">
                      <Label>Question Text *</Label>
                      <Textarea
                        value={question.question_text}
                        onChange={(e) => handleQuestionChange(qIndex, "question_text", e.target.value)}
                        placeholder={`Enter question ${qIndex + 1}`}
                        rows={2}
                      />
                    </div>

                    <div className="space-y-2">
                      <Label>Question Type</Label>
                      <Select
                        value={question.type}
                        onValueChange={(value: QuestionType) => handleQuestionChange(qIndex, "type", value)}
                      >
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="mcq">
                            <div className="flex items-center gap-2">
                              <CheckCircle className="h-4 w-4" />
                              Multiple Choice
                            </div>
                          </SelectItem>
                          <SelectItem value="essay">
                            <div className="flex items-center gap-2">
                              <FileText className="h-4 w-4" />
                              Essay
                            </div>
                          </SelectItem>
                        </SelectContent>
                      </Select>
                    </div>

                    {question.type === "mcq" && (
                      <div className="space-y-3">
                        <div className="flex items-center justify-between">
                          <Label>Answer Options</Label>
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => addOption(qIndex)}
                            className="text-blue-600"
                          >
                            <Plus className="mr-1 h-3 w-3" />
                            Add Option
                          </Button>
                        </div>
                        <div className="space-y-2">
                          {question.options?.map((option, oIndex) => (
                            <div key={oIndex} className="flex items-center gap-3 p-3 bg-gray-50 rounded-lg">
                              <div className="flex items-center space-x-2">
                                <Checkbox
                                  id={`q${qIndex}-o${oIndex}`}
                                  checked={option.is_correct}
                                  onCheckedChange={(checked) =>
                                    handleOptionChange(qIndex, oIndex, "is_correct", checked)
                                  }
                                />
                                <Label htmlFor={`q${qIndex}-o${oIndex}`} className="text-sm font-medium text-green-600">
                                  Correct
                                </Label>
                              </div>
                              <Input
                                value={option.option_text}
                                onChange={(e) => handleOptionChange(qIndex, oIndex, "option_text", e.target.value)}
                                placeholder={`Option ${oIndex + 1}`}
                                className="flex-1"
                              />
                              {(question.options?.length || 0) > 1 && (
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  onClick={() => removeOption(qIndex, oIndex)}
                                  className="text-red-600 hover:text-red-700 hover:bg-red-50"
                                >
                                  <Trash2 className="h-4 w-4" />
                                </Button>
                              )}
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </CardContent>
                </Card>
              ))
            )}
          </CardContent>
        </Card>

        {/* Save Button */}
        <div className="flex justify-end gap-4">
          <Button variant="outline" onClick={() => router.push("/dashboard/admin")}>
            Cancel
          </Button>
          <Button
            onClick={handleSave}
            disabled={saving || !quizTitle.trim() || questions.length === 0}
            className="bg-gradient-to-r from-green-600 to-green-700 hover:from-green-700 hover:to-green-800"
          >
            {saving ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Saving Changes...
              </>
            ) : (
              <>
                <Save className="mr-2 h-4 w-4" />
                Save Changes
              </>
            )}
          </Button>
        </div>

        {/* Delete Question Dialog */}
        <AlertDialog open={deleteQuestionId !== null} onOpenChange={() => setDeleteQuestionId(null)}>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Delete Question</AlertDialogTitle>
              <AlertDialogDescription>
                Are you sure you want to delete this question? This action cannot be undone.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Cancel</AlertDialogCancel>
              <AlertDialogAction
                onClick={() => deleteQuestionId !== null && removeQuestion(deleteQuestionId)}
                className="bg-red-600 hover:bg-red-700"
              >
                Delete Question
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </div>
    </div>
  )
}

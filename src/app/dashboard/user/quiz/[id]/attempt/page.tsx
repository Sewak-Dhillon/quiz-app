"use client"

import { useEffect, useState, useRef } from "react"
import { useParams, useRouter } from "next/navigation"
import { supabase } from "@/lib/supabaseClient"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Progress } from "@/components/ui/progress"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Brain, CheckCircle, FileText, ArrowRight, ArrowLeft, Send, Loader2, AlertCircle, Timer } from "lucide-react"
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

interface Quiz {
  id: string
  title: string
  description: string
}

interface Question {
  id: string
  question_text: string
  type: "mcq" | "essay"
  options?: {
    id: string
    option_text: string
    is_correct: boolean
  }[]
}

export default function AttemptQuiz() {
  const { id } = useParams()
  const router = useRouter()
  const [quiz, setQuiz] = useState<Quiz | null>(null)
  const [questions, setQuestions] = useState<Question[]>([])
  const [answers, setAnswers] = useState<Record<string, string>>({})
  const [currentQuestion, setCurrentQuestion] = useState(0)
  const [timeLeft, setTimeLeft] = useState(600) // 10 minutes in seconds
  const [submitting, setSubmitting] = useState(false)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState("")
  const [showSubmitDialog, setShowSubmitDialog] = useState(false)
  const [userId, setUserId] = useState<string | null>(null)
  const [evaluatingEssays, setEvaluatingEssays] = useState(false)

  // Use refs to track if quiz has been submitted to prevent double submission
  const hasSubmitted = useRef(false)
  const timerRef = useRef<NodeJS.Timeout | null>(null)

  // Fetch quiz & check for existing attempts - Simplified initialization
  useEffect(() => {
    const init = async () => {
      try {
        const userRes = await supabase.auth.getUser()
        const currentUserId = userRes.data?.user?.id
        if (!currentUserId) {
          router.push("/auth")
          return
        }
        setUserId(currentUserId)

        // Check if user has already completed this quiz
        const { data: completedAttempts, error: completedError } = await supabase
          .from("quiz_attempts")
          .select("*")
          .eq("quiz_id", id)
          .eq("user_id", currentUserId)
          .eq("completed", true)

        if (completedError) throw completedError

        if (completedAttempts && completedAttempts.length > 0) {
          // User has already completed this quiz, redirect to results
          router.push("/dashboard/user/results")
          return
        }

        // Fetch quiz and questions
        const { data: quizData, error: quizError } = await supabase
          .from("quizzes")
          .select("*")
          .eq("id", id)
          .eq("is_published", true)
          .single()

        if (quizError) throw new Error("Quiz not found or not published")

        const { data: questionData, error: questionError } = await supabase
          .from("questions")
          .select("*, options(*)")
          .eq("quiz_id", id)
          .order("created_at", { ascending: true })

        if (questionError) throw questionError

        if (!questionData || questionData.length === 0) {
          throw new Error("No questions found for this quiz")
        }

        setQuiz(quizData)
        setQuestions(questionData)

        // Clean up any incomplete attempts from previous sessions
        await cleanupIncompleteAttempts(currentUserId, id as string)
      } catch (error: any) {
        console.error("Initialization error:", error)
        setError(error.message)
      } finally {
        setLoading(false)
      }
    }

    if (id) {
      init()
    }
  }, [id, router])

  // Clean up incomplete attempts from previous sessions (but don't create new one)
  const cleanupIncompleteAttempts = async (userId: string, quizId: string) => {
    try {
      // Find any incomplete attempts from previous sessions
      const { data: incompleteAttempts } = await supabase
        .from("quiz_attempts")
        .select("id")
        .eq("quiz_id", quizId)
        .eq("user_id", userId)
        .eq("completed", false)

      if (incompleteAttempts && incompleteAttempts.length > 0) {
        console.log("Cleaning up incomplete attempts from previous sessions")

        // Delete attempt answers first (foreign key constraint)
        for (const attempt of incompleteAttempts) {
          await supabase.from("attempt_answers").delete().eq("quiz_attempt_id", attempt.id)
        }

        // Then delete incomplete attempts
        await supabase.from("quiz_attempts").delete().eq("quiz_id", quizId).eq("user_id", userId).eq("completed", false)
      }
    } catch (error: any) {
      console.error("Error cleaning up incomplete attempts:", error)
      // Don't throw error here, just log it
    }
  }

  // Timer and auto-submit on page unload
  useEffect(() => {
    if (loading || !userId) return

    // Start timer
    timerRef.current = setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          if (!hasSubmitted.current) {
            handleAutoSubmit()
          }
          return 0
        }
        return prev - 1
      })
    }, 1000)

    // Handle page unload/refresh/navigation
    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      if (!hasSubmitted.current && getAnsweredCount() > 0) {
        // Only auto-submit if user has answered at least one question
        handleAutoSubmit()
      }
    }

    const handleVisibilityChange = () => {
      if (document.visibilityState === "hidden" && !hasSubmitted.current && getAnsweredCount() > 0) {
        // Only auto-submit if user has answered at least one question
        handleAutoSubmit()
      }
    }

    window.addEventListener("beforeunload", handleBeforeUnload)
    document.addEventListener("visibilitychange", handleVisibilityChange)

    return () => {
      if (timerRef.current) {
        clearInterval(timerRef.current)
      }
      window.removeEventListener("beforeunload", handleBeforeUnload)
      document.removeEventListener("visibilitychange", handleVisibilityChange)
    }
  }, [loading, userId])

  const handleAnswerChange = (questionId: string, value: string) => {
    setAnswers((prev) => ({ ...prev, [questionId]: value }))
  }

  const handleAutoSubmit = async () => {
    if (hasSubmitted.current || !userId) return
    hasSubmitted.current = true
    await submitQuiz(true) // true indicates auto-submit
  }

  const handleManualSubmit = async () => {
    if (hasSubmitted.current || !userId) return
    hasSubmitted.current = true
    setSubmitting(true)

    // Check if there are essay questions to show evaluation message
    const hasEssayQuestions = questions.some((q) => q.type === "essay")
    if (hasEssayQuestions) {
      setEvaluatingEssays(true)
    }

    await submitQuiz(false) // false indicates manual submit
  }

  const submitQuiz = async (isAutoSubmit = false) => {
    if (!userId || !id) {
      console.error("No user ID or quiz ID available")
      return
    }

    try {
      console.log("Submitting quiz for user:", userId, "quiz:", id)

      let score = 0
      const totalQuestions = questions.length
      const answersToInsert = []

      // Process each question and evaluate answers
      for (const question of questions) {
        const userAnswer = answers[question.id] || ""
        let isCorrect = false

        if (question.type === "mcq" && userAnswer) {
          // Handle multiple choice questions
          const correctOption = question.options?.find((opt) => opt.is_correct)
          if (correctOption?.option_text === userAnswer) {
            isCorrect = true
            score += 1
          }
        } else if (question.type === "essay" && userAnswer.trim()) {
          // Handle essay questions with AI evaluation
          try {
            const evaluationResponse = await fetch("/api/evaluate-essay", {
              method: "POST",
              headers: {
                "Content-Type": "application/json",
              },
              body: JSON.stringify({
                question: question.question_text,
                answer: userAnswer,
              }),
            })

            if (evaluationResponse.ok) {
              const evaluationResult = await evaluationResponse.json()
              isCorrect = evaluationResult.isCorrect || false
              if (isCorrect) {
                score += 1
              }
              console.log(`Essay question ${question.id} evaluated as:`, isCorrect ? "Correct" : "Incorrect")
            } else {
              console.error("Essay evaluation failed for question:", question.id)
              isCorrect = false
            }
          } catch (evalError) {
            console.error("Error evaluating essay question:", evalError)
            isCorrect = false
          }
        }

        // Prepare answer data (we'll need the attempt ID first)
        answersToInsert.push({
          question_id: question.id,
          answer_text: userAnswer,
          is_correct: isCorrect,
        })
      }

      // Calculate percentage score
      const percentageScore = totalQuestions > 0 ? (score / totalQuestions) * 100 : 0

      // Create the quiz attempt entry only now when submitting
      const { data: newAttempt, error: attemptError } = await supabase
        .from("quiz_attempts")
        .insert({
          user_id: userId,
          quiz_id: id,
          completed: true, // Mark as completed immediately
          score: percentageScore,
        })
        .select()
        .single()

      if (attemptError) {
        console.error("Error creating attempt:", attemptError)
        throw attemptError
      }

      console.log("Created quiz attempt:", newAttempt.id, "with score:", percentageScore)

      // Now insert all answers with the attempt ID
      const answersWithAttemptId = answersToInsert.map((answer) => ({
        ...answer,
        quiz_attempt_id: newAttempt.id,
      }))

      const { error: answersError } = await supabase.from("attempt_answers").insert(answersWithAttemptId)

      if (answersError) {
        console.error("Error inserting answers:", answersError)
        // If answers fail to insert, we should delete the attempt to maintain consistency
        await supabase.from("quiz_attempts").delete().eq("id", newAttempt.id)
        throw answersError
      }

      console.log("Quiz submitted successfully with", answersWithAttemptId.length, "answers")

      // Clear timer
      if (timerRef.current) {
        clearInterval(timerRef.current)
      }

      // Navigate to results
      router.push("/dashboard/user/results")
    } catch (error: any) {
      console.error("Submit error:", error)
      if (!isAutoSubmit) {
        setError(`Failed to submit quiz: ${error.message}`)
        setSubmitting(false)
        hasSubmitted.current = false // Reset on error for manual submit
      }
    }
  }

  const formatTime = () => {
    const minutes = Math.floor(timeLeft / 60)
    const seconds = timeLeft % 60
    return `${minutes.toString().padStart(2, "0")}:${seconds.toString().padStart(2, "0")}`
  }

  const getAnsweredCount = () => {
    return Object.keys(answers).filter((key) => answers[key]?.trim()).length
  }

  const getProgressPercentage = () => {
    return questions.length > 0 ? (getAnsweredCount() / questions.length) * 100 : 0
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

  if (error || !quiz || !questions.length) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 via-indigo-50 to-purple-50 flex items-center justify-center">
        <Card className="max-w-md">
          <CardContent className="pt-6">
            <Alert variant="destructive">
              <AlertCircle className="h-4 w-4" />
              <AlertDescription>{error || "Quiz not found or has no questions"}</AlertDescription>
            </Alert>
            <Button onClick={() => router.push("/dashboard/user")} className="w-full mt-4">
              Back to Dashboard
            </Button>
          </CardContent>
        </Card>
      </div>
    )
  }

  const currentQ = questions[currentQuestion]

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-indigo-50 to-purple-50">
      <div className="container mx-auto p-6 max-w-4xl">
        {/* Header */}
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-3">
            <div className="bg-gradient-to-r from-blue-600 to-purple-600 p-2 rounded-lg">
              <Brain className="h-5 w-5 text-white" />
            </div>
            <div>
              <h1 className="text-2xl font-bold bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">
                {quiz.title}
              </h1>
              <p className="text-gray-600 text-sm">{quiz.description}</p>
            </div>
          </div>
          <div className="flex items-center gap-4">
            <div
              className={`flex items-center gap-2 px-3 py-2 rounded-lg ${
                timeLeft <= 60 ? "bg-red-100 text-red-700" : "bg-blue-100 text-blue-700"
              }`}
            >
              <Timer className="h-4 w-4" />
              <span className="font-mono font-semibold">{formatTime()}</span>
            </div>
          </div>
        </div>

        {/* Auto-submit warning */}
        {timeLeft <= 60 && (
          <Alert className="mb-6 border-red-200 bg-red-50">
            <AlertCircle className="h-4 w-4 text-red-600" />
            <AlertDescription className="text-red-800">
              Time is running out! The quiz will be automatically submitted when the timer reaches zero.
            </AlertDescription>
          </Alert>
        )}

        {error && (
          <Alert variant="destructive" className="mb-6">
            <AlertCircle className="h-4 w-4" />
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}

        {/* Progress */}
        <Card className="mb-6 bg-white/80 backdrop-blur-sm border-0 shadow-lg">
          <CardContent className="p-4">
            <div className="flex items-center justify-between mb-2">
              <span className="text-sm font-medium text-gray-700">
                Question {currentQuestion + 1} of {questions.length}
              </span>
              <span className="text-sm text-gray-600">
                {getAnsweredCount()}/{questions.length} answered
              </span>
            </div>
            <Progress value={getProgressPercentage()} className="h-2" />
          </CardContent>
        </Card>

        {/* Question */}
        <Card className="mb-6 bg-white/80 backdrop-blur-sm border-0 shadow-lg">
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle className="text-xl">Question {currentQuestion + 1}</CardTitle>
              <div className="flex items-center gap-2">
                {currentQ.type === "mcq" ? (
                  <div className="flex items-center gap-1 text-blue-600">
                    <CheckCircle className="h-4 w-4" />
                    <span className="text-sm">Multiple Choice</span>
                  </div>
                ) : (
                  <div className="flex items-center gap-1 text-purple-600">
                    <FileText className="h-4 w-4" />
                    <span className="text-sm">Essay</span>
                  </div>
                )}
              </div>
            </div>
          </CardHeader>
          <CardContent className="space-y-6">
            <p className="text-lg font-medium text-gray-900">{currentQ.question_text}</p>

            {currentQ.type === "mcq" ? (
              <RadioGroup
                value={answers[currentQ.id] || ""}
                onValueChange={(value) => handleAnswerChange(currentQ.id, value)}
                className="space-y-3"
              >
                {currentQ.options?.map((option, index) => (
                  <div key={option.id} className="flex items-center space-x-3 p-3 rounded-lg hover:bg-gray-50">
                    <RadioGroupItem value={option.option_text} id={`option-${index}`} />
                    <Label htmlFor={`option-${index}`} className="flex-1 cursor-pointer text-base">
                      <span className="inline-flex items-center justify-center w-6 h-6 rounded-full bg-gray-200 text-sm font-medium mr-3">
                        {String.fromCharCode(65 + index)}
                      </span>
                      {option.option_text}
                    </Label>
                  </div>
                ))}
              </RadioGroup>
            ) : (
              <div className="space-y-2">
                <Label htmlFor="essay-answer" className="text-base font-medium">
                  Your Answer
                </Label>
                <Textarea
                  id="essay-answer"
                  value={answers[currentQ.id] || ""}
                  onChange={(e) => handleAnswerChange(currentQ.id, e.target.value)}
                  placeholder="Write your answer here..."
                  rows={6}
                  className="resize-none"
                />
              </div>
            )}
          </CardContent>
        </Card>

        {/* Navigation */}
        <div className="flex items-center justify-between">
          <Button
            variant="outline"
            onClick={() => setCurrentQuestion(Math.max(0, currentQuestion - 1))}
            disabled={currentQuestion === 0 || submitting}
          >
            <ArrowLeft className="mr-2 h-4 w-4" />
            Previous
          </Button>

          <div className="flex items-center gap-2">
            {questions.map((_, index) => (
              <button
                key={index}
                onClick={() => setCurrentQuestion(index)}
                disabled={submitting}
                className={`w-8 h-8 rounded-full text-sm font-medium transition-colors ${
                  index === currentQuestion
                    ? "bg-blue-600 text-white"
                    : answers[questions[index].id]?.trim()
                      ? "bg-green-100 text-green-700 border border-green-300"
                      : "bg-gray-100 text-gray-600 hover:bg-gray-200"
                } ${submitting ? "opacity-50 cursor-not-allowed" : ""}`}
              >
                {index + 1}
              </button>
            ))}
          </div>

          {currentQuestion === questions.length - 1 ? (
            <Button
              onClick={() => setShowSubmitDialog(true)}
              disabled={submitting}
              className="bg-gradient-to-r from-green-600 to-green-700 hover:from-green-700 hover:to-green-800"
            >
              <Send className="mr-2 h-4 w-4" />
              Submit Quiz
            </Button>
          ) : (
            <Button
              onClick={() => setCurrentQuestion(Math.min(questions.length - 1, currentQuestion + 1))}
              disabled={submitting}
              className="bg-gradient-to-r from-blue-600 to-purple-600"
            >
              Next
              <ArrowRight className="ml-2 h-4 w-4" />
            </Button>
          )}
        </div>

        {/* Submit Confirmation Dialog */}
        <AlertDialog open={showSubmitDialog} onOpenChange={setShowSubmitDialog}>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Submit Quiz</AlertDialogTitle>
              <AlertDialogDescription>
                Are you sure you want to submit your quiz? You have answered {getAnsweredCount()} out of{" "}
                {questions.length} questions. This action cannot be undone.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel disabled={submitting}>Review Answers</AlertDialogCancel>
              <AlertDialogAction
                onClick={handleManualSubmit}
                disabled={submitting}
                className="bg-green-600 hover:bg-green-700"
              >
                {submitting ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    {evaluatingEssays ? "Evaluating Essays..." : "Submitting..."}
                  </>
                ) : (
                  "Submit Quiz"
                )}
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </div>
    </div>
  )
}

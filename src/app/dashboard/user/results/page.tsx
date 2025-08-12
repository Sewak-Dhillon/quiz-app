"use client";

import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabaseClient";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Alert, AlertDescription } from "@/components/ui/alert";
import {
  Brain,
  Trophy,
  Calendar,
  CheckCircle,
  XCircle,
  ArrowLeft,
  BarChart3,
  Loader2,
  AlertCircle,
  Star,
} from "lucide-react";

interface QuizResult {
  id: string;
  quiz_id: string;
  score: number;
  created_at: string;
  completed: boolean;
  quizzes: {
    title: string;
  };
  attempt_answers: {
    id: string;
    question_id: string;
    answer_text: string;
    is_correct: boolean;
    questions: {
      question_text: string;
      type: string;
    };
    selected_option?: {
      option_text: string;
      is_correct: boolean;
    };
  }[];
}

export default function ResultsPage() {
  const [results, setResults] = useState<QuizResult[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [selectedResult, setSelectedResult] = useState<QuizResult | null>(null);
  const router = useRouter();

  useEffect(() => {
    const fetchResults = async () => {
      try {
        const { data: userData } = await supabase.auth.getUser();
        const userId = userData?.user?.id;

        if (!userId) {
          router.push("/auth");
          return;
        }

        const { data: attempts, error } = await supabase
          .from("quiz_attempts")
          .select(
            `
            id,
            quiz_id,
            score,
            created_at,
            completed,
            quizzes (
              title
            ),
            attempt_answers (
              id,
              question_id,
              answer_text,
              is_correct,
              questions (
                question_text,
                type
              )
            )
          `
          )
          .eq("user_id", userId)
          .eq("completed", true)
          .order("created_at", { ascending: false });

        if (error) throw error;

        setResults(
          (attempts || []).map((attempt: any) => ({
            ...attempt,
            quizzes:
              attempt.quizzes && Array.isArray(attempt.quizzes)
                ? attempt.quizzes[0]
                : attempt.quizzes,
            attempt_answers: (attempt.attempt_answers || []).map(
              (ans: any) => ({
                ...ans,
                questions:
                  ans.questions && Array.isArray(ans.questions)
                    ? ans.questions[0]
                    : ans.questions,
              })
            ),
          }))
        );
      } catch (error: any) {
        setError(error.message);
      } finally {
        setLoading(false);
      }
    };

    fetchResults();
  }, [router]);

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString("en-US", {
      year: "numeric",
      month: "long",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  const getScoreColor = (score: number) => {
    if (score >= 80) return "text-green-600";
    if (score >= 60) return "text-yellow-600";
    return "text-red-600";
  };

  const getScoreBadgeVariant = (score: number) => {
    if (score >= 80) return "default";
    if (score >= 60) return "secondary";
    return "outline";
  };

  const getPerformanceLevel = (score: number) => {
    if (score >= 90) return "Excellent";
    if (score >= 80) return "Good";
    if (score >= 70) return "Average";
    if (score >= 60) return "Below Average";
    return "Needs Improvement";
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 via-indigo-50 to-purple-50 flex items-center justify-center">
        <div className="text-center">
          <Loader2 className="h-8 w-8 animate-spin mx-auto mb-4 text-blue-600" />
          <p className="text-gray-600">Loading your results...</p>
        </div>
      </div>
    );
  }

  if (selectedResult) {
    const correctAnswers = selectedResult.attempt_answers.filter(
      (ans) => ans.is_correct
    ).length;
    const totalQuestions = selectedResult.attempt_answers.length;

    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 via-indigo-50 to-purple-50">
        {/* Header */}
        <div className="flex items-center justify-between gap-4 mx-5 pt-5">
          <div className="flex items-center gap-3">
            <div className="bg-gradient-to-r from-blue-600 to-purple-600 p-2 rounded-lg">
              <Brain className="h-5 w-5 text-white" />
            </div>
            <div>
              <h1 className="text-2xl font-bold bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">
                Quiz Results
              </h1>
              <p className="text-gray-600 text-sm">
                Detailed breakdown of your performance
              </p>
            </div>
          </div>
          <Button
            variant="outline"
            onClick={() => setSelectedResult(null)}
            className="shrink-0"
          >
            <ArrowLeft className="mr-2 h-4 w-4" />
            Back to Results
          </Button>
        </div>
        <div className="container mx-auto p-6 max-w-4xl space-y-6">
          {/* Score Overview */}
          <Card className="bg-white/80 backdrop-blur-sm border-0 shadow-lg">
            <CardHeader>
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle className="text-xl">
                    {selectedResult.quizzes.title}
                  </CardTitle>
                  <CardDescription>
                    {formatDate(selectedResult.created_at)}
                  </CardDescription>
                </div>
                <div className="text-center">
                  <div
                    className={`text-4xl font-bold ${getScoreColor(
                      selectedResult.score
                    )}`}
                  >
                    {selectedResult.score.toFixed(1)}%
                  </div>
                  <Badge
                    variant={getScoreBadgeVariant(selectedResult.score)}
                    className={selectedResult.score >= 80 ? "bg-green-600" : ""}
                  >
                    {getPerformanceLevel(selectedResult.score)}
                  </Badge>
                </div>
              </div>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4">
                <div className="text-center p-4 bg-blue-50 rounded-lg">
                  <div className="text-2xl font-bold text-blue-600">
                    {correctAnswers}
                  </div>
                  <div className="text-sm text-blue-800">Correct Answers</div>
                </div>
                <div className="text-center p-4 bg-red-50 rounded-lg">
                  <div className="text-2xl font-bold text-red-600">
                    {totalQuestions - correctAnswers}
                  </div>
                  <div className="text-sm text-red-800">Incorrect Answers</div>
                </div>
                <div className="text-center p-4 bg-purple-50 rounded-lg">
                  <div className="text-2xl font-bold text-purple-600">
                    {totalQuestions}
                  </div>
                  <div className="text-sm text-purple-800">Total Questions</div>
                </div>
              </div>
              <Progress value={selectedResult.score} className="h-3" />
            </CardContent>
          </Card>

          {/* Question Breakdown */}
          <Card className="bg-white/80 backdrop-blur-sm border-0 shadow-lg">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <BarChart3 className="h-5 w-5" />
                Question Breakdown
              </CardTitle>
              <CardDescription>
                Review your answers for each question
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {selectedResult.attempt_answers.map((answer, index) => (
                <Card
                  key={answer.id}
                  className={`border-2 ${
                    answer.is_correct
                      ? "border-green-200 bg-green-50"
                      : "border-red-200 bg-red-50"
                  }`}
                >
                  <CardContent className="p-4">
                    <div className="flex items-start justify-between mb-3">
                      <div className="flex-1">
                        <h4 className="font-medium text-gray-900 mb-2">
                          Question {index + 1}: {answer.questions.question_text}
                        </h4>
                        <div className="space-y-2">
                          <div className="flex items-center gap-2">
                            <span className="text-sm font-medium text-gray-700">
                              Your Answer:
                            </span>
                            <span className="text-sm">
                              {answer.answer_text || "Not answered"}
                            </span>
                          </div>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        {answer.is_correct ? (
                          <div className="flex items-center gap-1 text-green-600">
                            <CheckCircle className="h-5 w-5" />
                            <span className="text-sm font-medium">Correct</span>
                          </div>
                        ) : (
                          <div className="flex items-center gap-1 text-red-600">
                            <XCircle className="h-5 w-5" />
                            <span className="text-sm font-medium">
                              Incorrect
                            </span>
                          </div>
                        )}
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </CardContent>
          </Card>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-indigo-50 to-purple-50">
      <div className="container mx-auto p-6 space-y-8">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="bg-gradient-to-r from-blue-600 to-purple-600 p-2 rounded-lg">
              <Brain className="h-6 w-6 text-white" />
            </div>
            <div>
              <h1 className="text-3xl font-bold bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">
                Quiz Results
              </h1>
              <p className="text-gray-600">
                Review your quiz performance and track your progress
              </p>
            </div>
          </div>
          <Button
            variant="outline"
            onClick={() => router.push("/dashboard/user")}
          >
            <ArrowLeft className="mr-2 h-4 w-4" />
            Back to Dashboard
          </Button>
        </div>

        {error && (
          <Alert variant="destructive">
            <AlertCircle className="h-4 w-4" />
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}

        {results.length === 0 ? (
          <Card className="bg-white/80 backdrop-blur-sm border-0 shadow-lg">
            <CardContent className="text-center py-12">
              <Trophy className="h-12 w-12 text-gray-400 mx-auto mb-4" />
              <h3 className="text-lg font-medium text-gray-900 mb-2">
                No results yet
              </h3>
              <p className="text-gray-500 mb-4">
                Complete some quizzes to see your results here
              </p>
              <Button
                onClick={() => router.push("/dashboard/user")}
                className="bg-gradient-to-r from-blue-600 to-purple-600"
              >
                Take a Quiz
              </Button>
            </CardContent>
          </Card>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {results.map((result) => {
              const correctAnswers = result.attempt_answers.filter(
                (ans) => ans.is_correct
              ).length;
              const totalQuestions = result.attempt_answers.length;

              return (
                <Card
                  key={result.id}
                  className="bg-white/80 backdrop-blur-sm border-0 shadow-lg hover:shadow-xl transition-shadow cursor-pointer"
                  onClick={() => setSelectedResult(result)}
                >
                  <CardHeader>
                    <div className="flex items-start justify-between">
                      <div className="flex-1">
                        <CardTitle className="text-lg line-clamp-2">
                          {result.quizzes.title}
                        </CardTitle>
                        <div className="flex items-center gap-2 mt-2">
                          <div className="flex items-center gap-1 text-gray-500">
                            <Calendar className="h-3 w-3" />
                            <span className="text-xs">
                              {formatDate(result.created_at)}
                            </span>
                          </div>
                        </div>
                      </div>
                      <div className="text-right">
                        <div
                          className={`text-2xl font-bold ${getScoreColor(
                            result.score
                          )}`}
                        >
                          {result.score.toFixed(1)}%
                        </div>
                        <Badge
                          variant={getScoreBadgeVariant(result.score)}
                          className={result.score >= 80 ? "bg-green-600" : ""}
                        >
                          {getPerformanceLevel(result.score)}
                        </Badge>
                      </div>
                    </div>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-3">
                      <div className="flex items-center justify-between text-sm">
                        <span className="text-gray-600">
                          Questions Answered
                        </span>
                        <span className="font-medium">
                          {correctAnswers}/{totalQuestions}
                        </span>
                      </div>
                      <Progress value={result.score} className="h-2" />
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-4 text-xs text-gray-500">
                          <div className="flex items-center gap-1">
                            <CheckCircle className="h-3 w-3 text-green-600" />
                            <span>{correctAnswers} correct</span>
                          </div>
                          <div className="flex items-center gap-1">
                            <XCircle className="h-3 w-3 text-red-600" />
                            <span>
                              {totalQuestions - correctAnswers} incorrect
                            </span>
                          </div>
                        </div>
                        {result.score >= 90 && (
                          <Star className="h-4 w-4 text-yellow-500" />
                        )}
                      </div>
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}

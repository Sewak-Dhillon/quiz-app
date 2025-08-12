"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { supabase } from "@/lib/supabaseClient";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription } from "@/components/ui/alert";
import {
  Brain,
  ArrowLeft,
  Edit,
  Globe,
  GlobeLock,
  Calendar,
  Users,
  CheckCircle,
  FileText,
  Loader2,
  AlertCircle,
  BarChart3,
  Eye,
} from "lucide-react";

interface Quiz {
  id: string;
  title: string;
  description: string;
  is_published: boolean;
  created_at: string;
  updated_at: string;
}

interface Question {
  id: string;
  question_text: string;
  type: "mcq" | "essay";
  options?: {
    id: string;
    option_text: string;
    is_correct: boolean;
  }[];
}

interface QuizStats {
  totalAttempts: number;
  averageScore: number;
  completionRate: number;
}

export default function QuizViewPage() {
  const params = useParams();
  const router = useRouter();
  const quizId = params?.id as string;

  const [quiz, setQuiz] = useState<Quiz | null>(null);
  const [questions, setQuestions] = useState<Question[]>([]);
  const [stats, setStats] = useState<QuizStats>({
    totalAttempts: 0,
    averageScore: 0,
    completionRate: 0,
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    if (quizId) {
      loadQuizData();
    }
  }, [quizId]);

  const loadQuizData = async () => {
    try {
      setLoading(true);

      // Load quiz details
      const { data: quizData, error: quizError } = await supabase
        .from("quizzes")
        .select("*")
        .eq("id", quizId)
        .single();

      if (quizError) throw quizError;

      // Load questions with options
      const { data: questionsData, error: questionsError } = await supabase
        .from("questions")
        .select(
          `
          *,
          options (*)
        `
        )
        .eq("quiz_id", quizId)
        .order("created_at", { ascending: true });

      if (questionsError) throw questionsError;

      // Load quiz statistics (you can implement this based on your quiz_attempts table)
      const { data: attemptsData } = await supabase
        .from("quiz_attempts")
        .select("score, completed")
        .eq("quiz_id", quizId);

      const totalAttempts = attemptsData?.length || 0;
      const completedAttempts =
        attemptsData?.filter((attempt) => attempt.completed) || [];
      const averageScore =
        completedAttempts.length > 0
          ? completedAttempts.reduce(
              (sum, attempt) => sum + (attempt.score || 0),
              0
            ) / completedAttempts.length
          : 0;
      const completionRate =
        totalAttempts > 0
          ? (completedAttempts.length / totalAttempts) * 100
          : 0;

      setQuiz(quizData);
      setQuestions(questionsData || []);
      setStats({
        totalAttempts,
        averageScore,
        completionRate,
      });
    } catch (error: any) {
      setError(error.message);
    } finally {
      setLoading(false);
    }
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString("en-US", {
      year: "numeric",
      month: "long",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 via-indigo-50 to-purple-50 flex items-center justify-center">
        <div className="text-center">
          <Loader2 className="h-8 w-8 animate-spin mx-auto mb-4 text-blue-600" />
          <p className="text-gray-600">Loading quiz...</p>
        </div>
      </div>
    );
  }

  if (error || !quiz) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 via-indigo-50 to-purple-50 flex items-center justify-center">
        <Card className="max-w-md">
          <CardContent className="pt-6">
            <Alert variant="destructive">
              <AlertCircle className="h-4 w-4" />
              <AlertDescription>{error || "Quiz not found"}</AlertDescription>
            </Alert>
            <Button
              onClick={() => router.push("/dashboard/admin")}
              className="w-full mt-4"
            >
              <ArrowLeft className="mr-2 h-4 w-4" />
              Back to Dashboard
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-indigo-50 to-purple-50">
      {/* Header */}
      <div className="flex mx-5 pt-5 justify-between items-center gap-4">
        <div className="flex items-center gap-3">
          <div className="bg-gradient-to-r from-blue-600 to-purple-600 p-2 rounded-lg">
            <Brain className="h-5 w-5 text-white" />
          </div>
          <div>
            <h1 className="text-2xl font-bold bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">
              Quiz Preview
            </h1>
            <p className="text-gray-600 text-sm">View and analyze your quiz</p>
          </div>
        </div>
        <Button
          variant="outline"
          onClick={() => router.push("/dashboard/admin")}
          className="shrink-0"
        >
          <ArrowLeft className="mr-2 h-4 w-4" />
          Back
        </Button>
      </div>
      <div className="container mx-auto p-6 space-y-6">
        {/* Quiz Overview */}
        <Card className="bg-white/80 backdrop-blur-sm border-0 shadow-lg">
          <CardHeader>
            <div className="flex items-start justify-between">
              <div className="space-y-2">
                <div className="flex items-center gap-3">
                  <CardTitle className="text-2xl">{quiz.title}</CardTitle>
                  <Badge
                    variant={quiz.is_published ? "default" : "secondary"}
                    className="text-sm"
                  >
                    {quiz.is_published ? (
                      <>
                        <Globe className="mr-1 h-3 w-3" />
                        Published
                      </>
                    ) : (
                      <>
                        <GlobeLock className="mr-1 h-3 w-3" />
                        Draft
                      </>
                    )}
                  </Badge>
                </div>
                <CardDescription className="text-base">
                  {quiz.description}
                </CardDescription>
              </div>
              <Button
                onClick={() =>
                  router.push(`/dashboard/admin/quiz/${quizId}/edit`)
                }
                className="bg-gradient-to-r from-blue-600 to-purple-600"
              >
                <Edit className="mr-2 h-4 w-4" />
                Edit Quiz
              </Button>
            </div>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="flex items-center gap-3 p-3 bg-blue-50 rounded-lg">
                <Calendar className="h-5 w-5 text-blue-600" />
                <div>
                  <p className="text-sm font-medium text-blue-900">Created</p>
                  <p className="text-xs text-blue-700">
                    {formatDate(quiz.created_at)}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-3 p-3 bg-green-50 rounded-lg">
                <CheckCircle className="h-5 w-5 text-green-600" />
                <div>
                  <p className="text-sm font-medium text-green-900">
                    Questions
                  </p>
                  <p className="text-xs text-green-700">
                    {questions.length} total
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-3 p-3 bg-purple-50 rounded-lg">
                <Users className="h-5 w-5 text-purple-600" />
                <div>
                  <p className="text-sm font-medium text-purple-900">
                    Attempts
                  </p>
                  <p className="text-xs text-purple-700">
                    {stats.totalAttempts} total
                  </p>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Quiz Statistics */}
        <Card className="bg-white/80 backdrop-blur-sm border-0 shadow-lg">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <BarChart3 className="h-5 w-5" />
              Quiz Statistics
            </CardTitle>
            <CardDescription>Performance metrics and analytics</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div className="text-center p-4 bg-gradient-to-br from-blue-50 to-blue-100 rounded-lg">
                <div className="text-3xl font-bold text-blue-600 mb-2">
                  {stats.totalAttempts}
                </div>
                <div className="text-sm text-blue-800">Total Attempts</div>
              </div>
              <div className="text-center p-4 bg-gradient-to-br from-green-50 to-green-100 rounded-lg">
                <div className="text-3xl font-bold text-green-600 mb-2">
                  {stats.averageScore.toFixed(1)}%
                </div>
                <div className="text-sm text-green-800">Average Score</div>
              </div>
              <div className="text-center p-4 bg-gradient-to-br from-purple-50 to-purple-100 rounded-lg">
                <div className="text-3xl font-bold text-purple-600 mb-2">
                  {stats.completionRate.toFixed(1)}%
                </div>
                <div className="text-sm text-purple-800">Completion Rate</div>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Questions Preview */}
        <Card className="bg-white/80 backdrop-blur-sm border-0 shadow-lg">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Eye className="h-5 w-5" />
              Questions Preview
              <Badge variant="secondary">{questions.length}</Badge>
            </CardTitle>
            <CardDescription>Review all questions in this quiz</CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            {questions.length === 0 ? (
              <div className="text-center py-12">
                <FileText className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                <h3 className="text-lg font-medium text-gray-900 mb-2">
                  No questions yet
                </h3>
                <p className="text-gray-500 mb-4">
                  Add questions to make this quiz interactive
                </p>
                <Button
                  onClick={() =>
                    router.push(`/dashboard/admin/quiz/${quizId}/edit`)
                  }
                  className="bg-gradient-to-r from-blue-600 to-purple-600"
                >
                  <Edit className="mr-2 h-4 w-4" />
                  Add Questions
                </Button>
              </div>
            ) : (
              questions.map((question, index) => (
                <Card key={question.id} className="border-2 border-gray-100">
                  <CardHeader className="pb-3">
                    <div className="flex items-center justify-between">
                      <CardTitle className="text-lg">
                        Question {index + 1}
                      </CardTitle>
                      <Badge
                        variant={
                          question.type === "mcq" ? "default" : "secondary"
                        }
                      >
                        {question.type === "mcq" ? (
                          <>
                            <CheckCircle className="mr-1 h-3 w-3" />
                            Multiple Choice
                          </>
                        ) : (
                          <>
                            <FileText className="mr-1 h-3 w-3" />
                            Essay
                          </>
                        )}
                      </Badge>
                    </div>
                  </CardHeader>
                  <CardContent>
                    <p className="text-gray-900 mb-4 font-medium">
                      {question.question_text}
                    </p>

                    {question.type === "mcq" && question.options && (
                      <div className="space-y-2">
                        <p className="text-sm font-medium text-gray-700 mb-3">
                          Answer Options:
                        </p>
                        {question.options.map((option, optionIndex) => (
                          <div
                            key={option.id}
                            className={`flex items-center gap-3 p-3 rounded-lg border-2 ${
                              option.is_correct
                                ? "border-green-200 bg-green-50"
                                : "border-gray-200 bg-gray-50"
                            }`}
                          >
                            <div className="flex items-center justify-center w-6 h-6 rounded-full bg-white border-2 border-gray-300 text-sm font-medium">
                              {String.fromCharCode(65 + optionIndex)}
                            </div>
                            <span className="flex-1">{option.option_text}</span>
                            {option.is_correct && (
                              <Badge variant="default" className="bg-green-600">
                                <CheckCircle className="mr-1 h-3 w-3" />
                                Correct
                              </Badge>
                            )}
                          </div>
                        ))}
                      </div>
                    )}

                    {question.type === "essay" && (
                      <div className="p-4 bg-gray-50 rounded-lg border-2 border-dashed border-gray-300">
                        <div className="flex items-center gap-2 text-gray-600">
                          <FileText className="h-4 w-4" />
                          <span className="text-sm">
                            Essay question - requires written response
                          </span>
                        </div>
                      </div>
                    )}
                  </CardContent>
                </Card>
              ))
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

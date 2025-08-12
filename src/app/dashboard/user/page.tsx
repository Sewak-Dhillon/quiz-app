"use client";

import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabaseClient";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Progress } from "@/components/ui/progress";
import { Alert, AlertDescription } from "@/components/ui/alert";
import {
  Brain,
  BookOpen,
  Trophy,
  Clock,
  CheckCircle,
  Play,
  BarChart3,
  Calendar,
  Target,
  Loader2,
  AlertCircle,
  Star,
  User,
  LogOut,
} from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { createClientComponentClient } from "@supabase/auth-helpers-nextjs";
import Cookies from "js-cookie";
import { useRouter } from "next/navigation";

interface Quiz {
  id: string;
  title: string;
  description: string;
  is_published: boolean;
  created_at: string;
  questions_count?: number;
}

interface Attempt {
  quiz_id: string;
  score: number;
  created_at: string;
  completed: boolean;
  total_questions?: number;
  quizzes?: {
    title: string;
    id: string;
  }[];
}

interface UserStats {
  totalAttempts: number;
  averageScore: number;
  completedQuizzes: number;
  bestScore: number;
}

export default function UserDashboard() {
  const [quizzes, setQuizzes] = useState<Quiz[]>([]);
  const [attempts, setAttempts] = useState<Attempt[]>([]);
  const router = useRouter();
  const [stats, setStats] = useState<UserStats>({

    totalAttempts: 0,
    averageScore: 0,
    completedQuizzes: 0,
    bestScore: 0,
  });
  const [userId, setUserId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const fetchUser = async () => {
      try {
        const { data, error } = await supabase.auth.getUser();
        if (error) throw error;

        const id = data?.user?.id;
        if (id) {
          setUserId(id);
          await Promise.all([fetchQuizzes(), fetchUserProgress(id)]);
        }
      } catch (error: any) {
        setError(error.message);
      } finally {
        setLoading(false);
      }
    };

    fetchUser();
  }, []);

  const fetchQuizzes = async () => {
    const { data, error } = await supabase
      .from("quizzes")
      .select(
        `
        *,
        questions:questions(count)
      `
      )
      .eq("is_published", true)
      .order("created_at", { ascending: false });

    if (!error && data) {
      const processedQuizzes = data.map((quiz) => ({
        ...quiz,
        questions_count: quiz.questions?.[0]?.count || 0,
      }));
      setQuizzes(processedQuizzes);
    }
  };

  const SignOut = async () => {
    const supabase = createClientComponentClient();

    const { error } = await supabase.auth.signOut();
    if (error) {
      console.error("Client sign out error:", error.message);
      return;
    }

    Cookies.remove("access_token");
    Cookies.remove("refresh_token");
    Cookies.remove("user_id");
    Cookies.remove("role");

    router.push("/auth")
  };

  const fetchUserProgress = async (uid: string) => {
    try {
      // First, get all quiz attempts for the user
      const { data: attemptsData, error: attemptsError } = await supabase
        .from("quiz_attempts")
        .select(
          `
        quiz_id,
        score,
        created_at,
        completed,
        quizzes!inner(
          title,
          id
        )
      `
        )
        .eq("user_id", uid)
        .order("created_at", { ascending: false });

      if (attemptsError) throw attemptsError;

      // For each attempt, get the question count to calculate proper percentages
      const processedAttempts = await Promise.all(
        (attemptsData || []).map(async (attempt) => {
          const { data: questionCount } = await supabase
            .from("questions")
            .select("id", { count: "exact" })
            .eq("quiz_id", attempt.quiz_id);

          return {
            ...attempt,
            total_questions: questionCount?.length || 0,
          };
        })
      );

      setAttempts(processedAttempts);

      // Calculate stats from the processed attempts
      const completedAttempts = processedAttempts.filter((a) => a.completed);
      const scores = completedAttempts.map((a) => a.score || 0);
      const averageScore =
        scores.length > 0
          ? scores.reduce((a, b) => a + b, 0) / scores.length
          : 0;
      const bestScore = scores.length > 0 ? Math.max(...scores) : 0;

      setStats({
        totalAttempts: processedAttempts.length,
        averageScore,
        completedQuizzes: completedAttempts.length,
        bestScore,
      });
    } catch (error: any) {
      console.error("Error fetching user progress:", error);
      setError("Failed to load progress data");
    }
  };

  const isAttempted = (quizId: string) =>
    attempts.some((a) => a.quiz_id === quizId);

  const getQuizTitle = (quizId: string) => {
    // First try to find from attempts data (which includes quiz title)
    const attemptWithQuiz = attempts.find((a) => a.quiz_id === quizId);
    if (attemptWithQuiz?.quizzes?.[0]?.title) {
      return attemptWithQuiz.quizzes?.[0]?.title;
    }

    // Fallback to quizzes array
    const quiz = quizzes.find((q) => q.id === quizId);
    return quiz ? quiz.title : `Quiz ID: ${quizId}`;
  };

  const getScorePercentage = (score: number, totalQuestions: number) => {
    // If score is already a percentage (0-100), return as is
    if (score <= 100) {
      return Math.round(score);
    }
    // If score is a count of correct answers, calculate percentage
    return totalQuestions > 0 ? Math.round((score / totalQuestions) * 100) : 0;
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString("en-US", {
      year: "numeric",
      month: "short",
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
          <p className="text-gray-600">Loading your dashboard...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-indigo-50 to-purple-50">
      <div className="container mx-auto p-6 space-y-8">
        {/* Header */}
        <div className="flex items-center gap-3">
          <div className="bg-gradient-to-r from-blue-600 to-purple-600 p-2 rounded-lg">
            <Brain className="h-6 w-6 text-white" />
          </div>
          <div>
            <h1 className="text-3xl font-bold bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">
              My Dashboard
            </h1>
            <p className="text-gray-600">
              Track your learning progress and take new quizzes
            </p>
          </div>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="outline" size="icon">
                <User className="h-4 w-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              {/* <DropdownMenuItem disabled>
                  <User className="mr-2 h-4 w-4" />
                  Admin Account
                </DropdownMenuItem>
                <DropdownMenuSeparator /> */}
              <DropdownMenuItem
                onClick={() => SignOut()}
                className="text-red-600 focus:text-red-600"
              >
                <LogOut className="mr-2 h-4 w-4" />
                Sign Out
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>

        {error && (
          <Alert variant="destructive">
            <AlertCircle className="h-4 w-4" />
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}

        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          <Card className="bg-white/80 backdrop-blur-sm border-0 shadow-lg">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium text-gray-600">
                Total Attempts
              </CardTitle>
              <BookOpen className="h-4 w-4 text-blue-600" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-gray-900">
                {stats.totalAttempts}
              </div>
              <p className="text-xs text-gray-500 mt-1">Quizzes attempted</p>
            </CardContent>
          </Card>

          <Card className="bg-white/80 backdrop-blur-sm border-0 shadow-lg">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium text-gray-600">
                Average Score
              </CardTitle>
              <Target className="h-4 w-4 text-green-600" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-gray-900">
                {stats.averageScore.toFixed(1)}%
              </div>
              <p className="text-xs text-gray-500 mt-1">Overall performance</p>
            </CardContent>
          </Card>

          <Card className="bg-white/80 backdrop-blur-sm border-0 shadow-lg">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium text-gray-600">
                Completed
              </CardTitle>
              <CheckCircle className="h-4 w-4 text-purple-600" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-gray-900">
                {stats.completedQuizzes}
              </div>
              <p className="text-xs text-gray-500 mt-1">Finished quizzes</p>
            </CardContent>
          </Card>

          <Card className="bg-white/80 backdrop-blur-sm border-0 shadow-lg">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium text-gray-600">
                Best Score
              </CardTitle>
              <Trophy className="h-4 w-4 text-orange-600" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-gray-900">
                {stats.bestScore.toFixed(1)}%
              </div>
              <p className="text-xs text-gray-500 mt-1">Personal best</p>
            </CardContent>
          </Card>
        </div>

        {/* Main Content */}
        <Card className="bg-white/80 backdrop-blur-sm border-0 shadow-lg">
          <Tabs defaultValue="quizzes" className="w-full">
            <CardHeader>
              <TabsList className="grid w-full grid-cols-2">
                <TabsTrigger
                  value="quizzes"
                  className="flex items-center gap-2"
                >
                  <Play className="h-4 w-4" />
                  Available Quizzes
                </TabsTrigger>
                <TabsTrigger
                  value="progress"
                  className="flex items-center gap-2"
                >
                  <BarChart3 className="h-4 w-4" />
                  My Progress
                </TabsTrigger>
              </TabsList>
            </CardHeader>

            <CardContent>
              <TabsContent value="quizzes" className="space-y-6">
                {quizzes.length === 0 ? (
                  <div className="text-center py-12">
                    <BookOpen className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                    <h3 className="text-lg font-medium text-gray-900 mb-2">
                      No quizzes available
                    </h3>
                    <p className="text-gray-500">
                      Check back later for new quizzes to attempt
                    </p>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {quizzes.map((quiz) => (
                      <Card
                        key={quiz.id}
                        className="bg-white border-0 shadow-md hover:shadow-lg transition-shadow"
                      >
                        <CardHeader className="pb-3">
                          <div className="flex items-start justify-between">
                            <div className="flex-1">
                              <CardTitle className="text-lg line-clamp-2">
                                {quiz.title}
                              </CardTitle>
                              <div className="flex items-center gap-2 mt-2">
                                <Badge variant="outline" className="text-xs">
                                  {quiz.questions_count || 0} questions
                                </Badge>
                                {isAttempted(quiz.id) && (
                                  <Badge
                                    variant="default"
                                    className="text-xs bg-green-600"
                                  >
                                    <CheckCircle className="mr-1 h-3 w-3" />
                                    Completed
                                  </Badge>
                                )}
                              </div>
                            </div>
                          </div>
                        </CardHeader>
                        <CardContent className="pt-0">
                          <p className="text-sm text-gray-600 line-clamp-2 mb-4">
                            {quiz.description}
                          </p>

                          <div className="flex items-center justify-between text-xs text-gray-500 mb-4">
                            <div className="flex items-center gap-1">
                              <Calendar className="h-3 w-3" />
                              {formatDate(quiz.created_at)}
                            </div>
                            <div className="flex items-center gap-1">
                              <Clock className="h-3 w-3" />~
                              {Math.max(
                                1,
                                Math.ceil((quiz.questions_count || 0) * 1.5)
                              )}{" "}
                              min
                            </div>
                          </div>

                          {isAttempted(quiz.id) ? (
                            <div className="space-y-2">
                              <div className="flex items-center justify-between text-sm">
                                <span className="text-green-600 font-medium">
                                  Quiz Completed
                                </span>
                                <Link href="/dashboard/user/results">
                                  <Button variant="outline" size="sm">
                                    View Results
                                  </Button>
                                </Link>
                              </div>
                            </div>
                          ) : (
                            <Link
                              href={`/dashboard/user/quiz/${quiz.id}/attempt`}
                            >
                              <Button className="w-full bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700">
                                <Play className="mr-2 h-4 w-4" />
                                Start Quiz
                              </Button>
                            </Link>
                          )}
                        </CardContent>
                      </Card>
                    ))}
                  </div>
                )}
              </TabsContent>

              <TabsContent value="progress" className="space-y-6">
                {attempts.length === 0 ? (
                  <div className="text-center py-12">
                    <BarChart3 className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                    <h3 className="text-lg font-medium text-gray-900 mb-2">
                      No attempts yet
                    </h3>
                    <p className="text-gray-500 mb-4">
                      Start taking quizzes to see your progress here
                    </p>
                    <Button className="bg-gradient-to-r from-blue-600 to-purple-600">
                      <Play className="mr-2 h-4 w-4" />
                      Take Your First Quiz
                    </Button>
                  </div>
                ) : (
                  <div className="space-y-4">
                    <div className="flex items-center justify-between">
                      <h3 className="text-lg font-semibold">Recent Attempts</h3>
                      <Link href="/dashboard/user/results">
                        <Button variant="outline" size="sm">
                          View All Results
                        </Button>
                      </Link>
                    </div>

                    <div className="space-y-4">
                      {attempts.slice(0, 5).map((attempt, index) => {
                        // Handle both percentage scores and raw scores
                        const displayScore =
                          attempt?.score == null
                            ? 0
                            : attempt.score <= 100
                            ? attempt.score
                            : attempt?.total_questions &&
                              attempt.total_questions > 0
                            ? (attempt.score / attempt.total_questions) * 100
                            : 0;

                        return (
                          <Card
                            key={index}
                            className="bg-white border-0 shadow-sm"
                          >
                            <CardContent className="p-4">
                              <div className="flex items-center justify-between mb-3">
                                <div className="flex-1">
                                  <h4 className="font-medium text-gray-900">
                                    {attempt.quizzes?.[0]?.title ||
                                      getQuizTitle(attempt.quiz_id)}
                                  </h4>
                                  <p className="text-sm text-gray-500">
                                    {formatDate(attempt.created_at)}
                                  </p>
                                  <div className="flex items-center gap-2 mt-1">
                                    <Badge
                                      variant={
                                        attempt.completed
                                          ? "default"
                                          : "secondary"
                                      }
                                      className="text-xs"
                                    >
                                      {attempt.completed
                                        ? "Completed"
                                        : "In Progress"}
                                    </Badge>
                                    {attempt?.total_questions &&
                                      attempt.total_questions > 0 && (
                                        <span className="text-xs text-gray-500">
                                          {attempt.total_questions} questions
                                        </span>
                                      )}
                                  </div>
                                </div>
                                <div className="text-right">
                                  <div className="flex items-center gap-2">
                                    <Badge
                                      variant={
                                        displayScore >= 80
                                          ? "default"
                                          : displayScore >= 60
                                          ? "secondary"
                                          : "outline"
                                      }
                                      className={
                                        displayScore >= 80
                                          ? "bg-green-600"
                                          : displayScore >= 60
                                          ? "bg-yellow-600"
                                          : "bg-red-600 text-white"
                                      }
                                    >
                                      {displayScore?.toFixed(1)}%
                                    </Badge>
                                    {displayScore >= 80 && (
                                      <Star className="h-4 w-4 text-yellow-500" />
                                    )}
                                  </div>
                                  {attempt?.total_questions &&
                                    attempt.completed &&
                                    attempt?.total_questions > 0 && (
                                      <p className="text-xs text-gray-500 mt-1">
                                        {Math.round(
                                          (displayScore / 100) *
                                            attempt.total_questions
                                        )}
                                        /{attempt.total_questions} correct
                                      </p>
                                    )}
                                </div>
                              </div>
                              <Progress value={displayScore} className="h-2" />
                            </CardContent>
                          </Card>
                        );
                      })}
                    </div>
                  </div>
                )}
              </TabsContent>
            </CardContent>
          </Tabs>
        </Card>
      </div>
    </div>
  );
}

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
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Alert, AlertDescription } from "@/components/ui/alert";
import {
  Brain,
  Plus,
  Search,
  Filter,
  Eye,
  Edit,
  Trash2,
  Globe,
  GlobeLock,
  Calendar,
  Users,
  BookOpen,
  TrendingUp,
  Loader2,
  AlertCircle,
  MoreVertical,
  User,
  LogOut,
} from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { createClientComponentClient } from "@supabase/auth-helpers-nextjs";
import Cookies from "js-cookie";

interface Quiz {
  id: string;
  title: string;
  description: string;
  is_published: boolean;
  created_at: string;
  questions_count?: number;
  attempts_count?: number;
}

interface DashboardStats {
  totalQuizzes: number;
  publishedQuizzes: number;
  totalAttempts: number;
  averageScore: number;
}

export default function AdminDashboard() {
  const [quizzes, setQuizzes] = useState<Quiz[]>([]);
  const [filteredQuizzes, setFilteredQuizzes] = useState<Quiz[]>([]);
  const [stats, setStats] = useState<DashboardStats>({
    totalQuizzes: 0,
    publishedQuizzes: 0,
    totalAttempts: 0,
    averageScore: 0,
  });
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [filterStatus, setFilterStatus] = useState<
    "all" | "published" | "draft"
  >("all");
  const [deleteQuizId, setDeleteQuizId] = useState<string | null>(null);
  const [actionLoading, setActionLoading] = useState<string | null>(null);
  const [error, setError] = useState("");
  const router = useRouter();

  const fetchQuizzes = async () => {
    try {
      setLoading(true);

      // Get quizzes with questions and attempt counts
      const { data: quizzesData, error: quizzesError } = await supabase
        .from("quizzes")
        .select(
          `
        *,
        questions(count),
        quiz_attempts(count)
      `
        )
        .order("created_at", { ascending: false });

      if (quizzesError) throw quizzesError;

      // Get all quiz attempts to compute average score
      const { data: allAttempts, error: attemptsError } = await supabase
        .from("quiz_attempts")
        .select("score, quiz_id");

      if (attemptsError) throw attemptsError;

      const processedQuizzes =
        quizzesData?.map((quiz) => {
          const attemptsForQuiz = allAttempts?.filter(
            (a) => a.quiz_id === quiz.id
          );
          const totalScores =
            attemptsForQuiz?.reduce((acc, a) => acc + (a.score || 0), 0) || 0;
          const attemptsCount = attemptsForQuiz?.length || 0;
          const avgScore = attemptsCount > 0 ? totalScores / attemptsCount : 0;

          return {
            ...quiz,
            questions_count: quiz.questions?.[0]?.count || 0,
            attempts_count: attemptsCount,
            average_score: avgScore,
          };
        }) || [];

      setQuizzes(processedQuizzes);
      setFilteredQuizzes(processedQuizzes);

      // Stats
      const totalQuizzes = processedQuizzes.length;
      const publishedQuizzes = processedQuizzes.filter(
        (q) => q.is_published
      ).length;
      const totalAttempts = processedQuizzes.reduce(
        (sum, q) => sum + (q.attempts_count || 0),
        0
      );
      const avgScoreTotal = processedQuizzes.reduce(
        (sum, q) => sum + (q.average_score || 0),
        0
      );
      const averageScore = totalQuizzes > 0 ? avgScoreTotal / totalQuizzes : 0;

      setStats({
        totalQuizzes,
        publishedQuizzes,
        totalAttempts,
        averageScore: Math.round(averageScore),
      });
    } catch (error: any) {
      setError(error.message);
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (id: string) => {
    try {
      setActionLoading(id);
      const { error } = await supabase.from("quizzes").delete().eq("id", id);

      if (error) throw error;

      await fetchQuizzes();
      setDeleteQuizId(null);
    } catch (error: any) {
      setError(error.message);
    } finally {
      setActionLoading(null);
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

    router.push("/auth");
  };

  const handlePublish = async (id: string, publish: boolean) => {
    try {
      setActionLoading(id);
      const { error } = await supabase
        .from("quizzes")
        .update({ is_published: publish })
        .eq("id", id);

      if (error) throw error;

      await fetchQuizzes();
    } catch (error: any) {
      setError(error.message);
    } finally {
      setActionLoading(null);
    }
  };

  // Filter quizzes based on search and status
  useEffect(() => {
    let filtered = quizzes;

    // Filter by search term
    if (searchTerm) {
      filtered = filtered.filter(
        (quiz) =>
          quiz.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
          quiz.description.toLowerCase().includes(searchTerm.toLowerCase())
      );
    }

    // Filter by status
    if (filterStatus !== "all") {
      filtered = filtered.filter((quiz) =>
        filterStatus === "published" ? quiz.is_published : !quiz.is_published
      );
    }

    setFilteredQuizzes(filtered);
  }, [quizzes, searchTerm, filterStatus]);

  useEffect(() => {
    fetchQuizzes();
  }, []);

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
          <p className="text-gray-600">Loading dashboard...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-indigo-50 to-purple-50">
      <div className="container mx-auto p-6 space-y-8">
        {/* Header */}
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
          <div className="flex items-center gap-3">
            <div className="bg-gradient-to-r from-blue-600 to-purple-600 p-2 rounded-lg">
              <Brain className="h-6 w-6 text-white" />
            </div>
            <div>
              <h1 className="text-3xl font-bold bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">
                Admin Dashboard
              </h1>
              <p className="text-gray-600">
                Manage your quizzes and track performance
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
          <Button
            onClick={() => router.push("/dashboard/admin/quiz/create")}
            className="bg-gradient-to-r from-green-600 to-green-700 hover:from-green-700 hover:to-green-800 text-white"
          >
            <Plus className="mr-2 h-4 w-4" />
            Create New Quiz
          </Button>
        </div>

        {/* Error Alert */}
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
                Total Quizzes
              </CardTitle>
              <BookOpen className="h-4 w-4 text-blue-600" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-gray-900">
                {stats.totalQuizzes}
              </div>
              <p className="text-xs text-gray-500 mt-1">All created quizzes</p>
            </CardContent>
          </Card>

          <Card className="bg-white/80 backdrop-blur-sm border-0 shadow-lg">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium text-gray-600">
                Published
              </CardTitle>
              <Globe className="h-4 w-4 text-green-600" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-gray-900">
                {stats.publishedQuizzes}
              </div>
              <p className="text-xs text-gray-500 mt-1">Live quizzes</p>
            </CardContent>
          </Card>

          <Card className="bg-white/80 backdrop-blur-sm border-0 shadow-lg">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium text-gray-600">
                Total Attempts
              </CardTitle>
              <Users className="h-4 w-4 text-purple-600" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-gray-900">
                {stats.totalAttempts}
              </div>
              <p className="text-xs text-gray-500 mt-1">Quiz attempts</p>
            </CardContent>
          </Card>

          <Card className="bg-white/80 backdrop-blur-sm border-0 shadow-lg">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium text-gray-600">
                Performance
              </CardTitle>
              <TrendingUp className="h-4 w-4 text-orange-600" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-gray-900">85%</div>
              <p className="text-xs text-gray-500 mt-1">Avg. completion rate</p>
            </CardContent>
          </Card>
        </div>

        {/* Filters and Search */}
        <Card className="bg-white/80 backdrop-blur-sm border-0 shadow-lg">
          <CardHeader>
            <CardTitle className="text-lg">Quiz Management</CardTitle>
            <CardDescription>
              Search, filter, and manage your quizzes
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="flex flex-col md:flex-row gap-4 mb-6">
              <div className="relative flex-1">
                <Search className="absolute left-3 top-3 h-4 w-4 text-gray-400" />
                <Input
                  placeholder="Search quizzes..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-10"
                />
              </div>
              <Select
                value={filterStatus}
                onValueChange={(value: "all" | "published" | "draft") =>
                  setFilterStatus(value)
                }
              >
                <SelectTrigger className="w-full md:w-48">
                  <Filter className="mr-2 h-4 w-4" />
                  <SelectValue placeholder="Filter by status" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Quizzes</SelectItem>
                  <SelectItem value="published">Published</SelectItem>
                  <SelectItem value="draft">Draft</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {/* Quiz Grid */}
            {filteredQuizzes.length === 0 ? (
              <div className="text-center py-12">
                <BookOpen className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                <h3 className="text-lg font-medium text-gray-900 mb-2">
                  No quizzes found
                </h3>
                <p className="text-gray-500 mb-4">
                  {searchTerm || filterStatus !== "all"
                    ? "Try adjusting your search or filter criteria"
                    : "Get started by creating your first quiz"}
                </p>
                {!searchTerm && filterStatus === "all" && (
                  <Button
                    onClick={() => router.push("/dashboard/admin/quiz/create")}
                    className="bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700"
                  >
                    <Plus className="mr-2 h-4 w-4" />
                    Create Your First Quiz
                  </Button>
                )}
              </div>
            ) : (
              <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-6">
                {filteredQuizzes.map((quiz) => (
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
                            <Badge
                              variant={
                                quiz.is_published ? "default" : "secondary"
                              }
                              className="text-xs"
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
                            <Badge variant="outline" className="text-xs">
                              {quiz.questions_count || 0} questions
                            </Badge>
                          </div>
                        </div>
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button
                              variant="ghost"
                              size="sm"
                              className="h-8 w-8 p-0"
                            >
                              <MoreVertical className="h-4 w-4" />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end">
                            <DropdownMenuItem
                              onClick={() =>
                                router.push(
                                  `/dashboard/admin/quiz/${quiz.id}/view`
                                )
                              }
                            >
                              <Eye className="mr-2 h-4 w-4" />
                              View
                            </DropdownMenuItem>
                            <DropdownMenuItem
                              onClick={() =>
                                router.push(
                                  `/dashboard/admin/quiz/${quiz.id}/edit`
                                )
                              }
                            >
                              <Edit className="mr-2 h-4 w-4" />
                              Edit
                            </DropdownMenuItem>
                            <DropdownMenuSeparator />
                            <DropdownMenuItem
                              onClick={() =>
                                handlePublish(quiz.id, !quiz.is_published)
                              }
                              disabled={actionLoading === quiz.id}
                            >
                              {quiz.is_published ? (
                                <>
                                  <GlobeLock className="mr-2 h-4 w-4" />
                                  Unpublish
                                </>
                              ) : (
                                <>
                                  <Globe className="mr-2 h-4 w-4" />
                                  Publish
                                </>
                              )}
                            </DropdownMenuItem>
                            <DropdownMenuSeparator />
                            <DropdownMenuItem
                              onClick={() => setDeleteQuizId(quiz.id)}
                              className="text-red-600 focus:text-red-600"
                            >
                              <Trash2 className="mr-2 h-4 w-4" />
                              Delete
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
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
                          <Users className="h-3 w-3" />
                          {quiz.attempts_count || 0} attempts
                        </div>
                      </div>

                      <div className="flex gap-2">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() =>
                            router.push(`/dashboard/admin/quiz/${quiz.id}/view`)
                          }
                          className="flex-1"
                        >
                          <Eye className="mr-1 h-3 w-3" />
                          View
                        </Button>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() =>
                            router.push(`/dashboard/admin/quiz/${quiz.id}/edit`)
                          }
                          className="flex-1"
                        >
                          <Edit className="mr-1 h-3 w-3" />
                          Edit
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Delete Confirmation Dialog */}
        <AlertDialog
          open={!!deleteQuizId}
          onOpenChange={() => setDeleteQuizId(null)}
        >
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Delete Quiz</AlertDialogTitle>
              <AlertDialogDescription>
                Are you sure you want to delete this quiz? This action cannot be
                undone and will permanently remove the quiz and all associated
                data.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Cancel</AlertDialogCancel>
              <AlertDialogAction
                onClick={() => deleteQuizId && handleDelete(deleteQuizId)}
                className="bg-red-600 hover:bg-red-700"
                disabled={!!actionLoading}
              >
                {actionLoading ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Deleting...
                  </>
                ) : (
                  "Delete Quiz"
                )}
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </div>
    </div>
  );
}

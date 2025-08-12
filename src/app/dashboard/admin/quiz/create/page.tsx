"use client";

import { useState } from "react";
import { supabase } from "@/lib/supabaseClient";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Brain,
  Save,
  ArrowLeft,
  Plus,
  Trash2,
  CheckCircle,
  FileText,
  AlertCircle,
  Loader2,
  HelpCircle,
  Eye,
} from "lucide-react";

type QuestionType = "mcq" | "essay";

interface Question {
  id?: string;
  question_text: string;
  type: QuestionType;
  options?: { option_text: string; is_correct: boolean }[];
}

export default function CreateQuizPage() {
  const router = useRouter();
  const [quizTitle, setQuizTitle] = useState("");
  const [description, setDescription] = useState("");
  const [questions, setQuestions] = useState<Question[]>([]);
  const [questionText, setQuestionText] = useState("");
  const [type, setType] = useState<QuestionType>("mcq");
  const [options, setOptions] = useState([
    { option_text: "", is_correct: false },
  ]);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const addQuestion = () => {
    if (!questionText.trim()) {
      setError("Question text is required");
      return;
    }

    if (type === "mcq") {
      const validOptions = options.filter((opt) => opt.option_text.trim());
      if (validOptions.length < 2) {
        setError("MCQ questions need at least 2 options");
        return;
      }
      if (!validOptions.some((opt) => opt.is_correct)) {
        setError("At least one option must be marked as correct");
        return;
      }
    }

    const newQuestion: Question = {
      question_text: questionText,
      type,
      options:
        type === "mcq"
          ? [...options.filter((opt) => opt.option_text.trim())]
          : [],
    };

    setQuestions([...questions, newQuestion]);
    setQuestionText("");
    setOptions([{ option_text: "", is_correct: false }]);
    setType("mcq");
    setError("");
  };

  const removeQuestion = (index: number) => {
    setQuestions(questions.filter((_, i) => i !== index));
  };

  const handleSaveQuiz = async () => {
    if (!quizTitle.trim()) {
      setError("Quiz title is required");
      return;
    }

    if (questions.length === 0) {
      setError("At least one question is required");
      return;
    }

    setSaving(true);
    setError("");

    try {
      const { data: quiz, error: quizError } = await supabase
        .from("quizzes")
        .insert([{ title: quizTitle, description, is_published: false }])
        .select()
        .single();

      if (!quiz || quizError) {
        throw new Error("Failed to create quiz");
      }

      for (const q of questions) {
        const { data: questionData, error: qError } = await supabase
          .from("questions")
          .insert([
            { quiz_id: quiz.id, question_text: q.question_text, type: q.type },
          ])
          .select()
          .single();

        if (qError) throw qError;

        if (q.type === "mcq" && questionData?.id) {
          const formattedOptions = q.options?.map((opt) => ({
            ...opt,
            question_id: questionData.id,
          }));
          if (formattedOptions?.length) {
            const { error: optionsError } = await supabase
              .from("options")
              .insert(formattedOptions);
            if (optionsError) throw optionsError;
          }
        }
      }

      router.push("/dashboard/admin");
    } catch (error: any) {
      setError(error.message);
    } finally {
      setSaving(false);
    }
  };

  const handleOptionChange = (
    i: number,
    key: "option_text" | "is_correct",
    value: string | boolean
  ) => {
    const updated = [...options];
    updated[i] = { ...updated[i], [key]: value };
    setOptions(updated);
  };

  const addOption = () => {
    setOptions([...options, { option_text: "", is_correct: false }]);
  };

  const removeOption = (index: number) => {
    if (options.length > 1) {
      setOptions(options.filter((_, i) => i !== index));
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-indigo-50 to-purple-50">
      <div className="container mx-auto p-6">
        <div className="flex items-center gap-4">
          <div className=" w-full flex items-center gap-3 mb-4">
            <div className="bg-gradient-to-r from-blue-600 to-purple-600 p-2 rounded-lg">
              <Brain className="h-5 w-5 text-white" />
            </div>
            <div>
              <h1 className="text-2xl font-bold bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">
                Create New Quiz
              </h1>
              <p className="text-gray-600 text-sm">
                Build an engaging quiz for your audience
              </p>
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
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* Left Panel: Form */}
          <div className="space-y-6">
            {error && (
              <Alert variant="destructive">
                <AlertCircle className="h-4 w-4" />
                <AlertDescription>{error}</AlertDescription>
              </Alert>
            )}

            {/* Quiz Details */}
            <Card className="bg-white/80 backdrop-blur-sm border-0 shadow-lg">
              <CardHeader>
                <CardTitle>Quiz Details</CardTitle>
                <CardDescription>
                  Set up the basic information for your quiz
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="title">Quiz Title *</Label>
                  <Input
                    id="title"
                    value={quizTitle}
                    onChange={(e) => setQuizTitle(e.target.value)}
                    placeholder="Enter an engaging quiz title"
                    className="text-lg font-medium"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="description">Description</Label>
                  <Textarea
                    id="description"
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder="Describe what this quiz is about"
                    rows={3}
                  />
                </div>
              </CardContent>
            </Card>

            {/* Add Question */}
            <Card className="bg-white/80 backdrop-blur-sm border-0 shadow-lg">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Plus className="h-5 w-5" />
                  Add Question
                </CardTitle>
                <CardDescription>
                  Create a new question for your quiz
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="question">Question Text *</Label>
                  <Textarea
                    id="question"
                    value={questionText}
                    onChange={(e) => setQuestionText(e.target.value)}
                    placeholder="Enter your question here"
                    rows={2}
                  />
                </div>

                <div className="space-y-2">
                  <Label>Question Type</Label>
                  <Select
                    value={type}
                    onValueChange={(value: QuestionType) => setType(value)}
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

                {type === "mcq" && (
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <Label>Answer Options</Label>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={addOption}
                        className="text-blue-600 bg-transparent"
                      >
                        <Plus className="mr-1 h-3 w-3" />
                        Add Option
                      </Button>
                    </div>
                    <div className="space-y-2">
                      {options.map((option, index) => (
                        <div
                          key={index}
                          className="flex items-center gap-3 p-3 bg-gray-50 rounded-lg"
                        >
                          <div className="flex items-center space-x-2">
                            <Checkbox
                              id={`option-${index}`}
                              checked={option.is_correct}
                              onCheckedChange={(checked) =>
                                handleOptionChange(
                                  index,
                                  "is_correct",
                                  checked as boolean
                                )
                              }
                            />
                            <Label
                              htmlFor={`option-${index}`}
                              className="text-sm font-medium text-green-600"
                            >
                              Correct
                            </Label>
                          </div>
                          <Input
                            value={option.option_text}
                            onChange={(e) =>
                              handleOptionChange(
                                index,
                                "option_text",
                                e.target.value
                              )
                            }
                            placeholder={`Option ${index + 1}`}
                            className="flex-1"
                          />
                          {options.length > 1 && (
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => removeOption(index)}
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

                <div className="flex gap-3">
                  <Button
                    onClick={addQuestion}
                    className="bg-gradient-to-r from-blue-600 to-purple-600 flex-1"
                  >
                    <Plus className="mr-2 h-4 w-4" />
                    Add Question
                  </Button>
                  <Button
                    onClick={handleSaveQuiz}
                    disabled={
                      saving || !quizTitle.trim() || questions.length === 0
                    }
                    className="bg-gradient-to-r from-green-600 to-green-700 hover:from-green-700 hover:to-green-800"
                  >
                    {saving ? (
                      <>
                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                        Saving...
                      </>
                    ) : (
                      <>
                        <Save className="mr-2 h-4 w-4" />
                        Save Quiz
                      </>
                    )}
                  </Button>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Right Panel: Preview */}
          <div className="space-y-6">
            <Card className="bg-white/80 backdrop-blur-sm border-0 shadow-lg">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Eye className="h-5 w-5" />
                  Quiz Preview
                  <Badge variant="secondary">
                    {questions.length} questions
                  </Badge>
                </CardTitle>
                <CardDescription>
                  Preview how your quiz will look
                </CardDescription>
              </CardHeader>
              <CardContent>
                {quizTitle && (
                  <div className="mb-6 p-4 bg-gradient-to-r from-blue-50 to-purple-50 rounded-lg border-2 border-blue-200">
                    <h3 className="text-xl font-bold text-gray-900 mb-2">
                      {quizTitle}
                    </h3>
                    {description && (
                      <p className="text-gray-700">{description}</p>
                    )}
                  </div>
                )}

                {questions.length === 0 ? (
                  <div className="text-center py-12">
                    <HelpCircle className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                    <h3 className="text-lg font-medium text-gray-900 mb-2">
                      No questions yet
                    </h3>
                    <p className="text-gray-500">
                      Add your first question to see the preview
                    </p>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {questions.map((question, index) => (
                      <Card key={index} className="border-2 border-gray-200">
                        <CardHeader className="pb-3">
                          <div className="flex items-center justify-between">
                            <CardTitle className="text-lg">
                              Question {index + 1}
                            </CardTitle>
                            <div className="flex items-center gap-2">
                              <Badge
                                variant={
                                  question.type === "mcq"
                                    ? "default"
                                    : "secondary"
                                }
                              >
                                {question.type === "mcq" ? "MCQ" : "Essay"}
                              </Badge>
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => removeQuestion(index)}
                                className="text-red-600 hover:text-red-700 hover:bg-red-50"
                              >
                                <Trash2 className="h-4 w-4" />
                              </Button>
                            </div>
                          </div>
                        </CardHeader>
                        <CardContent>
                          <p className="font-medium mb-3">
                            {question.question_text}
                          </p>
                          {question.type === "mcq" && question.options && (
                            <div className="space-y-2">
                              {question.options.map((option, optionIndex) => (
                                <div
                                  key={optionIndex}
                                  className={`flex items-center gap-3 p-2 rounded border ${
                                    option.is_correct
                                      ? "border-green-300 bg-green-50"
                                      : "border-gray-200 bg-gray-50"
                                  }`}
                                >
                                  <div className="w-5 h-5 rounded-full border-2 border-gray-400 flex items-center justify-center text-xs">
                                    {String.fromCharCode(65 + optionIndex)}
                                  </div>
                                  <span className="flex-1">
                                    {option.option_text}
                                  </span>
                                  {option.is_correct && (
                                    <CheckCircle className="h-4 w-4 text-green-600" />
                                  )}
                                </div>
                              ))}
                            </div>
                          )}
                          {question.type === "essay" && (
                            <div className="p-3 bg-gray-100 rounded border-2 border-dashed border-gray-300">
                              <FileText className="h-4 w-4 text-gray-500 inline mr-2" />
                              <span className="text-sm text-gray-600">
                                Essay answer expected
                              </span>
                            </div>
                          )}
                        </CardContent>
                      </Card>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
}

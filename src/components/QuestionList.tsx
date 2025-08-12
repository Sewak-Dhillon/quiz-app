"use client";

import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabaseClient";

interface Props {
  quizId: string;
}

export default function QuestionList({ quizId }: Props) {
  const [questions, setQuestions] = useState<any[]>([]);

  const fetchQuestions = async () => {
    const { data } = await supabase
      .from("questions")
      .select("*, options(*)")
      .eq("quiz_id", quizId);
    setQuestions(data || []);
  };

  const deleteQuestion = async (id: string) => {
    if (!confirm("Delete this question?")) return;
    await supabase.from("questions").delete().eq("id", id);
    fetchQuestions();
  };

  useEffect(() => {
    fetchQuestions();
  }, []);

  return (
    <div className="space-y-4">
      {questions.map((q) => (
        <div key={q.id} className="border rounded p-3 space-y-2">
          <div className="flex justify-between">
            <p>
              <span className="font-semibold">{q.type.toUpperCase()}:</span>{" "}
              {q.question_text}
            </p>
            <button
              onClick={() => deleteQuestion(q.id)}
              className="text-sm text-red-500"
            >
              Delete
            </button>
          </div>
          {q.type === "mcq" && (
            <ul className="ml-4 list-disc text-sm">
              {q.options.map((opt: any) => (
                <li key={opt.id}>
                  {opt.option_text}{" "}
                  {opt.is_correct && (
                    <span className="text-green-600">(Correct)</span>
                  )}
                </li>
              ))}
            </ul>
          )}
        </div>
      ))}
    </div>
  );
}

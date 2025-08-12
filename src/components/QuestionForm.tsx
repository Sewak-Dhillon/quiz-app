"use client";

import { useState } from "react";
import { supabase } from "@/lib/supabaseClient";
import QuestionList from "./QuestionList";

interface Props {
  quizId: string;
}

export default function QuestionForm({ quizId }: Props) {
  const [question, setQuestion] = useState("");
  const [type, setType] = useState<"mcq" | "essay">("mcq");
  const [options, setOptions] = useState(["", "", "", ""]);
  const [correctIndex, setCorrectIndex] = useState(0);

  const handleOptionChange = (i: number, val: string) => {
    const newOptions = [...options];
    newOptions[i] = val;
    setOptions(newOptions);
  };

  const addQuestion = async () => {
    const { data: questionData, error: questionError } = await supabase
      .from("questions")
      .insert([{ quiz_id: quizId, question_text: question, type }])
      .select()
      .single();

    if (questionError) {
      alert(questionError.message);
      return;
    }

    if (type === "mcq") {
      const optionData = options.map((opt, i) => ({
        question_id: questionData.id,
        option_text: opt,
        is_correct: i === correctIndex,
      }));

      const { error: optionError } = await supabase
        .from("options")
        .insert(optionData);

      if (optionError) {
        alert(optionError.message);
        return;
      }
    }

    // Reset
    setQuestion("");
    setOptions(["", "", "", ""]);
    setCorrectIndex(0);
    alert("Question added!");
  };

  return (
    <div className="mt-6 space-y-4">
      <h3 className="text-lg font-medium">Add Question</h3>
      <input
        placeholder="Question text"
        className="w-full p-2 border rounded"
        value={question}
        onChange={(e) => setQuestion(e.target.value)}
      />

      <select
        className="w-full p-2 border rounded"
        value={type}
        onChange={(e) => setType(e.target.value as "mcq" | "essay")}
      >
        <option value="mcq">Multiple Choice</option>
        <option value="essay">Essay</option>
      </select>

      {type === "mcq" && (
        <div className="space-y-2">
          {options.map((opt, i) => (
            <div key={i} className="flex items-center gap-2">
              <input
                type="radio"
                name="correct"
                checked={correctIndex === i}
                onChange={() => setCorrectIndex(i)}
              />
              <input
                placeholder={`Option ${i + 1}`}
                className="flex-1 p-2 border rounded"
                value={opt}
                onChange={(e) => handleOptionChange(i, e.target.value)}
              />
            </div>
          ))}
        </div>
      )}

      <button
        onClick={addQuestion}
        className="bg-green-600 text-white px-4 py-2 rounded"
      >
        Add Question
      </button>

      <hr className="my-6" />
      <h4 className="text-md font-semibold">Existing Questions</h4>
      <QuestionList quizId={quizId} />
    </div>
  );
}

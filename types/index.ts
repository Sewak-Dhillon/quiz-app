export type QuestionType = "mcq" | "essay";

export interface Quiz {
  id: string;
  title: string;
  description: string;
  is_published: boolean;
  created_by: string;
  created_at: string;
}

export interface Question {
  id: string;
  quiz_id: string;
  question_text: string;
  type: QuestionType;
}

export interface Option {
  id: string;
  question_id: string;
  option_text: string;
  is_correct: boolean;
}

export interface Submission {
  id: string;
  quiz_id: string;
  user_id: string;
  submitted_at: string;
}

export interface Answer {
  id: string;
  submission_id: string;
  question_id: string;
  answer_text?: string;
  selected_option_id?: string;
}

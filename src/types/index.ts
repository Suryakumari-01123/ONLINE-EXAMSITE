export interface Profile {
  id: string;
  email: string;
  full_name: string;
  role: 'admin' | 'user';
  created_at: string;
}

export interface Test {
  id: string;
  title: string;
  description: string;
  duration_minutes: number;
  instructions: string;
  total_marks: number;
  passing_marks: number;
  is_active: boolean;
  created_by: string;
  created_at: string;
}

export interface Question {
  id: string;
  test_id: string;
  question_text: string;
  option_a: string;
  option_b: string;
  option_c: string;
  option_d: string;
  correct_answer: 'A' | 'B' | 'C' | 'D';
  marks: number;
  order_number: number;
  created_at: string;
}

export interface TestAttempt {
  id: string;
  test_id: string;
  user_id: string;
  started_at: string;
  submitted_at: string | null;
  duration_seconds: number | null;
  score: number;
  total_marks: number;
  percentage: number | null;
  status: 'in_progress' | 'completed' | 'abandoned';
}

export interface UserAnswer {
  id: string;
  attempt_id: string;
  question_id: string;
  selected_answer: 'A' | 'B' | 'C' | 'D' | null;
  is_marked_for_review: boolean;
  is_correct: boolean | null;
  answered_at: string | null;
}

export interface ProctoringLog {
  id: string;
  attempt_id: string;
  user_id: string;
  event_type: string;
  timestamp: string;
  metadata: Record<string, unknown>;
}

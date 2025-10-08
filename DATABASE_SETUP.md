# Database Setup Instructions

## Supabase Database Schema

This application requires a Supabase database with the following tables. Please run the SQL migration provided below in your Supabase SQL Editor.

### Migration SQL

Go to your Supabase project dashboard:
1. Click on "SQL Editor" in the left sidebar
2. Click "New Query"
3. Copy and paste the migration SQL from below
4. Click "Run" to execute the migration

### Database Migration

```sql
-- Create profiles table
CREATE TABLE IF NOT EXISTS profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email text UNIQUE NOT NULL,
  full_name text NOT NULL,
  role text NOT NULL CHECK (role IN ('admin', 'user')) DEFAULT 'user',
  created_at timestamptz DEFAULT now()
);

ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can read own profile"
  ON profiles FOR SELECT
  TO authenticated
  USING (auth.uid() = id);

CREATE POLICY "Users can update own profile name"
  ON profiles FOR UPDATE
  TO authenticated
  USING (auth.uid() = id)
  WITH CHECK (auth.uid() = id AND role = (SELECT role FROM profiles WHERE id = auth.uid()));

CREATE POLICY "Users can insert own profile"
  ON profiles FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = id);

-- Create tests table
CREATE TABLE IF NOT EXISTS tests (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  description text DEFAULT '',
  duration_minutes integer NOT NULL CHECK (duration_minutes > 0),
  instructions text DEFAULT '',
  total_marks integer NOT NULL DEFAULT 0,
  passing_marks integer NOT NULL DEFAULT 0,
  is_active boolean DEFAULT true,
  created_by uuid REFERENCES profiles(id),
  created_at timestamptz DEFAULT now()
);

ALTER TABLE tests ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Everyone can read active tests"
  ON tests FOR SELECT
  TO authenticated
  USING (is_active = true OR created_by = auth.uid() OR EXISTS (
    SELECT 1 FROM profiles WHERE profiles.id = auth.uid() AND profiles.role = 'admin'
  ));

CREATE POLICY "Only admins can insert tests"
  ON tests FOR INSERT
  TO authenticated
  WITH CHECK (EXISTS (
    SELECT 1 FROM profiles WHERE profiles.id = auth.uid() AND profiles.role = 'admin'
  ));

CREATE POLICY "Only admins can update tests"
  ON tests FOR UPDATE
  TO authenticated
  USING (EXISTS (
    SELECT 1 FROM profiles WHERE profiles.id = auth.uid() AND profiles.role = 'admin'
  ))
  WITH CHECK (EXISTS (
    SELECT 1 FROM profiles WHERE profiles.id = auth.uid() AND profiles.role = 'admin'
  ));

CREATE POLICY "Only admins can delete tests"
  ON tests FOR DELETE
  TO authenticated
  USING (EXISTS (
    SELECT 1 FROM profiles WHERE profiles.id = auth.uid() AND profiles.role = 'admin'
  ));

-- Create questions table
CREATE TABLE IF NOT EXISTS questions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  test_id uuid NOT NULL REFERENCES tests(id) ON DELETE CASCADE,
  question_text text NOT NULL,
  option_a text NOT NULL,
  option_b text NOT NULL,
  option_c text NOT NULL,
  option_d text NOT NULL,
  correct_answer text NOT NULL CHECK (correct_answer IN ('A', 'B', 'C', 'D')),
  marks integer DEFAULT 1,
  order_number integer DEFAULT 0,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE questions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can read questions for active tests"
  ON questions FOR SELECT
  TO authenticated
  USING (
    EXISTS (SELECT 1 FROM tests WHERE tests.id = questions.test_id AND tests.is_active = true)
    OR EXISTS (SELECT 1 FROM profiles WHERE profiles.id = auth.uid() AND profiles.role = 'admin')
  );

CREATE POLICY "Only admins can insert questions"
  ON questions FOR INSERT
  TO authenticated
  WITH CHECK (EXISTS (
    SELECT 1 FROM profiles WHERE profiles.id = auth.uid() AND profiles.role = 'admin'
  ));

CREATE POLICY "Only admins can update questions"
  ON questions FOR UPDATE
  TO authenticated
  USING (EXISTS (
    SELECT 1 FROM profiles WHERE profiles.id = auth.uid() AND profiles.role = 'admin'
  ))
  WITH CHECK (EXISTS (
    SELECT 1 FROM profiles WHERE profiles.id = auth.uid() AND profiles.role = 'admin'
  ));

CREATE POLICY "Only admins can delete questions"
  ON questions FOR DELETE
  TO authenticated
  USING (EXISTS (
    SELECT 1 FROM profiles WHERE profiles.id = auth.uid() AND profiles.role = 'admin'
  ));

-- Create test_attempts table
CREATE TABLE IF NOT EXISTS test_attempts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  test_id uuid NOT NULL REFERENCES tests(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  started_at timestamptz DEFAULT now(),
  submitted_at timestamptz,
  duration_seconds integer,
  score integer DEFAULT 0,
  total_marks integer DEFAULT 0,
  percentage numeric(5,2),
  status text DEFAULT 'in_progress' CHECK (status IN ('in_progress', 'completed', 'abandoned'))
);

ALTER TABLE test_attempts ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can read own test attempts"
  ON test_attempts FOR SELECT
  TO authenticated
  USING (
    user_id = auth.uid()
    OR EXISTS (SELECT 1 FROM profiles WHERE profiles.id = auth.uid() AND profiles.role = 'admin')
  );

CREATE POLICY "Users can insert own test attempts"
  ON test_attempts FOR INSERT
  TO authenticated
  WITH CHECK (user_id = auth.uid());

CREATE POLICY "Users can update own test attempts"
  ON test_attempts FOR UPDATE
  TO authenticated
  USING (user_id = auth.uid())
  WITH CHECK (user_id = auth.uid());

-- Create user_answers table
CREATE TABLE IF NOT EXISTS user_answers (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  attempt_id uuid NOT NULL REFERENCES test_attempts(id) ON DELETE CASCADE,
  question_id uuid NOT NULL REFERENCES questions(id) ON DELETE CASCADE,
  selected_answer text CHECK (selected_answer IN ('A', 'B', 'C', 'D') OR selected_answer IS NULL),
  is_marked_for_review boolean DEFAULT false,
  is_correct boolean,
  answered_at timestamptz,
  UNIQUE(attempt_id, question_id)
);

ALTER TABLE user_answers ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can read own answers"
  ON user_answers FOR SELECT
  TO authenticated
  USING (
    EXISTS (SELECT 1 FROM test_attempts WHERE test_attempts.id = user_answers.attempt_id AND test_attempts.user_id = auth.uid())
    OR EXISTS (SELECT 1 FROM profiles WHERE profiles.id = auth.uid() AND profiles.role = 'admin')
  );

CREATE POLICY "Users can insert own answers"
  ON user_answers FOR INSERT
  TO authenticated
  WITH CHECK (EXISTS (
    SELECT 1 FROM test_attempts WHERE test_attempts.id = user_answers.attempt_id AND test_attempts.user_id = auth.uid()
  ));

CREATE POLICY "Users can update own answers"
  ON user_answers FOR UPDATE
  TO authenticated
  USING (EXISTS (
    SELECT 1 FROM test_attempts WHERE test_attempts.id = user_answers.attempt_id AND test_attempts.user_id = auth.uid()
  ))
  WITH CHECK (EXISTS (
    SELECT 1 FROM test_attempts WHERE test_attempts.id = user_answers.attempt_id AND test_attempts.user_id = auth.uid()
  ));

-- Create proctoring_logs table
CREATE TABLE IF NOT EXISTS proctoring_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  attempt_id uuid NOT NULL REFERENCES test_attempts(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  event_type text NOT NULL,
  timestamp timestamptz DEFAULT now(),
  metadata jsonb DEFAULT '{}'::jsonb
);

ALTER TABLE proctoring_logs ENABLE ROW LEVEL SECURITY;

CREATE POLICY "System can insert proctoring logs"
  ON proctoring_logs FOR INSERT
  TO authenticated
  WITH CHECK (user_id = auth.uid());

CREATE POLICY "Admins can read all proctoring logs"
  ON proctoring_logs FOR SELECT
  TO authenticated
  USING (EXISTS (
    SELECT 1 FROM profiles WHERE profiles.id = auth.uid() AND profiles.role = 'admin'
  ));

-- Create indexes
CREATE INDEX IF NOT EXISTS idx_questions_test_id ON questions(test_id);
CREATE INDEX IF NOT EXISTS idx_test_attempts_user_id ON test_attempts(user_id);
CREATE INDEX IF NOT EXISTS idx_test_attempts_test_id ON test_attempts(test_id);
CREATE INDEX IF NOT EXISTS idx_user_answers_attempt_id ON user_answers(attempt_id);
CREATE INDEX IF NOT EXISTS idx_proctoring_logs_attempt_id ON proctoring_logs(attempt_id);

-- Function to calculate test results
CREATE OR REPLACE FUNCTION calculate_test_results()
RETURNS TRIGGER AS $$
BEGIN
  IF NEW.status = 'completed' AND NEW.submitted_at IS NOT NULL THEN
    SELECT
      COALESCE(SUM(CASE WHEN ua.is_correct THEN q.marks ELSE 0 END), 0),
      COALESCE(SUM(q.marks), 0)
    INTO NEW.score, NEW.total_marks
    FROM user_answers ua
    JOIN questions q ON q.id = ua.question_id
    WHERE ua.attempt_id = NEW.id;

    IF NEW.total_marks > 0 THEN
      NEW.percentage := (NEW.score::numeric / NEW.total_marks::numeric) * 100;
    ELSE
      NEW.percentage := 0;
    END IF;
  END IF;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trigger_calculate_test_results
  BEFORE UPDATE ON test_attempts
  FOR EACH ROW
  EXECUTE FUNCTION calculate_test_results();

-- Function to check answer correctness
CREATE OR REPLACE FUNCTION check_answer_correctness()
RETURNS TRIGGER AS $$
BEGIN
  SELECT correct_answer = NEW.selected_answer
  INTO NEW.is_correct
  FROM questions
  WHERE id = NEW.question_id;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trigger_check_answer_correctness
  BEFORE INSERT OR UPDATE ON user_answers
  FOR EACH ROW
  EXECUTE FUNCTION check_answer_correctness();
```

## Creating an Admin Account

After running the migration, you need to create an admin account:

1. Register a new account through the application
2. Go to Supabase Dashboard > Table Editor > profiles
3. Find your user record and change the `role` column from `user` to `admin`
4. Log out and log back in to see the admin dashboard

## Excel Template for Questions

When creating a test, you can download an Excel template with the following columns:
- `question`: The question text
- `option_a`: Option A text
- `option_b`: Option B text
- `option_c`: Option C text
- `option_d`: Option D text
- `correct_answer`: The correct answer (A, B, C, or D)
- `marks`: Number of marks for the question (default: 1)

The template will be automatically generated when you click "Download Template" in the Create Test page.

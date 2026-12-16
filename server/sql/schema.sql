CREATE EXTENSION IF NOT EXISTS pgcrypto;
CREATE TABLE IF NOT EXISTS users(id UUID PRIMARY KEY DEFAULT gen_random_uuid(),full_name VARCHAR(120) NOT NULL,email VARCHAR(255) NOT NULL UNIQUE,password_hash TEXT NOT NULL,university VARCHAR(180),department VARCHAR(120),academic_semester VARCHAR(80),created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW());
CREATE TABLE IF NOT EXISTS courses(id UUID PRIMARY KEY DEFAULT gen_random_uuid(),user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,course_code VARCHAR(30) NOT NULL,course_name VARCHAR(180) NOT NULL,description TEXT,created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),UNIQUE(user_id,course_code));
CREATE INDEX IF NOT EXISTS idx_courses_user_id ON courses(user_id);
CREATE TABLE IF NOT EXISTS assessments(id UUID PRIMARY KEY DEFAULT gen_random_uuid(),user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,course_id UUID REFERENCES courses(id) ON DELETE SET NULL,title VARCHAR(180) NOT NULL,assessment_type VARCHAR(30) NOT NULL CHECK(assessment_type IN('assignment','quiz','exam','other')),due_at TIMESTAMPTZ,priority VARCHAR(20) NOT NULL DEFAULT 'medium' CHECK(priority IN('low','medium','high')),status VARCHAR(20) NOT NULL DEFAULT 'pending' CHECK(status IN('pending','in_progress','completed')),created_at TIMESTAMPTZ NOT NULL DEFAULT NOW());
CREATE INDEX IF NOT EXISTS idx_assessments_user_due ON assessments(user_id,due_at);
CREATE TABLE IF NOT EXISTS study_tasks(id UUID PRIMARY KEY DEFAULT gen_random_uuid(),user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,course_id UUID REFERENCES courses(id) ON DELETE SET NULL,title VARCHAR(180) NOT NULL,subject VARCHAR(180),scheduled_for TIMESTAMPTZ,duration_minutes INTEGER NOT NULL DEFAULT 30 CHECK(duration_minutes>0),priority VARCHAR(20) NOT NULL DEFAULT 'medium' CHECK(priority IN('low','medium','high')),status VARCHAR(20) NOT NULL DEFAULT 'pending' CHECK(status IN('pending','completed','missed')),created_at TIMESTAMPTZ NOT NULL DEFAULT NOW());
CREATE INDEX IF NOT EXISTS idx_study_tasks_user_schedule ON study_tasks(user_id,scheduled_for);
ALTER TABLE study_tasks ADD COLUMN IF NOT EXISTS subject VARCHAR(180);

-- =========================================
-- UNIPILOT: ADDITIONAL FEATURE TABLES
-- =========================================

-- 1. Quizzes
CREATE TABLE IF NOT EXISTS quizzes (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    title VARCHAR(180) NOT NULL,
    subject VARCHAR(180) NOT NULL,
    topic VARCHAR(180),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_quizzes_user_id
ON quizzes(user_id);

-- 2. Quiz questions
CREATE TABLE IF NOT EXISTS quiz_questions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    quiz_id UUID NOT NULL REFERENCES quizzes(id) ON DELETE CASCADE,
    question_text TEXT NOT NULL,
    option_a TEXT NOT NULL,
    option_b TEXT NOT NULL,
    option_c TEXT NOT NULL,
    option_d TEXT NOT NULL,
    correct_answer CHAR(1) NOT NULL
        CHECK (correct_answer IN ('A', 'B', 'C', 'D')),
    explanation TEXT,
    topic VARCHAR(180),
    question_order INTEGER NOT NULL DEFAULT 1
);

CREATE INDEX IF NOT EXISTS idx_quiz_questions_quiz_id
ON quiz_questions(quiz_id);

-- 3. Quiz attempts
CREATE TABLE IF NOT EXISTS quiz_attempts (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    quiz_id UUID NOT NULL REFERENCES quizzes(id) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    score INTEGER NOT NULL DEFAULT 0,
    total_questions INTEGER NOT NULL,
    completed_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_quiz_attempts_user_id
ON quiz_attempts(user_id);

-- 4. Quiz answers
CREATE TABLE IF NOT EXISTS quiz_answers (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    attempt_id UUID NOT NULL REFERENCES quiz_attempts(id) ON DELETE CASCADE,
    question_id UUID NOT NULL REFERENCES quiz_questions(id) ON DELETE CASCADE,
    selected_answer CHAR(1) NOT NULL
        CHECK (selected_answer IN ('A', 'B', 'C', 'D')),
    is_correct BOOLEAN NOT NULL,
    UNIQUE(attempt_id, question_id)
);

-- 5. Uploaded study documents
CREATE TABLE IF NOT EXISTS study_documents (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    original_name VARCHAR(255) NOT NULL,
    stored_name VARCHAR(255) NOT NULL,
    file_size BIGINT NOT NULL,
    extracted_text TEXT NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_study_documents_user_id
ON study_documents(user_id);

-- 6. Study sessions
CREATE TABLE IF NOT EXISTS study_sessions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    title VARCHAR(180) NOT NULL DEFAULT 'Study Session',
    started_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    ended_at TIMESTAMPTZ,
    duration_seconds INTEGER NOT NULL DEFAULT 0
);

CREATE INDEX IF NOT EXISTS idx_study_sessions_user_started
ON study_sessions(user_id, started_at DESC);
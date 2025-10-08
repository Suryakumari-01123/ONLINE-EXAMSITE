import { useState, useEffect } from 'react';
import { Trophy, CheckCircle, XCircle, Clock, Award, Target } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { TestAttempt, Test, Question, UserAnswer } from '../types';

interface TestResultsProps {
  attemptId: string;
  onNavigate: (page: string) => void;
}

export function TestResults({ attemptId, onNavigate }: TestResultsProps) {
  const [attempt, setAttempt] = useState<TestAttempt | null>(null);
  const [test, setTest] = useState<Test | null>(null);
  const [questions, setQuestions] = useState<Question[]>([]);
  const [answers, setAnswers] = useState<UserAnswer[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadResults();
  }, [attemptId]);

  const loadResults = async () => {
    try {
      const { data: attemptData } = await supabase
        .from('test_attempts')
        .select('*')
        .eq('id', attemptId)
        .maybeSingle();

      if (!attemptData) throw new Error('Attempt not found');
      setAttempt(attemptData);

      const { data: testData } = await supabase
        .from('tests')
        .select('*')
        .eq('id', attemptData.test_id)
        .maybeSingle();

      if (testData) setTest(testData);

      const { data: answersData } = await supabase
        .from('user_answers')
        .select('*')
        .eq('attempt_id', attemptId);

      if (answersData) setAnswers(answersData);

      const questionIds = answersData?.map(a => a.question_id) || [];
      const { data: questionsData } = await supabase
        .from('questions')
        .select('*')
        .in('id', questionIds)
        .order('order_number');

      if (questionsData) setQuestions(questionsData);

      setLoading(false);
    } catch (error) {
      console.error('Error loading results:', error);
      alert('Failed to load results');
      onNavigate('user-dashboard');
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-xl text-gray-600">Loading results...</div>
      </div>
    );
  }

  if (!attempt || !test) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-xl text-gray-600">Results not found</div>
      </div>
    );
  }

  const passed = (attempt.score || 0) >= test.passing_marks;
  const correctAnswers = answers.filter(a => a.is_correct).length;
  const incorrectAnswers = answers.filter(a => a.selected_answer && !a.is_correct).length;
  const unanswered = answers.filter(a => !a.selected_answer).length;

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="bg-white rounded-2xl shadow-xl p-8 mb-8">
          <div className="text-center mb-8">
            <div className={`inline-flex items-center justify-center w-20 h-20 rounded-full mb-4 ${
              passed ? 'bg-green-100' : 'bg-red-100'
            }`}>
              <Trophy className={`w-10 h-10 ${passed ? 'text-green-600' : 'text-red-600'}`} />
            </div>
            <h1 className="text-3xl font-bold text-gray-900 mb-2">
              {passed ? 'Congratulations!' : 'Test Completed'}
            </h1>
            <p className="text-xl text-gray-600">
              {passed ? 'You have passed the test!' : 'Keep practicing to improve your score'}
            </p>
          </div>

          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
            <ResultCard
              icon={<Award className="w-8 h-8 text-blue-600" />}
              label="Your Score"
              value={`${attempt.score}/${attempt.total_marks}`}
              color="bg-blue-50"
            />
            <ResultCard
              icon={<Target className="w-8 h-8 text-purple-600" />}
              label="Percentage"
              value={`${attempt.percentage?.toFixed(1)}%`}
              color="bg-purple-50"
            />
            <ResultCard
              icon={<CheckCircle className="w-8 h-8 text-green-600" />}
              label="Status"
              value={passed ? 'Passed' : 'Failed'}
              color={passed ? 'bg-green-50' : 'bg-red-50'}
            />
            <ResultCard
              icon={<Clock className="w-8 h-8 text-orange-600" />}
              label="Time Taken"
              value={`${Math.floor((attempt.duration_seconds || 0) / 60)} min`}
              color="bg-orange-50"
            />
          </div>

          <div className="grid md:grid-cols-3 gap-6 mb-8">
            <div className="bg-green-50 rounded-lg p-6 text-center">
              <div className="text-3xl font-bold text-green-600 mb-2">{correctAnswers}</div>
              <div className="text-sm text-gray-600">Correct Answers</div>
            </div>
            <div className="bg-red-50 rounded-lg p-6 text-center">
              <div className="text-3xl font-bold text-red-600 mb-2">{incorrectAnswers}</div>
              <div className="text-sm text-gray-600">Incorrect Answers</div>
            </div>
            <div className="bg-gray-50 rounded-lg p-6 text-center">
              <div className="text-3xl font-bold text-gray-600 mb-2">{unanswered}</div>
              <div className="text-sm text-gray-600">Unanswered</div>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-2xl shadow-xl p-8 mb-8">
          <h2 className="text-2xl font-bold text-gray-900 mb-6">Detailed Analysis</h2>
          <div className="space-y-6">
            {questions.map((question, idx) => {
              const answer = answers.find(a => a.question_id === question.id);
              const isCorrect = answer?.is_correct;
              const userAnswer = answer?.selected_answer;

              return (
                <div key={question.id} className="border border-gray-200 rounded-lg p-6">
                  <div className="flex items-start gap-4">
                    <div className={`flex-shrink-0 w-10 h-10 rounded-full flex items-center justify-center ${
                      isCorrect ? 'bg-green-100' : userAnswer ? 'bg-red-100' : 'bg-gray-100'
                    }`}>
                      {isCorrect ? (
                        <CheckCircle className="w-6 h-6 text-green-600" />
                      ) : userAnswer ? (
                        <XCircle className="w-6 h-6 text-red-600" />
                      ) : (
                        <span className="text-gray-600 font-semibold">{idx + 1}</span>
                      )}
                    </div>
                    <div className="flex-1">
                      <div className="flex items-start justify-between mb-4">
                        <h3 className="text-lg font-semibold text-gray-900">
                          Q{idx + 1}. {question.question_text}
                        </h3>
                        <span className="text-sm font-semibold text-blue-600 bg-blue-50 px-3 py-1 rounded-full">
                          {question.marks} {question.marks === 1 ? 'mark' : 'marks'}
                        </span>
                      </div>

                      <div className="space-y-2 mb-4">
                        {(['A', 'B', 'C', 'D'] as const).map((option) => {
                          const isUserAnswer = userAnswer === option;
                          const isCorrectAnswer = question.correct_answer === option;

                          return (
                            <div
                              key={option}
                              className={`p-3 rounded-lg border-2 ${
                                isCorrectAnswer
                                  ? 'border-green-500 bg-green-50'
                                  : isUserAnswer && !isCorrect
                                  ? 'border-red-500 bg-red-50'
                                  : 'border-gray-200'
                              }`}
                            >
                              <span className="font-semibold">{option}.</span>{' '}
                              <span>{question[`option_${option.toLowerCase()}` as keyof Question] as string}</span>
                              {isCorrectAnswer && (
                                <span className="ml-2 text-green-600 font-semibold">(Correct Answer)</span>
                              )}
                              {isUserAnswer && !isCorrect && (
                                <span className="ml-2 text-red-600 font-semibold">(Your Answer)</span>
                              )}
                            </div>
                          );
                        })}
                      </div>

                      {!userAnswer && (
                        <div className="text-gray-600 italic">You did not answer this question</div>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="flex gap-4">
          <button
            onClick={() => onNavigate('user-dashboard')}
            className="flex-1 bg-blue-600 text-white py-3 rounded-lg hover:bg-blue-700 transition-colors font-semibold"
          >
            Back to Dashboard
          </button>
          <button
            onClick={() => onNavigate('test-instructions', test.id)}
            className="flex-1 bg-gray-200 text-gray-700 py-3 rounded-lg hover:bg-gray-300 transition-colors font-semibold"
          >
            Retake Test
          </button>
        </div>
      </div>
    </div>
  );
}

function ResultCard({ icon, label, value, color }: { icon: React.ReactNode; label: string; value: string; color: string }) {
  return (
    <div className={`${color} rounded-xl p-6`}>
      <div className="flex justify-center mb-3">{icon}</div>
      <div className="text-2xl font-bold text-gray-900 text-center mb-1">{value}</div>
      <div className="text-sm text-gray-600 text-center">{label}</div>
    </div>
  );
}

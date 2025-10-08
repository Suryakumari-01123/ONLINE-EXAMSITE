import { useState, useEffect, useRef } from 'react';
import { Clock, Camera, ChevronLeft, ChevronRight, Flag, CheckCircle } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { supabase } from '../lib/supabase';
import { Test, Question, TestAttempt, UserAnswer } from '../types';

interface TakeTestProps {
  testId: string;
  onNavigate: (page: string, attemptId?: string) => void;
}

export function TakeTest({ testId, onNavigate }: TakeTestProps) {
  const { profile } = useAuth();
  const [test, setTest] = useState<Test | null>(null);
  const [questions, setQuestions] = useState<Question[]>([]);
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [answers, setAnswers] = useState<Map<string, UserAnswer>>(new Map());
  const [attemptId, setAttemptId] = useState<string>('');
  const [timeRemaining, setTimeRemaining] = useState(0);
  const [loading, setLoading] = useState(true);
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);

  useEffect(() => {
    initializeTest();
    return () => {
      if (streamRef.current) {
        streamRef.current.getTracks().forEach(track => track.stop());
      }
    };
  }, [testId]);

  useEffect(() => {
    if (timeRemaining <= 0) return;

    const timer = setInterval(() => {
      setTimeRemaining(prev => {
        if (prev <= 1) {
          handleSubmitTest();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [timeRemaining]);

  const initializeTest = async () => {
    try {
      const { data: testData } = await supabase
        .from('tests')
        .select('*')
        .eq('id', testId)
        .maybeSingle();

      if (!testData) throw new Error('Test not found');
      setTest(testData);

      const { data: questionsData } = await supabase
        .from('questions')
        .select('*')
        .eq('test_id', testId)
        .order('order_number');

      if (!questionsData) throw new Error('No questions found');
      setQuestions(questionsData);

      const { data: attemptData, error: attemptError } = await supabase
        .from('test_attempts')
        .insert({
          test_id: testId,
          user_id: profile?.id,
          status: 'in_progress',
        })
        .select()
        .single();

      if (attemptError) throw attemptError;
      setAttemptId(attemptData.id);

      const initialAnswers = new Map<string, UserAnswer>();
      for (const question of questionsData) {
        const { data: answerData } = await supabase
          .from('user_answers')
          .insert({
            attempt_id: attemptData.id,
            question_id: question.id,
            selected_answer: null,
            is_marked_for_review: false,
          })
          .select()
          .single();

        if (answerData) {
          initialAnswers.set(question.id, answerData);
        }
      }
      setAnswers(initialAnswers);

      setTimeRemaining(testData.duration_minutes * 60);

      const stream = await navigator.mediaDevices.getUserMedia({ video: true });
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
      }
      streamRef.current = stream;

      await supabase.from('proctoring_logs').insert({
        attempt_id: attemptData.id,
        user_id: profile?.id,
        event_type: 'test_started',
        metadata: { test_id: testId },
      });

      setLoading(false);
    } catch (error) {
      console.error('Error initializing test:', error);
      alert('Failed to start test. Please try again.');
      onNavigate('user-dashboard');
    }
  };

  const handleAnswerChange = async (answer: 'A' | 'B' | 'C' | 'D') => {
    const currentQuestion = questions[currentQuestionIndex];
    const currentAnswer = answers.get(currentQuestion.id);

    if (!currentAnswer) return;

    try {
      const { data: updatedAnswer } = await supabase
        .from('user_answers')
        .update({
          selected_answer: answer,
          answered_at: new Date().toISOString(),
        })
        .eq('id', currentAnswer.id)
        .select()
        .single();

      if (updatedAnswer) {
        const newAnswers = new Map(answers);
        newAnswers.set(currentQuestion.id, updatedAnswer);
        setAnswers(newAnswers);
      }
    } catch (error) {
      console.error('Error saving answer:', error);
    }
  };

  const handleMarkForReview = async () => {
    const currentQuestion = questions[currentQuestionIndex];
    const currentAnswer = answers.get(currentQuestion.id);

    if (!currentAnswer) return;

    try {
      const { data: updatedAnswer } = await supabase
        .from('user_answers')
        .update({
          is_marked_for_review: !currentAnswer.is_marked_for_review,
        })
        .eq('id', currentAnswer.id)
        .select()
        .single();

      if (updatedAnswer) {
        const newAnswers = new Map(answers);
        newAnswers.set(currentQuestion.id, updatedAnswer);
        setAnswers(newAnswers);
      }
    } catch (error) {
      console.error('Error marking for review:', error);
    }
  };

  const handleSubmitTest = async () => {
    if (!confirm('Are you sure you want to submit the test? You cannot change your answers after submission.')) {
      return;
    }

    try {
      await supabase
        .from('test_attempts')
        .update({
          status: 'completed',
          submitted_at: new Date().toISOString(),
          duration_seconds: (test!.duration_minutes * 60) - timeRemaining,
        })
        .eq('id', attemptId);

      await supabase.from('proctoring_logs').insert({
        attempt_id: attemptId,
        user_id: profile?.id,
        event_type: 'test_submitted',
        metadata: { duration_seconds: (test!.duration_minutes * 60) - timeRemaining },
      });

      if (streamRef.current) {
        streamRef.current.getTracks().forEach(track => track.stop());
      }

      onNavigate('test-results', attemptId);
    } catch (error) {
      console.error('Error submitting test:', error);
      alert('Failed to submit test. Please try again.');
    }
  };

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-xl text-gray-600">Loading test...</div>
      </div>
    );
  }

  const currentQuestion = questions[currentQuestionIndex];
  const currentAnswer = answers.get(currentQuestion.id);
  const answeredCount = Array.from(answers.values()).filter(a => a.selected_answer !== null).length;
  const markedCount = Array.from(answers.values()).filter(a => a.is_marked_for_review).length;

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="bg-white shadow-md border-b border-gray-200 sticky top-0 z-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-xl font-bold text-gray-900">{test?.title}</h1>
              <p className="text-sm text-gray-600">
                Question {currentQuestionIndex + 1} of {questions.length}
              </p>
            </div>
            <div className="flex items-center gap-6">
              <div className="flex items-center gap-2 text-lg font-semibold">
                <Clock className={`w-6 h-6 ${timeRemaining < 300 ? 'text-red-600' : 'text-blue-600'}`} />
                <span className={timeRemaining < 300 ? 'text-red-600' : 'text-gray-900'}>
                  {formatTime(timeRemaining)}
                </span>
              </div>
              <div className="flex items-center gap-2">
                <Camera className="w-5 h-5 text-green-600" />
                <span className="text-sm text-gray-600">{profile?.full_name}</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="grid lg:grid-cols-4 gap-6">
          <div className="lg:col-span-3">
            <div className="bg-white rounded-xl shadow-md p-8 mb-6">
              <div className="mb-6">
                <div className="flex items-start justify-between mb-4">
                  <h2 className="text-xl font-semibold text-gray-900">
                    Q{currentQuestionIndex + 1}. {currentQuestion.question_text}
                  </h2>
                  <span className="text-sm font-semibold text-blue-600 bg-blue-50 px-3 py-1 rounded-full">
                    {currentQuestion.marks} {currentQuestion.marks === 1 ? 'mark' : 'marks'}
                  </span>
                </div>
              </div>

              <div className="space-y-3">
                {(['A', 'B', 'C', 'D'] as const).map((option) => (
                  <label
                    key={option}
                    className={`flex items-start gap-3 p-4 border-2 rounded-lg cursor-pointer transition-all ${
                      currentAnswer?.selected_answer === option
                        ? 'border-blue-600 bg-blue-50'
                        : 'border-gray-200 hover:border-blue-300'
                    }`}
                  >
                    <input
                      type="radio"
                      name="answer"
                      value={option}
                      checked={currentAnswer?.selected_answer === option}
                      onChange={() => handleAnswerChange(option)}
                      className="mt-1 w-4 h-4 text-blue-600"
                    />
                    <div className="flex-1">
                      <span className="font-semibold text-gray-900">{option}.</span>{' '}
                      <span className="text-gray-700">
                        {currentQuestion[`option_${option.toLowerCase()}` as keyof Question] as string}
                      </span>
                    </div>
                  </label>
                ))}
              </div>
            </div>

            <div className="flex items-center justify-between">
              <button
                onClick={() => setCurrentQuestionIndex(prev => Math.max(0, prev - 1))}
                disabled={currentQuestionIndex === 0}
                className="flex items-center gap-2 px-6 py-3 bg-gray-200 text-gray-700 rounded-lg hover:bg-gray-300 transition-colors disabled:opacity-50 disabled:cursor-not-allowed font-semibold"
              >
                <ChevronLeft size={20} />
                Previous
              </button>

              <button
                onClick={handleMarkForReview}
                className={`flex items-center gap-2 px-6 py-3 rounded-lg transition-colors font-semibold ${
                  currentAnswer?.is_marked_for_review
                    ? 'bg-yellow-600 text-white hover:bg-yellow-700'
                    : 'bg-yellow-100 text-yellow-700 hover:bg-yellow-200'
                }`}
              >
                <Flag size={20} />
                {currentAnswer?.is_marked_for_review ? 'Unmark' : 'Mark for Review'}
              </button>

              {currentQuestionIndex === questions.length - 1 ? (
                <button
                  onClick={handleSubmitTest}
                  className="flex items-center gap-2 px-6 py-3 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors font-semibold"
                >
                  <CheckCircle size={20} />
                  Submit Test
                </button>
              ) : (
                <button
                  onClick={() => setCurrentQuestionIndex(prev => Math.min(questions.length - 1, prev + 1))}
                  className="flex items-center gap-2 px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors font-semibold"
                >
                  Next
                  <ChevronRight size={20} />
                </button>
              )}
            </div>
          </div>

          <div className="lg:col-span-1">
            <div className="bg-white rounded-xl shadow-md p-6 sticky top-24">
              <div className="mb-6">
                <video
                  ref={videoRef}
                  autoPlay
                  muted
                  className="w-full rounded-lg border-2 border-gray-200"
                />
                <p className="text-xs text-gray-600 text-center mt-2">Camera Monitoring Active</p>
              </div>

              <div className="mb-4 pb-4 border-b border-gray-200">
                <h3 className="font-semibold text-gray-900 mb-2">Progress</h3>
                <div className="space-y-2 text-sm">
                  <div className="flex justify-between">
                    <span className="text-gray-600">Answered:</span>
                    <span className="font-semibold text-green-600">{answeredCount}/{questions.length}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-600">Not Answered:</span>
                    <span className="font-semibold text-red-600">{questions.length - answeredCount}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-600">Marked:</span>
                    <span className="font-semibold text-yellow-600">{markedCount}</span>
                  </div>
                </div>
              </div>

              <div>
                <h3 className="font-semibold text-gray-900 mb-3">Questions</h3>
                <div className="grid grid-cols-5 gap-2">
                  {questions.map((q, idx) => {
                    const ans = answers.get(q.id);
                    return (
                      <button
                        key={q.id}
                        onClick={() => setCurrentQuestionIndex(idx)}
                        className={`w-10 h-10 rounded-lg font-semibold text-sm transition-colors ${
                          idx === currentQuestionIndex
                            ? 'bg-blue-600 text-white'
                            : ans?.selected_answer
                            ? ans.is_marked_for_review
                              ? 'bg-yellow-500 text-white'
                              : 'bg-green-500 text-white'
                            : ans?.is_marked_for_review
                            ? 'bg-yellow-200 text-yellow-800'
                            : 'bg-gray-200 text-gray-700'
                        }`}
                      >
                        {idx + 1}
                      </button>
                    );
                  })}
                </div>
              </div>

              <button
                onClick={handleSubmitTest}
                className="w-full mt-6 bg-green-600 text-white py-3 rounded-lg hover:bg-green-700 transition-colors font-semibold"
              >
                Submit Test
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

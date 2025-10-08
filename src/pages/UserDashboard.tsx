import { useState, useEffect } from 'react';
import { Clock, BookOpen, Award, TrendingUp } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { supabase } from '../lib/supabase';
import { Test, TestAttempt } from '../types';

interface UserDashboardProps {
  onNavigate: (page: string, testId?: string) => void;
}

export function UserDashboard({ onNavigate }: UserDashboardProps) {
  const { profile } = useAuth();
  const [tests, setTests] = useState<Test[]>([]);
  const [attempts, setAttempts] = useState<TestAttempt[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      const [testsResult, attemptsResult] = await Promise.all([
        supabase.from('tests').select('*').eq('is_active', true).order('created_at', { ascending: false }),
        supabase.from('test_attempts').select('*').eq('user_id', profile?.id).order('started_at', { ascending: false }),
      ]);

      if (testsResult.data) setTests(testsResult.data);
      if (attemptsResult.data) setAttempts(attemptsResult.data);
    } catch (error) {
      console.error('Error loading data:', error);
    } finally {
      setLoading(false);
    }
  };

  const getTestAttempts = (testId: string) => {
    return attempts.filter((a) => a.test_id === testId);
  };

  const completedAttempts = attempts.filter((a) => a.status === 'completed');
  const averageScore = completedAttempts.length > 0
    ? completedAttempts.reduce((sum, a) => sum + (a.percentage || 0), 0) / completedAttempts.length
    : 0;

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-xl text-gray-600">Loading...</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900">Welcome to Rompit Technologies, {profile?.full_name}!</h1>
          <p className="text-gray-600 mt-2">Your personalized testing dashboard</p>
        </div>

        <div className="grid md:grid-cols-4 gap-6 mb-8">
          <StatCard
            icon={<BookOpen className="w-8 h-8 text-blue-600" />}
            title="Available Tests"
            value={tests.length.toString()}
            color="bg-blue-50"
          />
          <StatCard
            icon={<Clock className="w-8 h-8 text-green-600" />}
            title="Tests Taken"
            value={completedAttempts.length.toString()}
            color="bg-green-50"
          />
          <StatCard
            icon={<Award className="w-8 h-8 text-yellow-600" />}
            title="Average Score"
            value={`${averageScore.toFixed(1)}%`}
            color="bg-yellow-50"
          />
          <StatCard
            icon={<TrendingUp className="w-8 h-8 text-purple-600" />}
            title="In Progress"
            value={attempts.filter((a) => a.status === 'in_progress').length.toString()}
            color="bg-purple-50"
          />
        </div>

        <div className="bg-white rounded-xl shadow-md p-6 mb-8">
          <h2 className="text-2xl font-bold text-gray-900 mb-6">Available Tests</h2>
          {tests.length === 0 ? (
            <p className="text-gray-600 text-center py-8">No tests available at the moment.</p>
          ) : (
            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
              {tests.map((test) => {
                const testAttempts = getTestAttempts(test.id);
                const bestAttempt = testAttempts
                  .filter((a) => a.status === 'completed')
                  .sort((a, b) => (b.percentage || 0) - (a.percentage || 0))[0];

                return (
                  <div key={test.id} className="border border-gray-200 rounded-lg p-6 hover:shadow-lg transition-shadow">
                    <h3 className="text-xl font-semibold text-gray-900 mb-2">{test.title}</h3>
                    <p className="text-gray-600 mb-4 line-clamp-2">{test.description}</p>
                    <div className="space-y-2 mb-4 text-sm text-gray-600">
                      <div className="flex items-center gap-2">
                        <Clock size={16} />
                        <span>{test.duration_minutes} minutes</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <Award size={16} />
                        <span>{test.total_marks} marks</span>
                      </div>
                      {bestAttempt && (
                        <div className="text-green-600 font-semibold">
                          Best Score: {bestAttempt.percentage?.toFixed(1)}%
                        </div>
                      )}
                    </div>
                    <button
                      onClick={() => onNavigate('test-instructions', test.id)}
                      className="w-full bg-blue-600 text-white py-2 rounded-lg hover:bg-blue-700 transition-colors font-semibold"
                    >
                      {testAttempts.length > 0 ? 'Retake Test' : 'Start Test'}
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {completedAttempts.length > 0 && (
          <div className="bg-white rounded-xl shadow-md p-6">
            <h2 className="text-2xl font-bold text-gray-900 mb-6">Recent Results</h2>
            <div className="space-y-4">
              {completedAttempts.slice(0, 5).map((attempt) => {
                const test = tests.find((t) => t.id === attempt.test_id);
                return (
                  <div key={attempt.id} className="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
                    <div>
                      <h4 className="font-semibold text-gray-900">{test?.title || 'Test'}</h4>
                      <p className="text-sm text-gray-600">
                        {new Date(attempt.submitted_at!).toLocaleDateString()}
                      </p>
                    </div>
                    <div className="text-right">
                      <div className="text-2xl font-bold text-blue-600">
                        {attempt.percentage?.toFixed(1)}%
                      </div>
                      <div className="text-sm text-gray-600">
                        {attempt.score}/{attempt.total_marks} marks
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

function StatCard({ icon, title, value, color }: { icon: React.ReactNode; title: string; value: string; color: string }) {
  return (
    <div className={`${color} rounded-xl p-6`}>
      <div className="flex items-center justify-between mb-2">
        {icon}
      </div>
      <div className="text-3xl font-bold text-gray-900 mb-1">{value}</div>
      <div className="text-sm text-gray-600">{title}</div>
    </div>
  );
}

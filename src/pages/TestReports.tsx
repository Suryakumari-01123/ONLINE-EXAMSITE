import { useState, useEffect } from 'react';
import { ArrowLeft, User, Clock, Award, TrendingUp, AlertCircle } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { TestAttempt, Profile, Test } from '../types';

interface TestReportsProps {
  testId: string;
  onNavigate: (page: string) => void;
}

interface AttemptWithUser extends TestAttempt {
  user_name?: string;
}

export function TestReports({ testId, onNavigate }: TestReportsProps) {
  const [test, setTest] = useState<Test | null>(null);
  const [attempts, setAttempts] = useState<AttemptWithUser[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadData();
  }, [testId]);

  const loadData = async () => {
    try {
      const [testResult, attemptsResult, usersResult] = await Promise.all([
        supabase.from('tests').select('*').eq('id', testId).maybeSingle(),
        supabase.from('test_attempts').select('*').eq('test_id', testId).eq('status', 'completed').order('submitted_at', { ascending: false }),
        supabase.from('profiles').select('*'),
      ]);

      if (testResult.data) setTest(testResult.data);

      if (attemptsResult.data && usersResult.data) {
        const enrichedAttempts = attemptsResult.data.map(attempt => {
          const user = usersResult.data.find(u => u.id === attempt.user_id);
          return {
            ...attempt,
            user_name: user?.full_name,
          };
        });
        setAttempts(enrichedAttempts);
      }
    } catch (error) {
      console.error('Error loading data:', error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-xl text-gray-600">Loading reports...</div>
      </div>
    );
  }

  if (!test) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-xl text-gray-600">Test not found</div>
      </div>
    );
  }

  const totalAttempts = attempts.length;
  const passedAttempts = attempts.filter(a => (a.score || 0) >= test.passing_marks).length;
  const averageScore = totalAttempts > 0
    ? attempts.reduce((sum, a) => sum + (a.percentage || 0), 0) / totalAttempts
    : 0;
  const passRate = totalAttempts > 0 ? (passedAttempts / totalAttempts) * 100 : 0;
  const averageDuration = totalAttempts > 0
    ? attempts.reduce((sum, a) => sum + (a.duration_seconds || 0), 0) / totalAttempts / 60
    : 0;

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <button
          onClick={() => onNavigate('admin-dashboard')}
          className="flex items-center gap-2 text-blue-600 hover:text-blue-700 mb-6 font-semibold"
        >
          <ArrowLeft size={20} />
          Back to Dashboard
        </button>

        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900">{test.title}</h1>
          <p className="text-gray-600 mt-2">{test.description}</p>
        </div>

        <div className="grid md:grid-cols-2 lg:grid-cols-5 gap-6 mb-8">
          <StatCard
            icon={<User className="w-8 h-8 text-blue-600" />}
            title="Total Attempts"
            value={totalAttempts.toString()}
            color="bg-blue-50"
          />
          <StatCard
            icon={<Award className="w-8 h-8 text-green-600" />}
            title="Passed"
            value={passedAttempts.toString()}
            color="bg-green-50"
          />
          <StatCard
            icon={<TrendingUp className="w-8 h-8 text-purple-600" />}
            title="Pass Rate"
            value={`${passRate.toFixed(1)}%`}
            color="bg-purple-50"
          />
          <StatCard
            icon={<Clock className="w-8 h-8 text-orange-600" />}
            title="Avg Duration"
            value={`${averageDuration.toFixed(1)}m`}
            color="bg-orange-50"
          />
          <StatCard
            icon={<TrendingUp className="w-8 h-8 text-pink-600" />}
            title="Avg Score"
            value={`${averageScore.toFixed(1)}%`}
            color="bg-pink-50"
          />
        </div>

        <div className="bg-white rounded-xl shadow-md p-6">
          <h2 className="text-2xl font-bold text-gray-900 mb-6">Student Attempts</h2>

          {attempts.length === 0 ? (
            <div className="text-center py-8">
              <AlertCircle className="w-12 h-12 text-gray-400 mx-auto mb-3" />
              <p className="text-gray-600">No attempts yet</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-gray-50 border-b border-gray-200">
                  <tr>
                    <th className="px-4 py-3 text-left text-sm font-semibold text-gray-700">Student Name</th>
                    <th className="px-4 py-3 text-left text-sm font-semibold text-gray-700">Submitted At</th>
                    <th className="px-4 py-3 text-left text-sm font-semibold text-gray-700">Duration</th>
                    <th className="px-4 py-3 text-left text-sm font-semibold text-gray-700">Score</th>
                    <th className="px-4 py-3 text-left text-sm font-semibold text-gray-700">Percentage</th>
                    <th className="px-4 py-3 text-left text-sm font-semibold text-gray-700">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-200">
                  {attempts.map((attempt) => {
                    const passed = (attempt.score || 0) >= test.passing_marks;

                    return (
                      <tr key={attempt.id} className="hover:bg-gray-50">
                        <td className="px-4 py-3 text-sm text-gray-900">{attempt.user_name || 'Unknown'}</td>
                        <td className="px-4 py-3 text-sm text-gray-600">
                          {new Date(attempt.submitted_at!).toLocaleString()}
                        </td>
                        <td className="px-4 py-3 text-sm text-gray-600">
                          {Math.floor((attempt.duration_seconds || 0) / 60)} min {(attempt.duration_seconds || 0) % 60} sec
                        </td>
                        <td className="px-4 py-3 text-sm text-gray-900">
                          {attempt.score}/{attempt.total_marks}
                        </td>
                        <td className="px-4 py-3 text-sm">
                          <span className={`font-semibold ${
                            (attempt.percentage || 0) >= 75 ? 'text-green-600' :
                            (attempt.percentage || 0) >= 50 ? 'text-yellow-600' :
                            'text-red-600'
                          }`}>
                            {attempt.percentage?.toFixed(1)}%
                          </span>
                        </td>
                        <td className="px-4 py-3 text-sm">
                          <span className={`px-3 py-1 rounded-full text-xs font-semibold ${
                            passed
                              ? 'bg-green-100 text-green-700'
                              : 'bg-red-100 text-red-700'
                          }`}>
                            {passed ? 'Passed' : 'Failed'}
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function StatCard({ icon, title, value, color }: { icon: React.ReactNode; title: string; value: string; color: string }) {
  return (
    <div className={`${color} rounded-xl p-6`}>
      <div className="flex justify-center mb-2">{icon}</div>
      <div className="text-2xl font-bold text-gray-900 text-center mb-1">{value}</div>
      <div className="text-sm text-gray-600 text-center">{title}</div>
    </div>
  );
}

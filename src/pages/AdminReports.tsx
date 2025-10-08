import { useState, useEffect } from 'react';
import { User, Clock, Award, TrendingUp, AlertCircle } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { TestAttempt, Profile, Test } from '../types';

interface AdminReportsProps {
  onNavigate: (page: string) => void;
}

interface AttemptWithDetails extends TestAttempt {
  user_name?: string;
  test_title?: string;
}

export function AdminReports({ onNavigate }: AdminReportsProps) {
  const [attempts, setAttempts] = useState<AttemptWithDetails[]>([]);
  const [users, setUsers] = useState<Profile[]>([]);
  const [tests, setTests] = useState<Test[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<'all' | 'passed' | 'failed'>('all');

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      const [attemptsResult, usersResult, testsResult] = await Promise.all([
        supabase
          .from('test_attempts')
          .select('*')
          .eq('status', 'completed')
          .order('submitted_at', { ascending: false }),
        supabase.from('profiles').select('*'),
        supabase.from('tests').select('*'),
      ]);

      if (attemptsResult.data && usersResult.data && testsResult.data) {
        const enrichedAttempts = attemptsResult.data.map(attempt => {
          const user = usersResult.data.find(u => u.id === attempt.user_id);
          const test = testsResult.data.find(t => t.id === attempt.test_id);
          return {
            ...attempt,
            user_name: user?.full_name,
            test_title: test?.title,
          };
        });
        setAttempts(enrichedAttempts);
      }

      if (usersResult.data) setUsers(usersResult.data);
      if (testsResult.data) setTests(testsResult.data);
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

  const filteredAttempts = attempts.filter(attempt => {
    const test = tests.find(t => t.id === attempt.test_id);
    if (!test) return false;

    const passed = (attempt.score || 0) >= test.passing_marks;

    if (filter === 'passed') return passed;
    if (filter === 'failed') return !passed;
    return true;
  });

  const totalAttempts = attempts.length;
  const passedAttempts = attempts.filter(attempt => {
    const test = tests.find(t => t.id === attempt.test_id);
    return test && (attempt.score || 0) >= test.passing_marks;
  }).length;
  const averageScore = totalAttempts > 0
    ? attempts.reduce((sum, a) => sum + (a.percentage || 0), 0) / totalAttempts
    : 0;
  const passRate = totalAttempts > 0 ? (passedAttempts / totalAttempts) * 100 : 0;

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900">All Reports</h1>
          <p className="text-gray-600 mt-2">Comprehensive overview of all test attempts</p>
        </div>

        <div className="grid md:grid-cols-4 gap-6 mb-8">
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
            title="Average Score"
            value={`${averageScore.toFixed(1)}%`}
            color="bg-purple-50"
          />
          <StatCard
            icon={<Clock className="w-8 h-8 text-orange-600" />}
            title="Pass Rate"
            value={`${passRate.toFixed(1)}%`}
            color="bg-orange-50"
          />
        </div>

        <div className="bg-white rounded-xl shadow-md p-6 mb-8">
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-2xl font-bold text-gray-900">Test Attempts</h2>
            <div className="flex gap-2">
              <button
                onClick={() => setFilter('all')}
                className={`px-4 py-2 rounded-lg font-semibold transition-colors ${
                  filter === 'all'
                    ? 'bg-blue-600 text-white'
                    : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
                }`}
              >
                All
              </button>
              <button
                onClick={() => setFilter('passed')}
                className={`px-4 py-2 rounded-lg font-semibold transition-colors ${
                  filter === 'passed'
                    ? 'bg-green-600 text-white'
                    : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
                }`}
              >
                Passed
              </button>
              <button
                onClick={() => setFilter('failed')}
                className={`px-4 py-2 rounded-lg font-semibold transition-colors ${
                  filter === 'failed'
                    ? 'bg-red-600 text-white'
                    : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
                }`}
              >
                Failed
              </button>
            </div>
          </div>

          {filteredAttempts.length === 0 ? (
            <div className="text-center py-8">
              <AlertCircle className="w-12 h-12 text-gray-400 mx-auto mb-3" />
              <p className="text-gray-600">No attempts found</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-gray-50 border-b border-gray-200">
                  <tr>
                    <th className="px-4 py-3 text-left text-sm font-semibold text-gray-700">Student</th>
                    <th className="px-4 py-3 text-left text-sm font-semibold text-gray-700">Test</th>
                    <th className="px-4 py-3 text-left text-sm font-semibold text-gray-700">Date</th>
                    <th className="px-4 py-3 text-left text-sm font-semibold text-gray-700">Duration</th>
                    <th className="px-4 py-3 text-left text-sm font-semibold text-gray-700">Score</th>
                    <th className="px-4 py-3 text-left text-sm font-semibold text-gray-700">Percentage</th>
                    <th className="px-4 py-3 text-left text-sm font-semibold text-gray-700">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-200">
                  {filteredAttempts.map((attempt) => {
                    const test = tests.find(t => t.id === attempt.test_id);
                    const passed = test && (attempt.score || 0) >= test.passing_marks;

                    return (
                      <tr key={attempt.id} className="hover:bg-gray-50">
                        <td className="px-4 py-3 text-sm text-gray-900">{attempt.user_name || 'Unknown'}</td>
                        <td className="px-4 py-3 text-sm text-gray-900">{attempt.test_title || 'Unknown'}</td>
                        <td className="px-4 py-3 text-sm text-gray-600">
                          {new Date(attempt.submitted_at!).toLocaleDateString()}
                        </td>
                        <td className="px-4 py-3 text-sm text-gray-600">
                          {Math.floor((attempt.duration_seconds || 0) / 60)} min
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

        <button
          onClick={() => onNavigate('admin-dashboard')}
          className="w-full md:w-auto px-6 py-3 bg-gray-200 text-gray-700 rounded-lg hover:bg-gray-300 transition-colors font-semibold"
        >
          Back to Dashboard
        </button>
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

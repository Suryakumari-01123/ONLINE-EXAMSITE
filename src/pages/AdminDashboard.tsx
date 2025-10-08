import { useState, useEffect } from 'react';
import { Plus, BarChart3, Users, FileText, Eye } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { supabase } from '../lib/supabase';
import { Test, TestAttempt } from '../types';

interface AdminDashboardProps {
  onNavigate: (page: string, testId?: string) => void;
}

export function AdminDashboard({ onNavigate }: AdminDashboardProps) {
  const { profile } = useAuth();
  const [tests, setTests] = useState<Test[]>([]);
  const [attempts, setAttempts] = useState<TestAttempt[]>([]);
  const [userCount, setUserCount] = useState(0);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      const [testsResult, attemptsResult, profilesResult] = await Promise.all([
        supabase.from('tests').select('*').order('created_at', { ascending: false }),
        supabase.from('test_attempts').select('*').eq('status', 'completed'),
        supabase.from('profiles').select('id').eq('role', 'user'),
      ]);

      if (testsResult.data) setTests(testsResult.data);
      if (attemptsResult.data) setAttempts(attemptsResult.data);
      if (profilesResult.data) setUserCount(profilesResult.data.length);
    } catch (error) {
      console.error('Error loading data:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleToggleTest = async (testId: string, currentStatus: boolean) => {
    try {
      await supabase
        .from('tests')
        .update({ is_active: !currentStatus })
        .eq('id', testId);

      setTests(tests.map(t => t.id === testId ? { ...t, is_active: !currentStatus } : t));
    } catch (error) {
      console.error('Error toggling test:', error);
      alert('Failed to update test status');
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-xl text-gray-600">Loading...</div>
      </div>
    );
  }

  const totalAttempts = attempts.length;
  const averageScore = totalAttempts > 0
    ? attempts.reduce((sum, a) => sum + (a.percentage || 0), 0) / totalAttempts
    : 0;

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900">Admin Dashboard</h1>
          <p className="text-gray-600 mt-2">Welcome back, {profile?.full_name}</p>
        </div>

        <div className="grid md:grid-cols-4 gap-6 mb-8">
          <StatCard
            icon={<FileText className="w-8 h-8 text-blue-600" />}
            title="Total Tests"
            value={tests.length.toString()}
            color="bg-blue-50"
          />
          <StatCard
            icon={<Users className="w-8 h-8 text-green-600" />}
            title="Total Users"
            value={userCount.toString()}
            color="bg-green-50"
          />
          <StatCard
            icon={<BarChart3 className="w-8 h-8 text-purple-600" />}
            title="Total Attempts"
            value={totalAttempts.toString()}
            color="bg-purple-50"
          />
          <StatCard
            icon={<BarChart3 className="w-8 h-8 text-orange-600" />}
            title="Average Score"
            value={`${averageScore.toFixed(1)}%`}
            color="bg-orange-50"
          />
        </div>

        <div className="grid md:grid-cols-2 gap-6 mb-8">
          <button
            onClick={() => onNavigate('create-test')}
            className="bg-blue-600 text-white p-8 rounded-xl shadow-md hover:bg-blue-700 transition-colors flex items-center justify-center gap-3 text-xl font-semibold"
          >
            <Plus size={32} />
            Create New Test
          </button>
          <button
            onClick={() => onNavigate('admin-reports')}
            className="bg-green-600 text-white p-8 rounded-xl shadow-md hover:bg-green-700 transition-colors flex items-center justify-center gap-3 text-xl font-semibold"
          >
            <Eye size={32} />
            View All Reports
          </button>
        </div>

        <div className="bg-white rounded-xl shadow-md p-6">
          <h2 className="text-2xl font-bold text-gray-900 mb-6">Manage Tests</h2>
          {tests.length === 0 ? (
            <p className="text-gray-600 text-center py-8">No tests created yet. Click "Create New Test" to get started.</p>
          ) : (
            <div className="space-y-4">
              {tests.map((test) => {
                const testAttempts = attempts.filter(a => a.test_id === test.id);
                const testAverage = testAttempts.length > 0
                  ? testAttempts.reduce((sum, a) => sum + (a.percentage || 0), 0) / testAttempts.length
                  : 0;

                return (
                  <div key={test.id} className="border border-gray-200 rounded-lg p-6 hover:shadow-lg transition-shadow">
                    <div className="flex items-start justify-between">
                      <div className="flex-1">
                        <div className="flex items-center gap-3 mb-2">
                          <h3 className="text-xl font-semibold text-gray-900">{test.title}</h3>
                          <span className={`px-3 py-1 rounded-full text-sm font-semibold ${
                            test.is_active
                              ? 'bg-green-100 text-green-700'
                              : 'bg-gray-100 text-gray-700'
                          }`}>
                            {test.is_active ? 'Active' : 'Inactive'}
                          </span>
                        </div>
                        <p className="text-gray-600 mb-4">{test.description}</p>
                        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                          <div>
                            <span className="text-gray-600">Duration:</span>
                            <span className="ml-2 font-semibold">{test.duration_minutes} min</span>
                          </div>
                          <div>
                            <span className="text-gray-600">Total Marks:</span>
                            <span className="ml-2 font-semibold">{test.total_marks}</span>
                          </div>
                          <div>
                            <span className="text-gray-600">Attempts:</span>
                            <span className="ml-2 font-semibold">{testAttempts.length}</span>
                          </div>
                          <div>
                            <span className="text-gray-600">Avg Score:</span>
                            <span className="ml-2 font-semibold">{testAverage.toFixed(1)}%</span>
                          </div>
                        </div>
                      </div>
                      <div className="flex flex-col gap-2 ml-4">
                        <button
                          onClick={() => onNavigate('test-reports', test.id)}
                          className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors text-sm font-semibold whitespace-nowrap"
                        >
                          View Reports
                        </button>
                        <button
                          onClick={() => handleToggleTest(test.id, test.is_active)}
                          className={`px-4 py-2 rounded-lg transition-colors text-sm font-semibold whitespace-nowrap ${
                            test.is_active
                              ? 'bg-gray-200 text-gray-700 hover:bg-gray-300'
                              : 'bg-green-600 text-white hover:bg-green-700'
                          }`}
                        >
                          {test.is_active ? 'Deactivate' : 'Activate'}
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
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
      <div className="flex items-center justify-between mb-2">
        {icon}
      </div>
      <div className="text-3xl font-bold text-gray-900 mb-1">{value}</div>
      <div className="text-sm text-gray-600">{title}</div>
    </div>
  );
}

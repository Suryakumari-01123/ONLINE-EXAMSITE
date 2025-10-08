import { useState, useEffect } from 'react';
import { AlertCircle, Clock, Award, CheckCircle } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { Test } from '../types';

interface TestInstructionsProps {
  testId: string;
  onNavigate: (page: string, testId?: string) => void;
}

export function TestInstructions({ testId, onNavigate }: TestInstructionsProps) {
  const [test, setTest] = useState<Test | null>(null);
  const [loading, setLoading] = useState(true);
  const [cameraPermission, setCameraPermission] = useState(false);

  useEffect(() => {
    loadTest();
    requestCameraPermission();
  }, [testId]);

  const loadTest = async () => {
    try {
      const { data, error } = await supabase
        .from('tests')
        .select('*')
        .eq('id', testId)
        .maybeSingle();

      if (error) throw error;
      setTest(data);
    } catch (error) {
      console.error('Error loading test:', error);
    } finally {
      setLoading(false);
    }
  };

  const requestCameraPermission = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: true });
      stream.getTracks().forEach(track => track.stop());
      setCameraPermission(true);
    } catch (error) {
      console.error('Camera permission denied:', error);
      setCameraPermission(false);
    }
  };

  const handleStartTest = () => {
    if (!cameraPermission) {
      alert('Camera permission is required to take the test. Please allow camera access and try again.');
      return;
    }
    onNavigate('take-test', testId);
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-xl text-gray-600">Loading...</div>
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

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="bg-white rounded-2xl shadow-xl p-8">
          <h1 className="text-3xl font-bold text-gray-900 mb-4">{test.title}</h1>
          <p className="text-gray-600 mb-8">{test.description}</p>

          <div className="grid md:grid-cols-3 gap-4 mb-8">
            <InfoCard
              icon={<Clock className="w-6 h-6 text-blue-600" />}
              label="Duration"
              value={`${test.duration_minutes} minutes`}
            />
            <InfoCard
              icon={<Award className="w-6 h-6 text-blue-600" />}
              label="Total Marks"
              value={test.total_marks.toString()}
            />
            <InfoCard
              icon={<CheckCircle className="w-6 h-6 text-blue-600" />}
              label="Passing Marks"
              value={test.passing_marks.toString()}
            />
          </div>

          <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-6 mb-8">
            <div className="flex items-start gap-3">
              <AlertCircle className="w-6 h-6 text-yellow-600 flex-shrink-0 mt-0.5" />
              <div>
                <h3 className="font-semibold text-yellow-900 mb-2">Important Instructions</h3>
                <div className="text-yellow-800 space-y-2 whitespace-pre-wrap">
                  {test.instructions || 'Please read all questions carefully before answering.'}
                </div>
              </div>
            </div>
          </div>

          <div className="bg-blue-50 border border-blue-200 rounded-lg p-6 mb-8">
            <h3 className="font-semibold text-blue-900 mb-3">General Guidelines</h3>
            <ul className="space-y-2 text-blue-800">
              <li>• Your camera will be monitored throughout the test</li>
              <li>• Do not switch tabs or windows during the test</li>
              <li>• You can mark questions for review and come back to them later</li>
              <li>• Click "Next" to move to the next question</li>
              <li>• Click "Previous" to go back to previous questions</li>
              <li>• Make sure to submit your test before time runs out</li>
              <li>• Once submitted, you cannot change your answers</li>
            </ul>
          </div>

          <div className="bg-gray-50 border border-gray-200 rounded-lg p-6 mb-8">
            <h3 className="font-semibold text-gray-900 mb-3">Camera Permission</h3>
            <div className="flex items-center gap-3">
              {cameraPermission ? (
                <>
                  <CheckCircle className="w-6 h-6 text-green-600" />
                  <span className="text-green-600 font-semibold">Camera access granted</span>
                </>
              ) : (
                <>
                  <AlertCircle className="w-6 h-6 text-red-600" />
                  <span className="text-red-600 font-semibold">
                    Camera access required - Please allow camera permission to proceed
                  </span>
                </>
              )}
            </div>
          </div>

          <div className="flex gap-4">
            <button
              onClick={() => onNavigate('user-dashboard')}
              className="flex-1 bg-gray-200 text-gray-700 py-3 rounded-lg hover:bg-gray-300 transition-colors font-semibold"
            >
              Back to Dashboard
            </button>
            <button
              onClick={handleStartTest}
              disabled={!cameraPermission}
              className="flex-1 bg-blue-600 text-white py-3 rounded-lg hover:bg-blue-700 transition-colors font-semibold disabled:opacity-50 disabled:cursor-not-allowed"
            >
              Start Test
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

function InfoCard({ icon, label, value }: { icon: React.ReactNode; label: string; value: string }) {
  return (
    <div className="bg-gray-50 rounded-lg p-4 text-center">
      <div className="flex justify-center mb-2">{icon}</div>
      <div className="text-sm text-gray-600 mb-1">{label}</div>
      <div className="text-xl font-bold text-gray-900">{value}</div>
    </div>
  );
}

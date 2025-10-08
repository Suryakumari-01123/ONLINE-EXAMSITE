import { BookOpen, Users, Award, Shield } from 'lucide-react';

interface HomePageProps {
  onNavigate: (page: string) => void;
}

export function HomePage({ onNavigate }: HomePageProps) {
  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div className="text-center mb-16">
          <h1 className="text-5xl font-bold text-gray-900 mb-4">
            Welcome to Rompit Technologies
          </h1>
          <p className="text-xl text-gray-600 mb-8">
            Advanced Online Testing Platform for Students
          </p>
          <div className="flex justify-center gap-4">
            <button
              onClick={() => onNavigate('register')}
              className="px-8 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors text-lg font-semibold"
            >
              Get Started
            </button>
            <button
              onClick={() => onNavigate('login')}
              className="px-8 py-3 bg-white text-blue-600 border-2 border-blue-600 rounded-lg hover:bg-blue-50 transition-colors text-lg font-semibold"
            >
              Login
            </button>
          </div>
        </div>

        <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-8 mb-16">
          <FeatureCard
            icon={<BookOpen className="w-12 h-12 text-blue-600" />}
            title="Comprehensive Tests"
            description="Wide variety of tests tailored to student needs"
          />
          <FeatureCard
            icon={<Users className="w-12 h-12 text-blue-600" />}
            title="User-Friendly"
            description="Easy-to-use interface for seamless test-taking experience"
          />
          <FeatureCard
            icon={<Award className="w-12 h-12 text-blue-600" />}
            title="Instant Results"
            description="Get detailed analysis reports immediately after submission"
          />
          <FeatureCard
            icon={<Shield className="w-12 h-12 text-blue-600" />}
            title="Secure & Monitored"
            description="Advanced proctoring with camera monitoring for integrity"
          />
        </div>

        <div className="bg-white rounded-2xl shadow-xl p-8 md:p-12">
          <h2 className="text-3xl font-bold text-gray-900 mb-6">How It Works</h2>
          <div className="grid md:grid-cols-3 gap-8">
            <StepCard
              number="1"
              title="Register"
              description="Create your account and complete your profile"
            />
            <StepCard
              number="2"
              title="Choose Test"
              description="Browse available tests and start your exam"
            />
            <StepCard
              number="3"
              title="Get Results"
              description="Submit and receive instant detailed analysis"
            />
          </div>
        </div>
      </div>
    </div>
  );
}

function FeatureCard({ icon, title, description }: { icon: React.ReactNode; title: string; description: string }) {
  return (
    <div className="bg-white rounded-xl shadow-lg p-6 text-center hover:shadow-xl transition-shadow">
      <div className="flex justify-center mb-4">{icon}</div>
      <h3 className="text-xl font-semibold text-gray-900 mb-2">{title}</h3>
      <p className="text-gray-600">{description}</p>
    </div>
  );
}

function StepCard({ number, title, description }: { number: string; title: string; description: string }) {
  return (
    <div className="text-center">
      <div className="inline-flex items-center justify-center w-16 h-16 bg-blue-600 text-white rounded-full text-2xl font-bold mb-4">
        {number}
      </div>
      <h3 className="text-xl font-semibold text-gray-900 mb-2">{title}</h3>
      <p className="text-gray-600">{description}</p>
    </div>
  );
}

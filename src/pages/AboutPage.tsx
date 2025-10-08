import { Target, Users, Lightbulb } from 'lucide-react';

export function AboutPage() {
  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div className="text-center mb-16">
          <h1 className="text-4xl font-bold text-gray-900 mb-4">About Rompit Technologies</h1>
          <p className="text-xl text-gray-600 max-w-3xl mx-auto">
            We are committed to providing cutting-edge online testing solutions that empower students
            and educators with reliable, secure, and efficient assessment tools.
          </p>
        </div>

        <div className="grid md:grid-cols-3 gap-8 mb-16">
          <ValueCard
            icon={<Target className="w-12 h-12 text-blue-600" />}
            title="Our Mission"
            description="To revolutionize online education through innovative testing solutions that ensure academic integrity and excellence."
          />
          <ValueCard
            icon={<Users className="w-12 h-12 text-blue-600" />}
            title="Our Team"
            description="A dedicated group of education technology experts passionate about creating seamless learning experiences."
          />
          <ValueCard
            icon={<Lightbulb className="w-12 h-12 text-blue-600" />}
            title="Our Vision"
            description="To become the leading platform for online assessments, trusted by institutions worldwide."
          />
        </div>

        <div className="bg-white rounded-2xl shadow-xl p-8 md:p-12">
          <h2 className="text-3xl font-bold text-gray-900 mb-6">Why Choose Us?</h2>
          <div className="space-y-4 text-gray-700">
            <p className="text-lg">
              Rompit Technologies provides a comprehensive online testing platform designed with both
              students and administrators in mind. Our platform ensures:
            </p>
            <ul className="list-disc list-inside space-y-2 text-lg pl-4">
              <li>Secure and monitored test environment with camera proctoring</li>
              <li>Instant results with detailed performance analytics</li>
              <li>Easy-to-use interface for seamless test-taking experience</li>
              <li>Robust admin tools for efficient test management</li>
              <li>Scalable solution suitable for institutions of all sizes</li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
}

function ValueCard({ icon, title, description }: { icon: React.ReactNode; title: string; description: string }) {
  return (
    <div className="bg-white rounded-xl shadow-lg p-6 text-center">
      <div className="flex justify-center mb-4">{icon}</div>
      <h3 className="text-xl font-semibold text-gray-900 mb-3">{title}</h3>
      <p className="text-gray-600">{description}</p>
    </div>
  );
}

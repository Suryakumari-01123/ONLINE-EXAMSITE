import { useState } from 'react';
import { Menu, X } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';

interface NavbarProps {
  onNavigate: (page: string) => void;
  currentPage: string;
}

export function Navbar({ onNavigate, currentPage }: NavbarProps) {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const { user, profile, signOut } = useAuth();

  const handleSignOut = async () => {
    try {
      await signOut();
      onNavigate('home');
    } catch (error) {
      console.error('Error signing out:', error);
    }
  };

  const NavLink = ({ page, label }: { page: string; label: string }) => (
    <button
      onClick={() => {
        onNavigate(page);
        setIsMenuOpen(false);
      }}
      className={`px-4 py-2 rounded-lg transition-colors ${
        currentPage === page
          ? 'bg-blue-600 text-white'
          : 'text-gray-700 hover:bg-gray-100'
      }`}
    >
      {label}
    </button>
  );

  return (
    <nav className="bg-white shadow-md">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center h-16">
          <div className="flex items-center">
            <button
              onClick={() => onNavigate('home')}
              className="text-2xl font-bold text-blue-600"
            >
              Rompit Technologies
            </button>
          </div>

          <div className="hidden md:flex items-center space-x-4">
            {!user ? (
              <>
                <NavLink page="home" label="Home" />
                <NavLink page="about" label="About" />
                <NavLink page="contact" label="Contact" />
                <NavLink page="login" label="Login" />
                <NavLink page="register" label="Register" />
              </>
            ) : (
              <>
                <NavLink
                  page={profile?.role === 'admin' ? 'admin-dashboard' : 'user-dashboard'}
                  label="Dashboard"
                />
                <span className="text-gray-600">Hello, {profile?.full_name}</span>
                <button
                  onClick={handleSignOut}
                  className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors"
                >
                  Logout
                </button>
              </>
            )}
          </div>

          <div className="md:hidden">
            <button
              onClick={() => setIsMenuOpen(!isMenuOpen)}
              className="text-gray-700 hover:text-blue-600"
            >
              {isMenuOpen ? <X size={24} /> : <Menu size={24} />}
            </button>
          </div>
        </div>

        {isMenuOpen && (
          <div className="md:hidden pb-4 space-y-2">
            {!user ? (
              <>
                <NavLink page="home" label="Home" />
                <NavLink page="about" label="About" />
                <NavLink page="contact" label="Contact" />
                <NavLink page="login" label="Login" />
                <NavLink page="register" label="Register" />
              </>
            ) : (
              <>
                <NavLink
                  page={profile?.role === 'admin' ? 'admin-dashboard' : 'user-dashboard'}
                  label="Dashboard"
                />
                <button
                  onClick={handleSignOut}
                  className="w-full text-left px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors"
                >
                  Logout
                </button>
              </>
            )}
          </div>
        )}
      </div>
    </nav>
  );
}

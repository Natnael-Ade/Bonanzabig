import { useState, useEffect } from 'react';
import { createClient } from '@supabase/supabase-js';
import RegistrationFlow from './components/RegistrationFlow';
import Dashboard from './components/Dashboard';
import BottomNavigation from './components/BottomNavigation';
import LanguageSwitcher from './components/LanguageSwitcher';
import { Toaster } from './components/ui/toaster';
import { TranslationProvider } from './contexts/TranslationContext';
import LoadingAnimation from './components/LoadingAnimation';
import './App.css';

// Supabase configuration
const supabaseUrl = 'https://wbovonnwbukrckoymtue.supabase.co';
const supabaseKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Indib3Zvbm53YnVrcmNrb3ltdHVlIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTg5NTgyNjgsImV4cCI6MjA3NDUzNDI2OH0.XKZBM_4AQC5mu6Cuxr13p8d4U26P76Z16myN74zJWhU';

// Create a single Supabase client instance
let supabaseInstance: any = null;

export const supabase = (() => {
  if (!supabaseInstance) {
    supabaseInstance = createClient(supabaseUrl, supabaseKey, {
      auth: {
        autoRefreshToken: true,
        persistSession: true,
        detectSessionInUrl: false
      }
    });
  }
  return supabaseInstance;
})();

function App() {
  const [currentUser, setCurrentUser] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [activePage, setActivePage] = useState('home');

  useEffect(() => {
    checkUser();
    
    const { data: authListener } = supabase.auth.onAuthStateChange((_event, session) => {
      setCurrentUser(session?.user || null);
    });

    return () => {
      authListener?.subscription.unsubscribe();
    };
  }, []);

  const checkUser = async () => {
    try {
      const { data: { session } } = await supabase.auth.getSession();
      setCurrentUser(session?.user || null);
    } catch (error) {
      console.error('Error checking user:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = async () => {
    await supabase.auth.signOut();
    setCurrentUser(null);
    setActivePage('home');
  };

  if (loading) {
    return <LoadingAnimation />;
  }

  return (
    <TranslationProvider>
      <div className="min-h-screen">
        <LanguageSwitcher />
        {!currentUser ? (
          <RegistrationFlow onLoginSuccess={() => checkUser()} />
        ) : (
          <>
            <Dashboard activePage={activePage} user={currentUser} onLogout={handleLogout} />
            <BottomNavigation 
              activePage={activePage} 
              setActivePage={setActivePage}
              onLogout={handleLogout}
              user={currentUser}
            />
          </>
        )}
        <Toaster />
      </div>
    </TranslationProvider>
  );
}

export default App;
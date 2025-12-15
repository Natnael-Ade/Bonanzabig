import { useEffect, useState } from 'react';
import HomePage from './pages/HomePage';
import OrderPage from './pages/OrderPage';
import CustomerServicePage from './pages/CustomerServicePage';
import ElectricityPage from './pages/ElectricityPage';
import ProfilePage from './pages/ProfilePage';
import WhiteboardPage from './pages/WhiteboardPage';
import HandwritingAnimationDemo from './HandwritingAnimationDemo';
import { supabase } from '../App';

interface DashboardProps {
  activePage: string;
  user: any;
  onLogout: () => void;
}

export default function Dashboard({ activePage, user, onLogout }: DashboardProps) {
  const [userData, setUserData] = useState<any>(null);

  useEffect(() => {
    loadUserData();
  }, [user]);

  const loadUserData = async () => {
    try {
      const { data: profile } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', user.id)
        .single();

      setUserData(profile);
    } catch (error) {
      console.error('Error loading user data:', error);
    }
  };

  return (
    <div className="pb-20 min-h-screen bg-green-500/20 backdrop-blur-lg rounded-2xl shadow-xl m-4">
      {activePage === 'home' && <HomePage user={user} userData={userData} />}
      {activePage === 'order' && <OrderPage user={user} />}
      {activePage === 'customer-service' && <CustomerServicePage />}
      {activePage === 'electricity' && <ElectricityPage user={user} />}
      {activePage === 'profile' && <ProfilePage user={user} userData={userData} onLogout={onLogout} />}
      {activePage === 'whiteboard' && <WhiteboardPage />}
      {activePage === 'demo' && <HandwritingAnimationDemo />}
    </div>
  );
}
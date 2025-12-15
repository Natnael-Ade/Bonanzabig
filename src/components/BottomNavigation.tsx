import { useState } from 'react';
import { Home, ShoppingCart, MessageCircle, User, Zap, PenTool } from 'lucide-react';

interface BottomNavigationProps {
  activePage: string;
  setActivePage: (page: string) => void;
  onLogout: () => void;
  user: any;
}

export default function BottomNavigation({ activePage, setActivePage, onLogout, user }: BottomNavigationProps) {
  return (
    <div className="fixed bottom-0 left-0 right-0 bg-green-500/20 backdrop-blur-lg border-t border-white/20 z-50 rounded-t-2xl">
      <div className="flex justify-around items-center h-16 max-w-lg mx-auto px-2">
        <button
          onClick={() => setActivePage('home')}
          className={`flex flex-col items-center justify-center space-y-1 transition-colors ${
            activePage === 'home' ? 'text-white' : 'text-white/60'
          }`}
        >
          <Home className="w-5 h-5" />
          <span className="text-xs">Home</span>
        </button>

        <button
          onClick={() => setActivePage('order')}
          className={`flex flex-col items-center justify-center space-y-1 transition-colors ${
            activePage === 'order' ? 'text-white' : 'text-white/60'
          }`}
        >
          <ShoppingCart className="w-5 h-5" />
          <span className="text-xs">Order</span>
        </button>

        <button
          onClick={() => setActivePage('whiteboard')}
          className={`flex flex-col items-center justify-center space-y-1 transition-colors ${
            activePage === 'whiteboard' ? 'text-white' : 'text-white/60'
          }`}
        >
          <PenTool className="w-5 h-5" />
          <span className="text-xs">Draw</span>
        </button>

        <button
          onClick={() => setActivePage('electricity')}
          className={`flex flex-col items-center justify-center space-y-1 transition-colors ${
            activePage === 'electricity' ? 'text-white' : 'text-white/60'
          }`}
        >
          <Zap className="w-5 h-5" />
          <span className="text-xs">Products</span>
        </button>

        <button
          onClick={() => setActivePage('customer-service')}
          className={`flex flex-col items-center justify-center space-y-1 transition-colors ${
            activePage === 'customer-service' ? 'text-white' : 'text-white/60'
          }`}
        >
          <MessageCircle className="w-5 h-5" />
          <span className="text-xs">Support</span>
        </button>

        <button
          onClick={() => setActivePage('profile')}
          className={`flex flex-col items-center justify-center space-y-1 transition-colors ${
            activePage === 'profile' ? 'text-white' : 'text-white/60'
          }`}
        >
          <User className="w-5 h-5" />
          <span className="text-xs">Profile</span>
        </button>
      </div>
    </div>
  );
}
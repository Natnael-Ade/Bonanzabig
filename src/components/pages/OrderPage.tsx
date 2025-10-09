import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '../ui/card';
import { Package, User, Calendar } from 'lucide-react';
import OrderCompletion from '../OrderCompletion';

interface OrderPageProps {
  user: any;
}

export default function OrderPage({ user }: OrderPageProps) {
  const [activeTab, setActiveTab] = useState<'orders' | 'completion'>('orders');
  // Generate 10 fake orders with random data
  const fakeOrders = Array.from({ length: 10 }, (_, i) => ({
    id: i + 1,
    orderNumber: `ORD-${Math.random().toString(36).substring(2, 15).toUpperCase()}-${Date.now() + i}`,
    customerName: [
      'John Smith', 'Sarah Johnson', 'Michael Brown', 'Emily Davis', 
      'David Wilson', 'Jennifer Taylor', 'Robert Anderson', 'Lisa Martinez',
      'James Thompson', 'Maria Garcia'
    ][i],
    date: new Date(Date.now() - Math.random() * 30 * 24 * 60 * 60 * 1000).toLocaleDateString(),
    status: ['Pending', 'Processing', 'Completed'][Math.floor(Math.random() * 3)]
  }));

  return (
    <div className="p-4 space-y-4 max-w-lg mx-auto bg-green-500/20 backdrop-blur-lg rounded-2xl shadow-lg">
      <div className="text-center text-white mb-6">
        <h1 className="text-3xl font-bold mb-2">Orders</h1>
        <p className="text-white/80">View your order history and track completion</p>
      </div>

      {/* Tab Navigation */}
      <div className="flex bg-green-500/10 backdrop-blur-lg rounded-2xl p-1 mb-6">
        <button
          className={`flex-1 py-2 px-4 rounded-xl text-sm font-medium transition-colors ${
            activeTab === 'orders'
              ? 'bg-white text-gray-900'
              : 'text-white hover:bg-white/10'
          }`}
          onClick={() => setActiveTab('orders')}
        >
          Order History
        </button>
        <button
          className={`flex-1 py-2 px-4 rounded-xl text-sm font-medium transition-colors ${
            activeTab === 'completion'
              ? 'bg-white text-gray-900'
              : 'text-white hover:bg-white/10'
          }`}
          onClick={() => setActiveTab('completion')}
        >
          Completion Status
        </button>
      </div>

      {/* Tab Content */}
      {activeTab === 'orders' ? (
        <div className="space-y-3">
          {fakeOrders.map((order) => (
            <Card key={order.id} className="bg-green-500/10 backdrop-blur-lg border-white/20 rounded-2xl">
              <CardHeader className="pb-3">
                <CardTitle className="text-white text-lg flex items-center">
                  <Package className="w-5 h-5 mr-2" />
                  Order #{order.id}
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-2">
                <div className="flex items-start justify-between">
                  <div className="space-y-1">
                    <p className="text-white/70 text-sm flex items-center">
                      <User className="w-4 h-4 mr-2" />
                      {order.customerName}
                    </p>
                    <p className="text-white/70 text-sm flex items-center">
                      <Calendar className="w-4 h-4 mr-2" />
                      {order.date}
                    </p>
                    <p className="text-white/50 text-xs font-mono break-all">
                      {order.orderNumber}
                    </p>
                  </div>
                  <span className={`px-3 py-1 rounded-full text-xs font-semibold ${
                    order.status === 'Completed' ? 'bg-green-500/20 text-green-100' :
                    order.status === 'Processing' ? 'bg-green-500/20 text-green-100' :
                    'bg-yellow-500/20 text-yellow-100'
                  }`}>
                    {order.status}
                  </span>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      ) : (
        <OrderCompletion user={user} />
      )}
    </div>
  );
}

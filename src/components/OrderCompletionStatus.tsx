import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from './ui/card';
import { Button } from './ui/button';
import { getOrderCompletionData, getUserOrderProgress } from '../services/orderService';
import { supabase } from '../App';

interface OrderCompletionStatusProps {
  user: { id: string; [key: string]: any } | null;
  onRecharge: () => void;
  onMakeMoney: () => void;
  ordersCompleted?: number;
  onResetCounter?: () => void;
}

export default function OrderCompletionStatus({ 
  user, 
  onRecharge, 
  onMakeMoney,
  ordersCompleted = 0,
  onResetCounter
}: OrderCompletionStatusProps) {
  const [orderData, setOrderData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchOrderData = async () => {
      if (!user || !user.id) {
        setLoading(false);
        return;
      }

      try {
        setLoading(true);
        setError(null);
        
        // Get user balance
        const { data: balanceData, error: balanceError } = await supabase
          .from('user_balance')
          .select('balance')
          .eq('user_id', user.id)
          .single();

        if (balanceError && balanceError.code !== 'PGRST116') {
          throw balanceError;
        }

        const balance = balanceData?.balance || 0;
        const orderAmount = 100; // Fixed amount per order
        const commissionRate = 0.06; // 0.06% commission
        const commission = balance * commissionRate;
        // Status is always unfinished in this simplified version
        const status = 'Unfinished';
        
        // Message shows completed orders
        const message = `${ordersCompleted} orders completed so far.`;

        setOrderData({
          numberOfOrders: ordersCompleted,
          totalOrdersRequired: 40,
          orderAmount,
          balance,
          commission,
          status,
          message
        });
      } catch (err: any) {
        console.error('Error fetching order data:', err);
        setError(err.message || 'Failed to load order data. Please try again later.');
      } finally {
        setLoading(false);
      }
    };

    fetchOrderData();
  }, [user, ordersCompleted, onResetCounter]);

  if (loading) {
    return (
      <div className="flex justify-center items-center h-64">
        <div className="text-white">Loading order data...</div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="p-4">
        <Card className="bg-red-500/20 border-red-500/30 rounded-2xl">
          <CardContent className="p-6">
            <div className="text-red-100 text-center">{error}</div>
            <div className="mt-4 text-center">
              <Button 
                onClick={() => window.location.reload()}
                variant="outline" 
                className="border-white/30 text-white rounded-lg"
              >
                Retry
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (!orderData) {
    return (
      <div className="p-4 text-center text-white/70 rounded-2xl bg-green-500/10 backdrop-blur-lg">
        Please log in to view your order status.
      </div>
    );
  }

  return (
    <div className="space-y-6 bg-green-500/20 backdrop-blur-lg rounded-2xl shadow-lg p-4">
      <Card className="bg-green-500/10 backdrop-blur-lg border-white/20 rounded-2xl">
        <CardHeader>
          <CardTitle className="text-white">Order Completion Status</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div className="bg-white/5 p-4 rounded-lg">
              <div className="text-white/70 text-sm">Number of Orders</div>
              <div className="text-white text-2xl font-bold">{orderData.numberOfOrders}</div>
            </div>
            
            <div className="bg-white/5 p-4 rounded-lg">
              <div className="text-white/70 text-sm">Order Amount</div>
              <div className="text-white text-2xl font-bold">{orderData.orderAmount} USDT</div>
            </div>
            
            <div className="bg-white/5 p-4 rounded-lg">
              <div className="text-white/70 text-sm">Balance</div>
              <div className="text-white text-2xl font-bold">{orderData.balance.toFixed(2)} USDT</div>
            </div>
            
            <div className="bg-white/5 p-4 rounded-lg">
              <div className="text-white/70 text-sm">Commission</div>
              <div className="text-white text-2xl font-bold">0.06%</div>
            </div>
          </div>
          
          <div className="bg-white/5 p-4 rounded-lg">
            <div className="text-white/70 text-sm">Status</div>
            <div className={`text-xl font-bold ${
              orderData.status === 'Finished' ? 'text-green-400' : 'text-yellow-400'
            }`}>
              {orderData.status}
            </div>
          </div>
          
          {orderData.message && (
            <div className={`p-4 rounded-lg ${
              orderData.balance < orderData.orderAmount 
                ? 'bg-red-500/20 text-red-100' 
                : 'bg-green-500/20 text-green-100'
            }`}>
              {orderData.message}
            </div>
          )}
          
          <div className="flex flex-col sm:flex-row gap-3 pt-4">
            <Button 
              onClick={onRecharge}
              className="flex-1 bg-gradient-to-r from-blue-500 to-blue-600 hover:from-blue-600 hover:to-blue-700 rounded-lg h-12 text-lg font-bold shadow-lg"
            >
              Recharge
            </Button>
            <Button 
              onClick={onMakeMoney}
              className="flex-1 bg-gradient-to-r from-green-500 to-green-600 hover:from-green-600 hover:to-green-700 text-white rounded-lg h-12 text-lg font-bold shadow-lg"
            >
              Make Money
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
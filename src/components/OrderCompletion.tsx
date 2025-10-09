import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from './ui/card';
import { Button } from './ui/button';
import { getOrderCompletionData } from '../services/orderService';
import { useToast } from '../hooks/use-toast';
import TransactionPasswordModal from './TransactionPasswordModal';
import { verifyTransactionPassword } from '../services/transactionService';
import { supabase } from '../App';

interface OrderCompletionProps {
  user: any;
}

export default function OrderCompletion({ user }: OrderCompletionProps) {
  const [orderData, setOrderData] = useState<any>({
    numberOfOrders: 0,
    totalOrdersRequired: 40,
    orderAmount: 0,
    balance: 0,
    commission: 0,
    status: 'Unfinished',
    message: ''
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [transactionPasswordModalOpen, setTransactionPasswordModalOpen] = useState(false);
  const { toast } = useToast();

  useEffect(() => {
    fetchOrderData();
  }, [user]);

  const fetchOrderData = async () => {
    try {
      setLoading(true);
      
      // Fetch real data from the service
      const data = await getOrderCompletionData(user.id);
      
      setOrderData(data);
      setError(null);
    } catch (err: any) {
      console.error('Error fetching order data:', err);
      setError(err.message || 'Failed to load order data. Please try again later.');
    } finally {
      setLoading(false);
    }
  };

  const handleRecharge = () => {
    // In a real implementation, this would navigate to the recharge page
    // or open a recharge modal
    alert('Recharge functionality would be implemented here');
  };

  const handleMakeMoney = async () => {
    // Check if user has sufficient balance
    if (orderData.balance < orderData.orderAmount) {
      toast({
        title: 'Insufficient Balance',
        description: `You need at least $${orderData.orderAmount} to place an order.`,
        variant: 'destructive'
      });
      return;
    }

    // Open transaction password modal
    setTransactionPasswordModalOpen(true);
  };

  const handleTransactionPasswordConfirm = async (password: string): Promise<boolean> => {
    try {
      // Verify transaction password
      const isPasswordValid = await verifyTransactionPassword(user.id, password);
      
      if (!isPasswordValid) {
        return false;
      }

      // Process the order placement
      await placeOrder();
      
      return true;
    } catch (error: any) {
      toast({
        title: 'Error',
        description: error.message,
        variant: 'destructive'
      });
      return false;
    }
  };

  const placeOrder = async () => {
    try {
      // Create a new order record
      const { error } = await supabase
        .from('orders')
        .insert([{
          user_id: user.id,
          amount: orderData.orderAmount,
          status: 'pending'
        }]);

      if (error) throw error;

      toast({
        title: 'Order Placed!',
        description: 'Your order has been placed successfully.',
        variant: 'default'
      });

      // Refresh order data
      fetchOrderData();
      
    } catch (error: any) {
      toast({
        title: 'Error',
        description: error.message || 'Failed to place order',
        variant: 'destructive'
      });
    }
  };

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
              <Button onClick={fetchOrderData} variant="outline" className="border-white/30 text-white rounded-lg">
                Retry
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="p-4 space-y-6 max-w-lg mx-auto bg-green-500/20 backdrop-blur-lg rounded-2xl shadow-lg">
      <div className="text-center text-white mb-6">
        <h1 className="text-3xl font-bold mb-2">Order Completion</h1>
        <p className="text-white/80">Track your order progress and earnings</p>
      </div>

      <Card className="bg-green-500/10 backdrop-blur-lg border-white/20 rounded-2xl">
        <CardHeader>
          <CardTitle className="text-white">Order Status</CardTitle>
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
              <div className="text-white text-2xl font-bold">{orderData.commission.toFixed(2)} USDT</div>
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
              onClick={handleRecharge}
              className="flex-1 bg-gradient-to-r from-blue-500 to-blue-600 hover:from-blue-600 hover:to-blue-700 rounded-lg"
            >
              Recharge
            </Button>
            <Button 
              onClick={handleMakeMoney}
              variant="outline"
              className="flex-1 border-white/30 text-white hover:bg-white/10 rounded-lg"
            >
              Make Money
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Transaction Password Modal */}
      <TransactionPasswordModal
        open={transactionPasswordModalOpen}
        onClose={() => setTransactionPasswordModalOpen(false)}
        onConfirm={handleTransactionPasswordConfirm}
        title="Confirm Order Placement"
        description="Enter your transaction password to place this order"
      />
    </div>
  );
}

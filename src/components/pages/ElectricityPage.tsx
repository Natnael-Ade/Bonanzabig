import { useState, useEffect } from 'react';
import { Card, CardContent } from '../ui/card';
import { Button } from '../ui/button';
import { Star } from 'lucide-react';
import { supabase } from '../../App';
import { useToast } from '../../hooks/use-toast';
import OrderCompletionStatus from '../OrderCompletionStatus';
import EnhancedTransactionModal from '../EnhancedTransactionModal';
import { createRechargeRequest } from '../../services/transactionService';

interface ElectricityPageProps {
  user: any;
}

export default function ElectricityPage({ user }: ElectricityPageProps) {
  const [showStarInterface, setShowStarInterface] = useState(false);
  const [showOrderCompletion, setShowOrderCompletion] = useState(false);
  const [ordersCompleted, setOrdersCompleted] = useState(0);
  const [rechargeOpen, setRechargeOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const { toast } = useToast();

  // Handle the "Make Money" button click
  const handleMakeMoney = () => {
    setShowStarInterface(true);
  };

  // Handle star click (order creation)
  const handleStarClick = async (starIndex: number) => {
    try {
      // Get current order count
      const { count, error: countError } = await supabase
        .from('orders')
        .select('*', { count: 'exact', head: true })
        .eq('user_id', user.id);

      if (countError) throw countError;

      const orderNumber = (count || 0) + 1;

      // Create order
      const { error } = await supabase
        .from('orders')
        .insert([{
          user_id: user.id,
          item_name: `Star Order ${starIndex + 1}`,
          requester_name: user?.user_metadata?.full_name || 'User',
          status: 'completed',
          order_number: orderNumber,
          total_orders_made: orderNumber,
          commission_amount: 0.0006
        }]);

      if (error) throw error;

      setOrdersCompleted(prev => prev + 1);
      toast({
        title: 'Success',
        description: 'Order created successfully!'
      });

      setShowStarInterface(false);
      setShowOrderCompletion(true);
    } catch (error: any) {
      toast({
        title: 'Error',
        description: error.message || 'Failed to create order',
        variant: 'destructive'
      });
    }
  };

  // Handle recharge button click
  const handleRecharge = () => {
    setRechargeOpen(true);
  };

  // Recharge request with correct column names
  const handleRechargeRequest = async (data: { 
    trc20: string; 
    walletAddress: string; 
    amount: number 
  }) => {
    setLoading(true);
    try {
      const { error } = await supabase
        .from('recharges')
        .insert([{
          user_id: user.id,
          amount: data.amount,
          trc20_address: data.trc20,        // CORRECTED COLUMN NAME
          wallet_address: data.walletAddress, // CORRECTED COLUMN NAME
          status: 'pending',
          created_at: new Date().toISOString()
        }]);

      if (error) {
        console.error('Supabase error:', error);
        throw error;
      }

      toast({
        title: 'Success',
        description: 'Recharge request submitted successfully!'
      });
      
      setRechargeOpen(false);
      return true;
    } catch (error: any) {
      console.error('Recharge error:', error);
      toast({
        title: 'Error',
        description: error.message || 'Failed to submit recharge request',
        variant: 'destructive'
      });
      return false;
    } finally {
      setLoading(false);
    }
  };

  // Handle returning to star interface
  const handleReturnToStars = () => {
    setShowOrderCompletion(false);
    setShowStarInterface(true);
  };

  // Reset the order counter
  const resetOrderCounter = () => {
    setOrdersCompleted(0);
  };

  // Load user's completed orders
  useEffect(() => {
    const loadUserOrders = async () => {
      try {
        const { count, error } = await supabase
          .from('orders')
          .select('*', { count: 'exact', head: true })
          .eq('user_id', user.id)
          .eq('status', 'completed');

        if (error) throw error;
        
        setOrdersCompleted(count || 0);
      } catch (error: any) {
        console.error('Error loading user orders:', error);
      }
    };

    if (user?.id) {
      loadUserOrders();
    }
  }, [user?.id]);

  return (
    <div className="min-h-screen flex items-center justify-center p-4">
      <div className="w-full max-w-md bg-green-500/20 rounded-2xl shadow-lg p-6">
        {/* Main Display */}
        {!showStarInterface && !showOrderCompletion && (
          <>
            <div className="text-center text-white mb-6">
              <h1 className="text-xl font-bold mb-4">
                Bonanza number of order 40 commission 0.06%
              </h1>
              <h2 className="text-lg mb-4">40/40</h2>
              <p className="mb-4">complete bonanza order tasks and get your commission</p>
              
              <Button 
                onClick={handleMakeMoney}
                className="bg-white/20 hover:bg-white/30 text-white text-lg h-12 rounded-lg px-8 w-full"
              >
                Make money
              </Button>
            </div>
          </>
        )}

        {/* Star Interface */}
        {showStarInterface && (
          <div className="text-center text-white">
            <h2 className="text-2xl font-bold mb-6">Click the star</h2>
            <div className="flex justify-center space-x-4 mb-8">
              {[1, 2, 3, 4, 5].map((star) => (
                <Button
                  key={star}
                  onClick={() => handleStarClick(star - 1)}
                  className="bg-transparent hover:bg-white/10 border-none p-0"
                >
                  <Star className="w-12 h-12 text-yellow-400 fill-yellow-400 cursor-pointer" />
                </Button>
              ))}
            </div>
            <Button 
              onClick={() => setShowStarInterface(false)}
              className="bg-white/20 hover:bg-white/30 text-white rounded-lg w-full"
            >
              Back
            </Button>
          </div>
        )}

        {/* Order Completion Status */}
        {showOrderCompletion && (
          <OrderCompletionStatus 
            user={user} 
            onRecharge={handleRecharge}
            onMakeMoney={handleReturnToStars}
            ordersCompleted={ordersCompleted}
            onResetCounter={resetOrderCounter}
          />
        )}
      </div>

      {/* Recharge Modal */}
      <EnhancedTransactionModal
        open={rechargeOpen}
        onClose={() => setRechargeOpen(false)}
        onConfirm={handleRechargeRequest}
        title="Recharge Account"
        description="Enter your recharge details"
        requiresPassword={false}
        loading={loading}
      />
    </div>
  );
}
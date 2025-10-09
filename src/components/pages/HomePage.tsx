import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '../ui/card';
import { Button } from '../ui/button';
import { Plus, Wallet, TrendingUp, Clock, RefreshCw, Headphones } from 'lucide-react';
import { supabase } from '../../App';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogDescription } from '../ui/dialog';
import { Input } from '../ui/input';
import { Label } from '../ui/label';
import { useToast } from '../../hooks/use-toast';
import TransactionPasswordModal from '../TransactionPasswordModal';
import { verifyTransactionPassword, createWithdrawalRequest, createRechargeRequest } from '../../services/transactionService';
import { getUserOrderProgress } from '../../services/orderService';
import EnhancedTransactionModal from '../EnhancedTransactionModal';
import RechargeInterface from '../RechargeInterface';
import CustomerServicePage from './CustomerServicePage';

interface HomePageProps {
  user: any;
  userData: any;
}

export default function HomePage({ user, userData }: HomePageProps) {
  const [balance, setBalance] = useState(0);
  const [stats, setStats] = useState({
    pendingWithdrawals: 0,
    pendingRecharges: 0
  });
  const [ordersCompleted, setOrdersCompleted] = useState(0);
  const [rechargeOpen, setRechargeOpen] = useState(false);
  const [withdrawalOpen, setWithdrawalOpen] = useState(false);
  const [transactionPasswordModalOpen, setTransactionPasswordModalOpen] = useState(false);
  const [pendingTransaction, setPendingTransaction] = useState<{type: 'recharge' | 'withdrawal', amount: number} | null>(null);
  const [loading, setLoading] = useState(false);
  const [showCustomerService, setShowCustomerService] = useState(false);
  const { toast } = useToast();

  // Product data with images and prices
  const products = [
    {
      id: 1,
      name: 'Smart Plug',
      price: 29.99,
      image: 'https://i.postimg.cc/JzvLM3qH/smart-plug.jpg'
    },
    {
      id: 2,
      name: 'Extension Cable',
      price: 19.99,
      image: 'https://i.postimg.cc/Vvx977Mt/Extenstion-plug.jpg'
    },
    {
      id: 3,
      name: 'Power Strip',
      price: 39.99,
      image: 'https://i.postimg.cc/g0xVWFDv/Power-strip.jpg'
    },
    {
      id: 4,
      name: 'Battery Pack',
      price: 49.99,
      image: 'https://i.postimg.cc/Dzf2JnDw/battery-pack.jpg'
    }
  ];

  useEffect(() => {
    if (user?.id) {
      loadDashboardData();
      setupRealtimeSubscriptions();
    }
  }, [user]);

  const loadDashboardData = async () => {
    if (!user?.id) return;
    
    setLoading(true);
    try {
      // Get balance directly from user_balance table
      const { data: balanceData, error: balanceError } = await supabase
        .from('user_balance')
        .select('balance')
        .eq('user_id', user.id)
        .single();

      if (balanceError && balanceError.code !== 'PGRST116') {
        console.error('Error loading balance:', balanceError);
      }

      // Get pending amounts (removed active orders query)
      const [rechargesResult, withdrawalsResult] = await Promise.all([
        supabase.from('recharges').select('amount, status').eq('user_id', user.id),
        supabase.from('withdrawals').select('amount, status').eq('user_id', user.id)
      ]);

      if (rechargesResult.error) throw rechargesResult.error;
      if (withdrawalsResult.error) throw withdrawalsResult.error;

      // Calculate pending amounts
      const pendingRecharges = rechargesResult.data
        ?.filter(r => r.status === 'pending')
        .reduce((sum, r) => sum + parseFloat(r.amount), 0) || 0;

      const pendingWithdrawals = withdrawalsResult.data
        ?.filter(w => w.status === 'pending')
        .reduce((sum, w) => sum + parseFloat(w.amount), 0) || 0;

      // Get order progress
      let ordersCompletedCount = 0;
      try {
        const progress = await getUserOrderProgress(user.id);
        ordersCompletedCount = 40 - progress.orders_remaining;
      } catch (error) {
        console.error('Error loading order progress:', error);
      }

      // Set balance from user_balance table (default to 0 if no record exists)
      const currentBalance = balanceData?.balance || 0;

      console.log('Dashboard data loaded:', {
        balance: currentBalance,
        pendingRecharges,
        pendingWithdrawals,
        ordersCompleted: ordersCompletedCount
      });

      setBalance(currentBalance);
      setStats({
        pendingWithdrawals,
        pendingRecharges
      });
      setOrdersCompleted(ordersCompletedCount);

    } catch (error: any) {
      console.error('Error loading dashboard data:', error);
      toast({
        title: 'Error',
        description: 'Failed to load dashboard data',
        variant: 'destructive'
      });
    } finally {
      setLoading(false);
    }
  };

  const setupRealtimeSubscriptions = () => {
    if (!user?.id) return;

    console.log('Setting up real-time subscriptions for user:', user.id);

    // Subscribe to user_balance table changes for real-time balance updates
    const balanceSubscription = supabase
      .channel('balance-changes')
      .on(
        'postgres_changes',
        {
          event: 'UPDATE',
          schema: 'public',
          table: 'user_balance',
          filter: `user_id=eq.${user.id}`
        },
        (payload) => {
          console.log('💰 Balance updated:', payload);
          const newBalance = parseFloat(payload.new.balance);
          const oldBalance = parseFloat(payload.old.balance);
          
          setBalance(newBalance);
          
          // Show notification for balance changes
          const difference = newBalance - oldBalance;
          if (difference > 0) {
            toast({
              title: 'Balance Updated! 🎉',
              description: `$${difference.toFixed(2)} has been added to your balance`,
              variant: 'default'
            });
          } else if (difference < 0) {
            toast({
              title: 'Balance Updated! ✅',
              description: `$${Math.abs(difference).toFixed(2)} has been withdrawn from your balance`,
              variant: 'default'
            });
          }
        }
      )
      .subscribe((status) => {
        console.log('Balance subscription status:', status);
        if (status === 'CHANNEL_ERROR') {
          console.error('Balance subscription error occurred');
        }
      });

    // Subscribe to recharge status changes to update pending amounts
    const rechargeSubscription = supabase
      .channel('recharge-changes')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'recharges',
          filter: `user_id=eq.${user.id}`
        },
        (payload) => {
          console.log('🔵 Recharge event:', payload);
          handleRechargeUpdate(payload);
        }
      )
      .subscribe((status) => {
        console.log('Recharge subscription status:', status);
        if (status === 'CHANNEL_ERROR') {
          console.error('Recharge subscription error occurred');
        }
      });

    // Subscribe to withdrawal status changes to update pending amounts
    const withdrawalSubscription = supabase
      .channel('withdrawal-changes')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'withdrawals',
          filter: `user_id=eq.${user.id}`
        },
        (payload) => {
          console.log('🔴 Withdrawal event:', payload);
          handleWithdrawalUpdate(payload);
        }
      )
      .subscribe((status) => {
        console.log('Withdrawal subscription status:', status);
        if (status === 'CHANNEL_ERROR') {
          console.error('Withdrawal subscription error occurred');
        }
      });

    return () => {
      console.log('Cleaning up subscriptions');
      try {
        balanceSubscription.unsubscribe();
        rechargeSubscription.unsubscribe();
        withdrawalSubscription.unsubscribe();
      } catch (error) {
        console.error('Error unsubscribing from channels:', error);
      }
    };
  };

  const handleRechargeUpdate = (payload: any) => {
    const { eventType, new: newRecord, old: oldRecord } = payload;

    // Handle INSERT events (new recharge requests)
    if (eventType === 'INSERT' && newRecord?.status === 'pending') {
      const amount = parseFloat(newRecord.amount);
      console.log('➕ New recharge request:', amount);
      
      setStats(prevStats => ({
        ...prevStats,
        pendingRecharges: prevStats.pendingRecharges + amount
      }));
    }
    
    // Handle UPDATE events (status changes)
    else if (eventType === 'UPDATE' && oldRecord && newRecord) {
      const amount = parseFloat(newRecord.amount);
      
      // When recharge changes from pending to approved/rejected
      if (oldRecord.status === 'pending' && newRecord.status !== 'pending') {
        console.log('🔄 Recharge status changed from pending:', newRecord.status);
        
        setStats(prevStats => ({
          ...prevStats,
          pendingRecharges: Math.max(0, prevStats.pendingRecharges - amount)
        }));

        if (newRecord.status === 'approved') {
          toast({
            title: 'Recharge Approved! 🎉',
            description: `Your recharge of $${amount.toFixed(2)} has been approved`,
            variant: 'default'
          });
        } else if (newRecord.status === 'rejected') {
          toast({
            title: 'Recharge Rejected',
            description: `Your recharge of $${amount.toFixed(2)} was rejected`,
            variant: 'destructive'
          });
        }
      }
    }
  };

  const handleWithdrawalUpdate = (payload: any) => {
    const { eventType, new: newRecord, old: oldRecord } = payload;

    // Handle INSERT events (new withdrawal requests)
    if (eventType === 'INSERT' && newRecord?.status === 'pending') {
      const amount = parseFloat(newRecord.amount);
      console.log('➖ New withdrawal request:', amount);
      
      setStats(prevStats => ({
        ...prevStats,
        pendingWithdrawals: prevStats.pendingWithdrawals + amount
      }));
    }
    
    // Handle UPDATE events (status changes)
    else if (eventType === 'UPDATE' && oldRecord && newRecord) {
      const amount = parseFloat(newRecord.amount);
      
      // When withdrawal changes from pending to approved/rejected
      if (oldRecord.status === 'pending' && newRecord.status !== 'pending') {
        console.log('🔄 Withdrawal status changed from pending:', newRecord.status);
        
        setStats(prevStats => ({
          ...prevStats,
          pendingWithdrawals: Math.max(0, prevStats.pendingWithdrawals - amount)
        }));

        if (newRecord.status === 'approved') {
          toast({
            title: 'Withdrawal Approved! ✅',
            description: `Your withdrawal of $${amount.toFixed(2)} has been approved`,
            variant: 'default'
          });
        } else if (newRecord.status === 'rejected') {
          toast({
            title: 'Withdrawal Rejected',
            description: `Your withdrawal of $${amount.toFixed(2)} was rejected`,
            variant: 'destructive'
          });
        }
      }
    }
  };

  const handleRechargeRequest = async (data: { 
    trc20: string; 
    walletAddress: string; 
    amount: number 
  }) => {
    try {
      await createRechargeRequest(user.id, data.amount, data.trc20, data.walletAddress);
      
      toast({
        title: 'Success',
        description: 'Recharge request submitted successfully!'
      });
      
      setRechargeOpen(false);
      return true;
    } catch (error: any) {
      toast({
        title: 'Error',
        description: error.message || 'Failed to submit recharge request',
        variant: 'destructive'
      });
      return false;
    }
  };

  const handleRechargeSubmit = async (amount: number) => {
    try {
      // Generate a random TRC20 address and wallet address for demo purposes
      // In a real implementation, these would come from your payment system
      const trc20Address = 'TXdgJ34789fbn4399fn34fFDS';
      const walletAddress = 'TNhgfds789bnv3456bnvFDSFDS';
      
      // Use the existing createRechargeRequest function
      await createRechargeRequest(user.id, amount, trc20Address, walletAddress);
      
      toast({
        title: 'Success',
        description: `Recharge request submitted! You are depositing ${amount} USDT via Tron network.`,
      });
      
      // Refresh dashboard data to update pending recharges
      loadDashboardData();
      
      return true;
    } catch (error: any) {
      toast({
        title: 'Error',
        description: error.message || 'Failed to submit recharge request',
        variant: 'destructive'
      });
      return false;
    }
  };

  const handleWithdrawalRequest = async (data: TransactionRequestData) => {
    try {
      // Verify transaction password first
      if (!data.transactionPassword) {
        toast({
          title: 'Password Required',
          description: 'Transaction password is required.',
          variant: 'destructive'
        });
        return false;
      }

      const isPasswordValid = await verifyTransactionPassword(user.id, data.transactionPassword);
      
      if (!isPasswordValid) {
        toast({
          title: 'Invalid Password',
          description: 'The transaction password you entered is incorrect.',
          variant: 'destructive'
        });
        return false;
      }

      // Process the withdrawal
      await createWithdrawalRequest(user.id, data.amount, data.trc20, data.walletAddress);
      
      toast({
        title: 'Success',
        description: 'Withdrawal request submitted successfully!'
      });
      
      setWithdrawalOpen(false);
      return true;
    } catch (error: any) {
      toast({
        title: 'Error',
        description: error.message || 'Failed to submit withdrawal request',
        variant: 'destructive'
      });
      return false;
    }
  };

  return (
    <div className="p-4 space-y-6 max-w-lg mx-auto bg-green-500/20 backdrop-blur-lg rounded-2xl shadow-lg">
      {showCustomerService ? (
        <>
          <CustomerServicePage />
          <div className="flex justify-center">
            <Button 
              onClick={() => setShowCustomerService(false)}
              className="bg-white/20 hover:bg-white/30 text-white rounded-lg"
            >
              Back to Home
            </Button>
          </div>
        </>
      ) : (
        <>
          <div className="text-center text-white mb-6">
            <h1 className="text-3xl font-bold mb-2">Welcome Back!</h1>
            <p className="text-white/80">{userData?.full_name || user?.user_metadata?.full_name || 'User'}</p>
          </div>

          {/* Balance Card */}
          <Card className="bg-green-500/10 backdrop-blur-lg border-white/20 rounded-2xl">
            <CardHeader className="pb-3">
              <CardTitle className="text-white flex items-center justify-between">
                <span className="flex items-center">
                  <Wallet className="w-5 h-5 mr-2" />
                  Current Balance
                  {loading && <RefreshCw className="w-4 h-4 ml-2 animate-spin" />}
                </span>
                <div className="flex items-center gap-2">
                  <Button 
                    size="sm" 
                    onClick={loadDashboardData}
                    className="bg-white/20 hover:bg-white/30 text-white rounded-full"
                    disabled={loading}
                  >
                    <RefreshCw className="w-4 h-4" />
                  </Button>
                  <Button 
                    size="sm" 
                    onClick={() => setShowCustomerService(true)}
                    className="bg-white/20 hover:bg-white/30 text-white rounded-full"
                  >
                    <Headphones className="w-4 h-4" />
                  </Button>
                  <Button 
                    size="sm" 
                    onClick={() => setRechargeOpen(true)}
                    className="bg-white/20 hover:bg-white/30 text-white rounded-full"
                  >
                    <Plus className="w-4 h-4" />
                  </Button>
                </div>
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-center">
                <div className="text-5xl font-bold text-white mb-2">
                  ${balance.toFixed(2)}
                </div>
                <p className="text-white/70 text-sm">Available for withdrawals and orders</p>
                <p className="text-white/60 text-xs mt-2">User ID: {user?.id?.slice(0, 8)}</p>
              </div>
            </CardContent>
          </Card>

          {/* Quick Stats */}
          <div className="grid grid-cols-1 gap-4">
            <Card className="bg-green-500/10 backdrop-blur-lg border-white/20 rounded-2xl">
              <CardContent className="pt-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-white/70 text-sm flex items-center">
                      <Clock className="w-4 h-4 mr-2" />
                      Pending Withdrawals
                    </p>
                    <p className="text-2xl font-bold text-white mt-1">
                      ${stats.pendingWithdrawals.toFixed(2)}
                    </p>
                  </div>
                  <Button 
                    onClick={() => setWithdrawalOpen(true)}
                    className="bg-white/20 hover:bg-white/30 text-white rounded-lg"
                  >
                    Request
                  </Button>
                </div>
              </CardContent>
            </Card>

            <Card className="bg-green-500/10 backdrop-blur-lg border-white/20 rounded-2xl">
              <CardContent className="pt-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-white/70 text-sm flex items-center">
                      <TrendingUp className="w-4 h-4 mr-2" />
                      Pending Recharges
                    </p>
                    <p className="text-2xl font-bold text-white mt-1">
                      ${stats.pendingRecharges.toFixed(2)}
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card className="bg-green-500/10 backdrop-blur-lg border-white/20 rounded-2xl">
              <CardContent className="pt-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-white/70 text-sm">Orders Completed</p>
                    <p className="text-2xl font-bold text-white mt-1">{ordersCompleted}/40</p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Product Showcase */}
          <div className="grid grid-cols-4 gap-2">
            {products.map((product) => (
              <Card key={product.id} className="bg-green-500/10 backdrop-blur-lg border-white/20 rounded-xl">
                <CardContent className="p-2">
                  <div className="aspect-square bg-white/20 rounded-md mb-1 overflow-hidden">
                    <img 
                      src={product.image} 
                      alt={product.name}
                      className="w-full h-full object-cover"
                      onError={(e) => {
                        // Fallback if image fails — use a placeholder
                        (e.target as HTMLImageElement).src = 'https://via.placeholder.com/300x300?text=Image+Not+Found';
                      }}
                    />
                  </div>
                  <h3 className="text-white font-semibold text-xs mb-0.5 truncate">{product.name}</h3>
                  <p className="text-white text-sm font-bold">${product.price.toFixed(2)}</p>
                </CardContent>
              </Card>
            ))}
          </div>

          {/* Recharge Interface */}
          {rechargeOpen && (
            <RechargeInterface
              onClose={() => setRechargeOpen(false)}
              onSupportClick={() => {
                setRechargeOpen(false);
                setShowCustomerService(true);
              }}
              onRechargeSubmit={handleRechargeSubmit}
            />
          )}

          {/* Withdrawal Modal */}
          <EnhancedTransactionModal
            open={withdrawalOpen}
            onClose={() => setWithdrawalOpen(false)}
            onConfirm={handleWithdrawalRequest}
            title="Withdrawal Request"
            description="Enter your withdrawal details"
            requiresPassword={true}
          />
        </>
      )}
    </div>
  );
}

interface TransactionRequestData {
  trc20: string;
  walletAddress: string;
  amount: number;
  transactionPassword?: string;
}

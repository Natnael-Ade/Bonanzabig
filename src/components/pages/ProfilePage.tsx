import { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '../ui/card';
import { Button } from '../ui/button';
import { LogOut, Wallet, User, CreditCard } from 'lucide-react';
import { useToast } from '../../hooks/use-toast';
import EnhancedTransactionModal from '../EnhancedTransactionModal';
import { createWithdrawalRequest, createRechargeRequest, verifyTransactionPassword } from '../../services/transactionService';

interface ProfilePageProps {
  user: any;
  userData: any;
  onLogout: () => void;
}

export default function ProfilePage({ user, userData, onLogout }: ProfilePageProps) {
  const [rechargeOpen, setRechargeOpen] = useState(false);
  const [withdrawalOpen, setWithdrawalOpen] = useState(false);
  const [balance, setBalance] = useState(0);
  const { toast } = useToast();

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

  const handleWithdrawalRequest = async (data: { 
    trc20: string; 
    walletAddress: string; 
    amount: number;
    transactionPassword?: string;
  }) => {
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
      <div className="text-center text-white mb-6">
        <h1 className="text-3xl font-bold mb-2">Profile</h1>
      </div>

      {/* User Info Card */}
      <Card className="bg-green-500/10 backdrop-blur-lg border-white/20 rounded-2xl">
        <CardHeader className="pb-3">
          <CardTitle className="text-white flex items-center">
            <User className="w-5 h-5 mr-2" />
            User Information
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex items-center space-x-4 mb-4">
            <div className="w-16 h-16 bg-white/20 rounded-full flex items-center justify-center">
              <User className="w-8 h-8 text-white" />
            </div>
            <div>
              <p className="text-white font-semibold text-lg">{userData?.full_name || user?.user_metadata?.full_name || 'User'}</p>
              <p className="text-white/80 text-sm">ID: {user?.id?.slice(0, 8)}</p>
              <p className="text-white/80 text-sm">{user?.email}</p>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Transaction Options */}
      <div className="grid grid-cols-1 gap-4">
        <Card className="bg-green-500/10 backdrop-blur-lg border-white/20 rounded-2xl">
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div className="flex items-center">
                <CreditCard className="w-5 h-5 mr-2 text-white" />
                <p className="text-white font-medium">Transactions</p>
              </div>
            </div>
            
            <div className="mt-4 space-y-3">
              <Button 
                onClick={() => setWithdrawalOpen(true)}
                className="w-full bg-white/20 hover:bg-white/30 text-white justify-start text-lg h-12 rounded-lg"
              >
                Request Withdrawal
              </Button>
              
              <Button 
                onClick={() => setRechargeOpen(true)}
                className="w-full bg-white/20 hover:bg-white/30 text-white justify-start text-lg h-12 rounded-lg"
              >
                Recharge Account
              </Button>
            </div>
          </CardContent>
        </Card>

        <Card className="bg-green-500/10 backdrop-blur-lg border-white/20 rounded-2xl">
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div className="flex items-center">
                <Wallet className="w-5 h-5 mr-2 text-white" />
                <p className="text-white font-medium">Wallet</p>
              </div>
              <p className="text-white text-xl font-bold">${balance.toFixed(2)}</p>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Logout Button */}
      <Button 
        onClick={onLogout}
        variant="destructive"
        className="w-full justify-center text-lg h-12 rounded-lg"
      >
        <LogOut className="w-5 h-5 mr-2" />
        Logout
      </Button>

      {/* Recharge Modal */}
      <EnhancedTransactionModal
        open={rechargeOpen}
        onClose={() => setRechargeOpen(false)}
        onConfirm={handleRechargeRequest}
        title="Recharge Account"
        description="Enter your TRC20 wallet details for recharge"
        requiresPassword={false}
      />

      {/* Withdrawal Modal */}
      <EnhancedTransactionModal
        open={withdrawalOpen}
        onClose={() => setWithdrawalOpen(false)}
        onConfirm={handleWithdrawalRequest}
        title="Withdrawal Request"
        description="Enter your TRC20 wallet details for withdrawal"
        requiresPassword={true}
      />
    </div>
  );
}
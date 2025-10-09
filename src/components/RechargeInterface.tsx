import { useState, useEffect } from 'react';
import { Card, CardContent } from './ui/card';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { Headphones } from 'lucide-react';
import { useToast } from '../hooks/use-toast';

interface RechargeInterfaceProps {
  onClose: () => void;
  onSupportClick: () => void;
  onRechargeSubmit: (amount: number) => Promise<boolean>;
}

export default function RechargeInterface({ 
  onClose, 
  onSupportClick,
  onRechargeSubmit 
}: RechargeInterfaceProps) {
  const [selectedAmount, setSelectedAmount] = useState<number | null>(null);
  const [customAmount, setCustomAmount] = useState<string>('');
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<{ text: string; type: 'success' | 'warning' | 'error' | null } | null>(null);
  const { toast } = useToast();

  const presetAmounts = [100, 200, 500, 1000, 2000, 5000, 10000, 20000];

  const handleAmountSelect = (amount: number) => {
    setSelectedAmount(amount);
    setCustomAmount(amount.toString());
    setMessage(null);
  };

  const handleCustomAmountChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;
    setCustomAmount(value);
    
    // Clear selection if user types a custom amount
    if (value && !presetAmounts.includes(Number(value))) {
      setSelectedAmount(null);
    }
    
    // Clear any existing messages
    setMessage(null);
  };

  const handleSubmit = async () => {
    const amount = parseFloat(customAmount);
    
    if (!amount || amount <= 0) {
      setMessage({
        text: 'Please select a pre-set amount or enter a custom deposit amount.',
        type: 'warning'
      });
      return;
    }

    setLoading(true);
    try {
      const success = await onRechargeSubmit(amount);
      if (success) {
        setMessage({
          text: `Request submitted for review! You are depositing ${amount.toLocaleString()} USDT via the Tron network.`,
          type: 'success'
        });
        // Reset form after successful submission
        setSelectedAmount(null);
        setCustomAmount('');
      }
    } catch (error: any) {
      setMessage({
        text: error.message || 'Failed to submit recharge request',
        type: 'error'
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="w-full max-w-lg">
        <Card className="bg-green-900/80 text-white rounded-xl p-6 md:p-8 backdrop-blur-sm shadow-lg shadow-green-500/30 border border-white/20">
          {/* Header */}
          <div className="flex justify-between items-center mb-6">
            <h1 className="text-2xl font-bold text-white">Recharge</h1>
            <Button 
              variant="ghost" 
              size="icon"
              onClick={onSupportClick}
              className="text-gray-300 hover:text-green-400"
            >
              <Headphones className="h-6 w-6" />
            </Button>
          </div>

          {/* Network Info */}
          <div className="bg-white/10 p-3 rounded-lg flex justify-between items-center mb-6 border border-green-600/50">
            <div className="flex flex-col">
              <span className="text-xs font-medium text-gray-300">Mainnet Selection</span>
              <span className="text-lg font-semibold text-white">Tron <span className="text-green-400">USDT-TRC20</span></span>
            </div>
            <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" className="text-green-400">
              <path d="m9 18 6-6-6-6" />
            </svg>
          </div>

          {/* Pre-set Amount Selection Grid */}
          <div className="mb-6">
            <label className="block text-sm font-medium text-white mb-2">Select Deposit Amount (USDT)</label>
            <div className="grid grid-cols-3 gap-3">
              {presetAmounts.map((amount) => (
                <Button
                  key={amount}
                  onClick={() => handleAmountSelect(amount)}
                  className={`py-3 border rounded-lg text-white font-semibold transition-all duration-200 ${
                    selectedAmount === amount
                      ? 'bg-emerald-600 border-emerald-600 shadow-lg shadow-emerald-500/30 transform scale-105'
                      : 'bg-white/10 border-white/20 hover:bg-green-700/50'
                  }`}
                >
                  {amount.toLocaleString()}
                </Button>
              ))}
            </div>
          </div>

          {/* Custom Deposit Input */}
          <div className="mb-8">
            <label htmlFor="deposit-input" className="block text-sm font-medium text-white mb-2">Deposit amount (USDT)</label>
            <Input
              id="deposit-input"
              type="number"
              value={customAmount}
              onChange={handleCustomAmountChange}
              placeholder="Enter custom amount..."
              className="w-full px-4 py-3 border border-white/20 rounded-lg bg-black/10 text-white placeholder-gray-400 focus:ring-green-500 focus:border-green-500 transition duration-150"
              min="1"
            />
          </div>

          {/* Message Box */}
          {message && (
            <div className={`px-4 py-3 rounded relative mb-4 ${
              message.type === 'success' 
                ? 'bg-green-100 border-green-400 text-green-700' 
                : message.type === 'warning' 
                  ? 'bg-yellow-100 border-yellow-400 text-yellow-700'
                  : 'bg-red-100 border-red-400 text-red-700'
            }`}>
              <span className="block sm:inline">{message.text}</span>
            </div>
          )}

          {/* Submit Button */}
          <Button
            onClick={handleSubmit}
            disabled={loading}
            className="w-full py-3 bg-green-600 text-white font-bold text-lg rounded-xl shadow-lg shadow-green-500/50 hover:bg-green-700 transition duration-300 ease-in-out transform hover:scale-[1.01] focus:outline-none focus:ring-4 focus:ring-green-500/50 disabled:opacity-50"
          >
            {loading ? 'Processing...' : 'Submit for review'}
          </Button>
        </Card>
      </div>
    </div>
  );
}
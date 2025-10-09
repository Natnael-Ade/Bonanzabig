import React, { useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from './ui/dialog';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { Label } from './ui/label';
import { supabase } from '../App';
import { useToast } from '../hooks/use-toast';

interface TransactionPasswordModalProps {
  open: boolean;
  onClose: () => void;
  onConfirm: (transactionPassword: string) => Promise<boolean>;
  title?: string;
  description?: string;
}

export default function TransactionPasswordModal({
  open,
  onClose,
  onConfirm,
  title = 'Confirm Transaction',
  description = 'Enter your transaction password to proceed'
}: TransactionPasswordModalProps) {
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const { toast } = useToast();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      const isValid = await onConfirm(password);
      if (isValid) {
        onClose();
        setPassword('');
      } else {
        toast({
          title: 'Invalid Password',
          description: 'The transaction password you entered is incorrect.',
          variant: 'destructive'
        });
      }
    } catch (error: any) {
      toast({
        title: 'Error',
        description: error.message || 'Failed to verify transaction password',
        variant: 'destructive'
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={(isOpen) => {
      if (!isOpen) {
        onClose();
        setPassword('');
      }
    }}>
      <DialogContent className="bg-gradient-to-br from-green-400 via-green-500 to-green-600 border-white/20 rounded-2xl">
        <DialogHeader>
          <DialogTitle className="text-white">{title}</DialogTitle>
          <p className="text-white/80">{description}</p>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4 mt-4">
          <div className="space-y-2">
            <Label htmlFor="transactionPassword" className="text-white">Transaction Password</Label>
            <Input
              id="transactionPassword"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="bg-white/10 border-white/20 text-white placeholder:text-white/50 rounded-lg"
              placeholder="Enter your transaction password"
              required
              autoFocus
            />
          </div>
          <div className="flex gap-3">
            <Button
              type="button"
              onClick={onClose}
              variant="outline"
              className="flex-1 bg-transparent hover:bg-white/10 text-white border-white/30 rounded-lg"
              disabled={loading}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              className="flex-1 bg-white/20 hover:bg-white/30 text-white rounded-lg"
              disabled={loading}
            >
              {loading ? 'Verifying...' : 'Confirm'}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}

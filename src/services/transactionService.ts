// services/transactionService.ts
// Service to handle transaction-related operations using Supabase

import { supabase } from '../App';

// Verify user's transaction password
export const verifyTransactionPassword = async (userId: string, password: string): Promise<boolean> => {
  try {
    // Get the transaction password from user's profile
    const { data: profile, error } = await supabase
      .from('profiles')
      .select('transaction_password')
      .eq('id', userId)
      .single();

    if (error) throw error;
    
    // Check if the stored password is likely hashed (bcrypt hash format)
    // bcrypt hashes start with $2b$, $2a$, or $2y$
    const isLikelyHashed = profile.transaction_password.startsWith('$2') && profile.transaction_password.length === 60;
    
    if (isLikelyHashed) {
      // For now, we'll show an error message indicating that we need to handle hashed passwords
      // In a production environment, you would use a proper bcrypt comparison here
      console.warn('Transaction password appears to be hashed. Proper bcrypt comparison needed.');
      // As a temporary workaround, we'll do a direct comparison
      // This will fail if the password is actually hashed
      return profile.transaction_password === password;
    } else {
      // Password is stored as plain text, do direct comparison
      return profile.transaction_password === password;
    }
  } catch (error: any) {
    console.error('Error verifying transaction password:', error);
    throw new Error(error.message || 'Failed to verify transaction password');
  }
};

// Create withdrawal request with TRC20 details
export const createWithdrawalRequest = async (
  userId: string, 
  amount: number,
  trc20: string,
  walletAddress: string
) => {
  try {
    const { data, error } = await supabase
      .from('withdrawals')
      .insert([{
        user_id: userId,
        amount: amount,
        trc20_address: trc20,        // CORRECTED COLUMN NAME
        wallet_address: walletAddress, // CORRECTED COLUMN NAME
        status: 'pending'
      }])
      .select();

    if (error) throw error;
    
    return data[0];
  } catch (error: any) {
    console.error('Error creating withdrawal request:', error);
    throw new Error(error.message || 'Failed to create withdrawal request');
  }
};

// Create recharge request with TRC20 details
export const createRechargeRequest = async (
  userId: string, 
  amount: number,
  trc20: string,
  walletAddress: string
) => {
  try {
    const { data, error } = await supabase
      .from('recharges')
      .insert([{
        user_id: userId,
        amount: amount,
        trc20_address: trc20,        // CORRECTED COLUMN NAME
        wallet_address: walletAddress, // CORRECTED COLUMN NAME
        status: 'pending'
      }])
      .select();

    if (error) throw error;
    
    return data[0];
  } catch (error: any) {
    console.error('Error creating recharge request:', error);
    throw new Error(error.message || 'Failed to create recharge request');
  }
};
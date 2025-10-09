// services/orderService.ts
// Service to handle order-related API calls using Supabase

import { supabase } from '../App';

interface OrderData {
  numberOfOrders: number;
  totalOrdersRequired: number;
  orderAmount: number;
  balance: number;
  commission: number;
  status: string;
  message: string;
}

// Get order completion data
export const getOrderCompletionData = async (userId: string): Promise<OrderData> => {
  try {
    // Get the number of orders for this user
    const { data: orders, error: ordersError } = await supabase
      .from('orders')
      .select('*', { count: 'exact' })
      .eq('user_id', userId);

    if (ordersError) throw ordersError;

    // Get user balance
    const { data: balanceData, error: balanceError } = await supabase
      .from('user_balance')
      .select('balance')
      .eq('user_id', userId)
      .single();

    if (balanceError && balanceError.code !== 'PGRST116') {
      throw balanceError;
    }

    // Calculate order statistics
    const numberOfOrders = orders?.length || 0;
    const totalOrdersRequired = 40; // Fixed requirement
    const orderAmount = 100; // Fixed amount per order
    const balance = balanceData?.balance || 0;
    const commissionRate = 0.06; // 0.06% commission
    const commission = balance * commissionRate;
    const status = numberOfOrders >= totalOrdersRequired ? 'Finished' : 'Unfinished';
    
    // Generate appropriate message
    let message = '';
    if (status === 'Finished') {
      message = 'Congratulations! You have completed all required orders.';
    } else {
      const remainingOrders = totalOrdersRequired - numberOfOrders;
      message = `Complete ${remainingOrders} more orders to finish.`;
    }

    return {
      numberOfOrders,
      totalOrdersRequired,
      orderAmount,
      balance,
      commission,
      status,
      message
    };
  } catch (error: any) {
    console.error('Error fetching order completion data:', error);
    throw new Error(error.message || 'Failed to load order data');
  }
};

// Get user balance
export const getUserBalance = async (userId: string): Promise<number> => {
  try {
    const { data, error } = await supabase
      .from('user_balance')
      .select('balance')
      .eq('user_id', userId)
      .single();

    if (error) {
      if (error.code === 'PGRST116') {
        // No balance record found, return 0
        return 0;
      }
      throw error;
    }

    return data?.balance || 0;
  } catch (error: any) {
    console.error('Error fetching user balance:', error);
    throw new Error(error.message || 'Failed to load balance data');
  }
};

// Get user orders
export const getUserOrders = async (userId: string, page: number = 1, limit: number = 10) => {
  try {
    const from = (page - 1) * limit;
    const to = from + limit - 1;

    const { data, error, count } = await supabase
      .from('orders')
      .select('*', { count: 'exact' })
      .eq('user_id', userId)
      .range(from, to)
      .order('created_at', { ascending: false });

    if (error) throw error;

    return {
      orders: data || [],
      count: count || 0,
      page,
      totalPages: count ? Math.ceil(count / limit) : 0
    };
  } catch (error: any) {
    console.error('Error fetching user orders:', error);
    throw new Error(error.message || 'Failed to load orders');
  }
};

// Get user order progress (fallback to counting orders if table doesn't exist)
export const getUserOrderProgress = async (userId: string) => {
  try {
    // Try to get existing progress record
    const { data, error } = await supabase
      .from('order_progress')
      .select('*')
      .eq('user_id', userId)
      .single();

    if (error && error.code !== 'PGRST116') {
      throw error;
    }

    // If no record exists or table doesn't exist, fallback to counting orders
    if (!data) {
      // Count user's completed orders
      const { count, error: countError } = await supabase
        .from('orders')
        .select('*', { count: 'exact', head: true })
        .eq('user_id', userId)
        .eq('status', 'completed');

      if (countError) throw countError;

      // Return progress object with default values
      return {
        orders_remaining: 40 - (count || 0),
        total_orders: 40
      };
    }

    return data;
  } catch (error: any) {
    console.error('Error fetching user order progress:', error);
    
    // Fallback to counting orders if anything fails
    try {
      const { count, error: countError } = await supabase
        .from('orders')
        .select('*', { count: 'exact', head: true })
        .eq('user_id', userId)
        .eq('status', 'completed');

      if (countError) throw countError;

      return {
        orders_remaining: 40 - (count || 0),
        total_orders: 40
      };
    } catch (fallbackError) {
      console.error('Fallback error:', fallbackError);
      // Return default values if everything fails
      return {
        orders_remaining: 40,
        total_orders: 40
      };
    }
  }
};

// Update user order progress (fallback if table doesn't exist)
export const updateUserOrderProgress = async (userId: string, ordersRemaining: number) => {
  try {
    // Check if progress record exists
    const { data: existingProgress, error: fetchError } = await supabase
      .from('order_progress')
      .select('*')
      .eq('user_id', userId)
      .single();

    if (fetchError && fetchError.code !== 'PGRST116') {
      throw fetchError;
    }

    if (existingProgress) {
      // Update existing record
      const { data, error } = await supabase
        .from('order_progress')
        .update({ orders_remaining: ordersRemaining })
        .eq('user_id', userId)
        .select()
        .single();

      if (error) throw error;
      return data;
    } else {
      // Create new record
      const { data, error } = await supabase
        .from('order_progress')
        .insert([
          {
            user_id: userId,
            orders_remaining: ordersRemaining,
            total_orders: 40
          }
        ])
        .select()
        .single();

      if (error) throw error;
      return data;
    }
  } catch (error: any) {
    console.error('Error updating user order progress:', error);
    // Silently fail if table doesn't exist
    return null;
  }
};

// Reset user order progress (fallback if table doesn't exist)
export const resetUserOrderProgress = async (userId: string) => {
  try {
    // Check if progress record exists
    const { data: existingProgress, error: fetchError } = await supabase
      .from('order_progress')
      .select('*')
      .eq('user_id', userId)
      .single();

    if (fetchError && fetchError.code !== 'PGRST116') {
      throw fetchError;
    }

    if (existingProgress) {
      // Update existing record to reset
      const { data, error } = await supabase
        .from('order_progress')
        .update({ orders_remaining: 40 })
        .eq('user_id', userId)
        .select()
        .single();

      if (error) throw error;
      return data;
    } else {
      // Create new record with default values
      const { data, error } = await supabase
        .from('order_progress')
        .insert([
          {
            user_id: userId,
            orders_remaining: 40,
            total_orders: 40
          }
        ])
        .select()
        .single();

      if (error) throw error;
      return data;
    }
  } catch (error: any) {
    console.error('Error resetting user order progress:', error);
    // Silently fail if table doesn't exist
    return null;
  }
};
// EnhancedTransactionModal.tsx
import { useState, useEffect } from "react";

interface EnhancedTransactionModalProps {
  open: boolean;
  onClose: () => void;
  onConfirm: (data: { trc20: string; walletAddress: string; amount: number; transactionPassword?: string }) => Promise<boolean>;
  title: string;
  description: string;
  requiresPassword?: boolean;
  loading?: boolean;
}

export default function EnhancedTransactionModal({
  open,
  onClose,
  onConfirm,
  title,
  description,
  requiresPassword = false,
  loading = false
}: EnhancedTransactionModalProps) {
  const [trc20, setTrc20] = useState("");
  const [walletAddress, setWalletAddress] = useState("");
  const [amount, setAmount] = useState("");
  const [password, setPassword] = useState("");
  const [errors, setErrors] = useState<{ [key: string]: string }>({});

  useEffect(() => {
    if (!open) {
      // Reset form when modal closes
      setTrc20("");
      setWalletAddress("");
      setAmount("");
      setPassword("");
      setErrors({});
    }
  }, [open]);

  const validateForm = () => {
    const newErrors: { [key: string]: string } = {};

    if (!trc20.trim()) {
      newErrors.trc20 = "TRC20 address is required";
    }

    if (!walletAddress.trim()) {
      newErrors.walletAddress = "Wallet address is required";
    }

    if (!amount.trim()) {
      newErrors.amount = "Amount is required";
    } else if (parseFloat(amount) <= 0) {
      newErrors.amount = "Amount must be greater than 0";
    }

    if (requiresPassword && !password.trim()) {
      newErrors.password = "Password is required";
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!validateForm()) {
      return;
    }

    const data: { trc20: string; walletAddress: string; amount: number; transactionPassword?: string } = {
      trc20: trc20.trim(),
      walletAddress: walletAddress.trim(),
      amount: parseFloat(amount)
    };

    // Include transaction password if required
    if (requiresPassword) {
      data.transactionPassword = password;
    }

    const success = await onConfirm(data);

    if (success) {
      onClose();
    }
  };

  if (!open) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-green-500/10 backdrop-blur-lg border border-white/20 rounded-2xl shadow-xl w-full max-w-md">
        {/* Header */}
        <div className="p-6 border-b border-white/20">
          <h2 className="text-xl font-bold text-white">{title}</h2>
          <p className="text-white/80 mt-1">{description}</p>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="p-6">
          {/* TRC20 Address */}
          <div className="mb-4">
            <label className="block text-sm font-medium text-white mb-2">
              TRC20 Address
            </label>
            <input
              type="text"
              value={trc20}
              onChange={(e) => setTrc20(e.target.value)}
              className={`w-full px-3 py-2 bg-white/10 border rounded-lg focus:outline-none focus:ring-2 focus:ring-white/30 text-white placeholder:text-white/50 ${
                errors.trc20 ? "border-red-500" : "border-white/20"
              }`}
              placeholder="Enter TRC20 address"
              disabled={loading}
            />
            {errors.trc20 && (
              <p className="text-red-500 text-sm mt-1">{errors.trc20}</p>
            )}
          </div>

          {/* Wallet Address */}
          <div className="mb-4">
            <label className="block text-sm font-medium text-white mb-2">
              Wallet Address
            </label>
            <input
              type="text"
              value={walletAddress}
              onChange={(e) => setWalletAddress(e.target.value)}
              className={`w-full px-3 py-2 bg-white/10 border rounded-lg focus:outline-none focus:ring-2 focus:ring-white/30 text-white placeholder:text-white/50 ${
                errors.walletAddress ? "border-red-500" : "border-white/20"
              }`}
              placeholder="Enter wallet address"
              disabled={loading}
            />
            {errors.walletAddress && (
              <p className="text-red-500 text-sm mt-1">{errors.walletAddress}</p>
            )}
          </div>

          {/* Amount */}
          <div className="mb-4">
            <label className="block text-sm font-medium text-white mb-2">
              Amount ($)
            </label>
            <input
              type="number"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              className={`w-full px-3 py-2 bg-white/10 border rounded-lg focus:outline-none focus:ring-2 focus:ring-white/30 text-white placeholder:text-white/50 ${
                errors.amount ? "border-red-500" : "border-white/20"
              }`}
              placeholder="Enter amount"
              min="0"
              step="0.01"
              disabled={loading}
            />
            {errors.amount && (
              <p className="text-red-500 text-sm mt-1">{errors.amount}</p>
            )}
          </div>

          {/* Password (if required) */}
          {requiresPassword && (
            <div className="mb-6">
              <label className="block text-sm font-medium text-white mb-2">
                Transaction Password
              </label>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className={`w-full px-3 py-2 bg-white/10 border rounded-lg focus:outline-none focus:ring-2 focus:ring-white/30 text-white placeholder:text-white/50 ${
                  errors.password ? "border-red-500" : "border-white/20"
                }`}
                placeholder="Enter your transaction password"
                disabled={loading}
              />
              {errors.password && (
                <p className="text-red-500 text-sm mt-1">{errors.password}</p>
              )}
            </div>
          )}

          {/* Buttons */}
          <div className="flex gap-3">
            <button
              type="button"
              onClick={onClose}
              disabled={loading}
              className="flex-1 py-3 px-4 bg-transparent hover:bg-white/10 text-white border border-white/30 rounded-lg font-medium transition-colors disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading}
              className="flex-1 py-3 px-4 bg-white/20 hover:bg-white/30 text-white rounded-lg font-medium transition-colors disabled:opacity-50 flex items-center justify-center"
            >
              {loading ? (
                <>
                  <svg className="animate-spin -ml-1 mr-2 h-4 w-4 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                  </svg>
                  Processing...
                </>
              ) : (
                "Confirm"
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
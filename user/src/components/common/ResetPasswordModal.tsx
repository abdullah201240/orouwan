"use client";

import { useState, useEffect } from "react";
import { X, Lock, Eye, EyeOff, CheckCircle, AlertCircle } from "lucide-react";
import { resetPassword, validateResetToken } from "@/services/user.service";
import { useRouter } from "next/navigation";

interface ResetPasswordModalProps {
  isOpen: boolean;
  onClose: () => void;
  token: string;
}

export default function ResetPasswordModal({
  isOpen,
  onClose,
  token,
}: ResetPasswordModalProps) {
  const router = useRouter();
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);
  const [isValidating, setIsValidating] = useState(true);
  const [isTokenValid, setIsTokenValid] = useState(false);

  const handleClose = () => {
    setNewPassword("");
    setConfirmPassword("");
    setError("");
    setSuccess(false);
    onClose();
  };

  const validateToken = async () => {
    setIsValidating(true);
    try {
      const result = await validateResetToken(token);
      setIsTokenValid(result.valid);
      if (!result.valid) {
        setError(result.error?.message || "Invalid or expired token");
      }
    } catch {
      setError("Failed to validate reset token");
      setIsTokenValid(false);
    } finally {
      setIsValidating(false);
    }
  };

  useEffect(() => {
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === "Escape") handleClose();
    };

    if (isOpen) {
      document.addEventListener("keydown", handleEscape);
      document.body.style.overflow = "hidden";
    }

    return () => {
      document.removeEventListener("keydown", handleEscape);
      document.body.style.overflow = "unset";
    };
  }, [isOpen, onClose]);

  useEffect(() => {
    if (isOpen && token) {
      validateToken();
    }
  }, [isOpen, token]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setError("");

    if (newPassword !== confirmPassword) {
      setError("Passwords do not match");
      setIsLoading(false);
      return;
    }

    if (newPassword.length < 6) {
      setError("Password must be at least 6 characters");
      setIsLoading(false);
      return;
    }

    try {
      const result = await resetPassword(token, newPassword, confirmPassword);

      if (result.error) {
        setError(result.error.message);
        return;
      }

      setSuccess(true);
    } catch {
      setError("An unexpected error occurred");
    } finally {
      setIsLoading(false);
    }
  };

  const handleBackToLogin = () => {
    handleClose();
    router.push("/login");
  };

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center"
      onClick={(e) => {
        if (e.target === e.currentTarget) handleClose();
      }}
    >
      <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" />

      <div className="relative bg-white w-full max-w-md mx-4 rounded-sm shadow-xl animate-in fade-in zoom-in duration-200">
        <button
          onClick={handleClose}
          className="absolute top-4 right-4 p-1 hover:bg-gray-100 rounded transition-colors"
        >
          <X size={20} strokeWidth={1.5} className="text-gray-600" />
        </button>

        <div className="p-6">
          {isValidating ? (
            <div className="text-center py-8">
              <p className="text-sm text-gray-600">Validating reset link...</p>
            </div>
          ) : !isTokenValid ? (
            <div className="text-center py-4">
              <AlertCircle
                size={64}
                className="mx-auto text-red-600 mb-4"
                strokeWidth={1.5}
              />
              <h2 className="text-lg font-semibold text-black mb-2">
                Invalid Link
              </h2>
              <p className="text-sm text-gray-600 mb-6">{error}</p>
              <button
                onClick={handleBackToLogin}
                className="w-full bg-primary text-white h-14 text-xs font-bold tracking-[0.2em] uppercase hover:bg-primary/90 transition-all active:scale-[0.98]"
              >
                Back to Login
              </button>
            </div>
          ) : !success ? (
            <>
              <div className="mb-6">
                <h2 className="text-lg font-semibold text-black mb-1">
                  Reset Password
                </h2>
                <p className="text-sm text-gray-600">
                  Enter your new password below.
                </p>
              </div>

              {error && (
                <div className="mb-4 p-3 bg-red-50 border border-red-200 text-red-600 text-sm rounded flex items-center gap-2">
                  <AlertCircle size={16} />
                  <span>{error}</span>
                </div>
              )}

              <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                  <label className="block text-xs font-semibold mb-2 text-zinc-700">
                    New Password
                  </label>
                  <div className="relative">
                    <input
                      type={showNewPassword ? "text" : "password"}
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      required
                      className="w-full px-4 py-3.5 border border-zinc-200 text-sm focus:outline-none focus:border-black transition-colors bg-white pl-11 pr-11"
                      placeholder="Enter new password"
                    />
                    <Lock
                      size={18}
                      className="absolute left-4 top-1/2 -translate-y-1/2 text-zinc-400"
                    />
                    <button
                      type="button"
                      onClick={() => setShowNewPassword(!showNewPassword)}
                      className="absolute right-4 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-black transition-colors"
                      aria-label={
                        showNewPassword ? "Hide password" : "Show password"
                      }
                    >
                      {showNewPassword ? (
                        <EyeOff size={18} />
                      ) : (
                        <Eye size={18} />
                      )}
                    </button>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold mb-2 text-zinc-700">
                    Confirm Password
                  </label>
                  <div className="relative">
                    <input
                      type={showConfirmPassword ? "text" : "password"}
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      required
                      className="w-full px-4 py-3.5 border border-zinc-200 text-sm focus:outline-none focus:border-black transition-colors bg-white pl-11 pr-11"
                      placeholder="Confirm new password"
                    />
                    <Lock
                      size={18}
                      className="absolute left-4 top-1/2 -translate-y-1/2 text-zinc-400"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        setShowConfirmPassword(!showConfirmPassword)
                      }
                      className="absolute right-4 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-black transition-colors"
                      aria-label={
                        showConfirmPassword ? "Hide password" : "Show password"
                      }
                    >
                      {showConfirmPassword ? (
                        <EyeOff size={18} />
                      ) : (
                        <Eye size={18} />
                      )}
                    </button>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={isLoading}
                  className="w-full bg-primary text-white h-14 text-xs font-bold tracking-[0.2em] uppercase hover:bg-primary/90 transition-all active:scale-[0.98] disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {isLoading ? "Resetting..." : "Reset Password"}
                </button>
              </form>
            </>
          ) : (
            <div className="text-center py-4">
              <CheckCircle
                size={64}
                className="mx-auto text-green-600 mb-4"
                strokeWidth={1.5}
              />
              <h2 className="text-lg font-semibold text-black mb-2">
                Password Reset Successful
              </h2>
              <p className="text-sm text-gray-600 mb-6">
                Your password has been reset successfully. You can now login
                with your new password.
              </p>
              <button
                onClick={handleBackToLogin}
                className="w-full bg-primary text-white h-14 text-xs font-bold tracking-[0.2em] uppercase hover:bg-primary/90 transition-all active:scale-[0.98]"
              >
                Go to Login
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

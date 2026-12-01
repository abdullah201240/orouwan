"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import {
  Package,
  MapPin,
  Settings,
  LogOut,
  Mail,
  Edit2,
  ChevronRight,
  ShoppingBag,
  Clock,
  Truck,
  CheckCircle,
  XCircle,
  Copy,
  Eye,
  EyeOff,
  AlertCircle,
  Calendar,
  ShieldAlert,
  Plus,
  Trash2,
  Lock,
  Loader2,
} from "lucide-react";
import { useSession, signOut, authClient } from "@/lib/auth-client";
import { getUserOrders, type OrderResponse } from "@/services/order.service";
import { changePassword } from "@/services/user.service";
import {
  getUserAddresses,
  createAddress,
  updateAddress,
  deleteAddress,
  setDefaultAddress,
  deleteAccount,
  type UserAddress,
} from "@/services/address.service";
import Price from "@/components/common/Price";

const statusConfig = {
  delivered: {
    color: "text-emerald-700 border-emerald-200 bg-emerald-50/50",
    icon: CheckCircle,
    label: "Delivered",
  },
  processing: {
    color: "text-blue-700 border-blue-200 bg-blue-50/50",
    icon: Clock,
    label: "Processing",
  },
  confirmed: {
    color: "text-teal-700 border-teal-200 bg-teal-50/50",
    icon: Clock,
    label: "Confirmed",
  },
  pending: {
    color: "text-amber-700 border-amber-200 bg-amber-50/50",
    icon: Clock,
    label: "Pending",
  },
  shipped: {
    color: "text-purple-700 border-purple-200 bg-purple-50/50",
    icon: Truck,
    label: "Shipped",
  },
  cancelled: {
    color: "text-red-700 border-red-200 bg-red-50/50",
    icon: XCircle,
    label: "Cancelled",
  },
};

interface SavedAddress extends UserAddress {}

export default function ProfilePage() {
  const router = useRouter();
  const { data: session, isPending } = useSession();
  const [activeTab, setActiveTab] = useState<"orders" | "addresses" | "settings">("orders");
  
  // Profile information editing states
  const [isEditing, setIsEditing] = useState(false);
  const [profileName, setProfileName] = useState("");
  
  // Orders states
  const [orders, setOrders] = useState<OrderResponse[]>([]);
  const [loadingOrders, setLoadingOrders] = useState(true);
  
  // Password change states
  const [passwordData, setPasswordData] = useState({
    currentPassword: "",
    newPassword: "",
    confirmPassword: "",
  });
  const [showPasswords, setShowPasswords] = useState({
    current: false,
    new: false,
    confirm: false,
  });

  // Saved addresses states
  const [addresses, setAddresses] = useState<UserAddress[]>([]);
  const [loadingAddresses, setLoadingAddresses] = useState(false);
  const [isAddressModalOpen, setIsAddressModalOpen] = useState(false);
  const [editingAddress, setEditingAddress] = useState<UserAddress | null>(null);
  const [savingAddress, setSavingAddress] = useState(false);
  const [deletingAccountLoading, setDeletingAccountLoading] = useState(false);

  // General alert states
  const [alertState, setAlertState] = useState<{
    type: "success" | "error" | null;
    message: string;
  }>({ type: null, message: "" });

  // Danger zone state
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleteEmailInput, setDeleteEmailInput] = useState("");

  // Email copy micro-interaction state
  const [copiedEmail, setCopiedEmail] = useState(false);

  const user = session?.user;
  const userName = user?.name || "User";
  const userEmail = user?.email || "";
  const userImage = user?.image;

  // Split name for initials
  const nameParts = userName.split(" ");
  const firstName = nameParts[0] || "";
  const lastName = nameParts.slice(1).join(" ") || "";

  // Initialize editable fields
  useEffect(() => {
    if (session?.user?.name) {
      setProfileName(session.user.name);
    }
  }, [session?.user?.name]);

  // Load orders
  useEffect(() => {
    const fetchOrders = async () => {
      try {
        const { data } = await getUserOrders();
        if (data) {
          setOrders(data.orders);
        }
      } catch {
        showAlert("error", "Failed to fetch order history.");
      } finally {
        setLoadingOrders(false);
      }
    };

    if (session?.user?.id) {
      fetchOrders();
    }
  }, [session?.user?.id]);

  // Load persisted addresses from server
  useEffect(() => {
    if (!session?.user?.id) return;
    const fetchAddresses = async () => {
      setLoadingAddresses(true);
      const { data, error } = await getUserAddresses();
      if (data) {
        setAddresses(data.addresses);
      } else if (error) {
        showAlert("error", error.message || "Failed to load addresses");
      }
      setLoadingAddresses(false);
    };
    fetchAddresses();
  }, [session?.user?.id]);

  function showAlert(type: "success" | "error", message: string) {
    setAlertState({ type, message });
    setTimeout(() => {
      setAlertState({ type: null, message: "" });
    }, 4500);
  }

  const handleLogout = async () => {
    await signOut();
    router.push("/");
  };

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedEmail(true);
    setTimeout(() => setCopiedEmail(false), 2000);
  };

  // Profile Save
  const handleProfileSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!profileName.trim()) {
      showAlert("error", "Name cannot be empty");
      return;
    }
    
    try {
      const { error } = await authClient.updateUser({
        name: profileName,
      });

      if (error) {
        showAlert("error", error.message || "Failed to update profile details.");
      } else {
        setIsEditing(false);
        showAlert("success", "Profile details updated successfully!");
        router.refresh();
      }
    } catch (err) {
      showAlert("error", err instanceof Error ? err.message : "An unexpected error occurred.");
    }
  };

  // Change password submit
  const handlePasswordChange = async (e: React.FormEvent) => {
    e.preventDefault();
    if (passwordData.newPassword !== passwordData.confirmPassword) {
      showAlert("error", "Passwords do not match");
      return;
    }
    if (passwordData.newPassword.length < 8) {
      showAlert("error", "New password must be at least 8 characters long");
      return;
    }

    try {
      const res = await changePassword(passwordData.currentPassword, passwordData.newPassword);
      if (res.error) {
        showAlert("error", res.error.message || "Failed to update password.");
      } else {
        showAlert("success", "Password updated successfully!");
        setPasswordData({
          currentPassword: "",
          newPassword: "",
          confirmPassword: "",
        });
      }
    } catch {
      showAlert("error", "An error occurred while updating the password.");
    }
  };

  const togglePasswordVisibility = (field: "current" | "new" | "confirm") => {
    setShowPasswords((prev) => ({ ...prev, [field]: !prev[field] }));
  };

  const handleDeleteAccount = async () => {
    if (deleteEmailInput !== userEmail) {
      showAlert("error", "Please type your email address correctly to confirm deletion.");
      return;
    }
    setDeletingAccountLoading(true);
    try {
      const result = await deleteAccount();
      if (result.error) {
        showAlert("error", result.error.message);
        setDeletingAccountLoading(false);
        return;
      }
      // Sign out and redirect to home
      await signOut();
      router.push("/");
    } catch {
      showAlert("error", "An unexpected error occurred while deleting your account.");
      setDeletingAccountLoading(false);
    }
  };

  // Address CRUD actions
  const updateAddressesList = (newList: SavedAddress[]) => {
    setAddresses(newList);
    localStorage.setItem("saved_addresses", JSON.stringify(newList));
  };

  const handleAddressSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    const label = (formData.get("label") as string) || "Home";
    const name = formData.get("name") as string;
    const phone = formData.get("phone") as string;
    const addressStr = formData.get("address") as string;
    const isDefaultVal = formData.get("isDefault") === "on";

    if (!name || !phone || !addressStr) {
      showAlert("error", "Please fill in all required fields.");
      return;
    }

    setSavingAddress(true);
    try {
      if (editingAddress) {
        const result = await updateAddress(editingAddress.id, {
          label,
          name,
          phone,
          address: addressStr,
          isDefault: isDefaultVal,
        });
        if (result.error) {
          showAlert("error", result.error.message);
          return;
        }
        if (result.data) {
          setAddresses((prev) =>
            prev.map((a) => (a.id === editingAddress.id ? result.data! : a))
          );
        }
        showAlert("success", "Address updated successfully");
      } else {
        const result = await createAddress({
          label,
          name,
          phone,
          address: addressStr,
          isDefault: isDefaultVal || addresses.length === 0,
        });
        if (result.error) {
          showAlert("error", result.error.message);
          return;
        }
        if (result.data) {
          // If this is default, clear others locally
          const newAddr = result.data;
          setAddresses((prev) => {
            const updated = newAddr.isDefault
              ? prev.map((a) => ({ ...a, isDefault: false }))
              : [...prev];
            return [...updated, newAddr];
          });
        }
        showAlert("success", "Address added successfully");
      }
    } catch {
      showAlert("error", "An error occurred. Please try again.");
    } finally {
      setSavingAddress(false);
      setIsAddressModalOpen(false);
      setEditingAddress(null);
    }
  };

  const handleDeleteAddress = async (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    const result = await deleteAddress(id);
    if (result.error) {
      showAlert("error", result.error.message);
      return;
    }
    setAddresses((prev) => {
      const newList = prev.filter((a) => a.id !== id);
      // If deleted was default, promote the first remaining
      const wasDefault = prev.find((a) => a.id === id)?.isDefault;
      if (wasDefault && newList.length > 0) {
        newList[0] = { ...newList[0], isDefault: true };
      }
      return newList;
    });
    showAlert("success", "Address deleted successfully");
  };

  const handleSetDefaultAddress = async (id: string) => {
    const result = await setDefaultAddress(id);
    if (result.error) {
      showAlert("error", result.error.message);
      return;
    }
    setAddresses((prev) =>
      prev.map((a) => ({ ...a, isDefault: a.id === id }))
    );
    showAlert("success", "Default address updated");
  };

  // Stepper utility mapping
  const getStepIndex = (status: string) => {
    switch (status.toLowerCase()) {
      case "pending":
        return 0;
      case "confirmed":
      case "processing":
        return 1;
      case "shipped":
        return 2;
      case "delivered":
        return 3;
      default:
        return 0;
    }
  };

  const steps = [
    { label: "Placed", desc: "Received" },
    { label: "Confirmed", desc: "Preparing" },
    { label: "Shipped", desc: "In Transit" },
    { label: "Delivered", desc: "Completed" },
  ];

  const tabs = [
    { id: "orders" as const, label: "My Orders", icon: Package },
    { id: "addresses" as const, label: "Saved Addresses", icon: MapPin },
    { id: "settings" as const, label: "Settings & Security", icon: Settings },
  ];

  // Show loading spinner
  if (isPending) {
    return (
      <div className="min-h-[70vh] flex items-center justify-center bg-zinc-50/50 pt-20">
        <div className="flex flex-col items-center gap-3">
          <div className="w-10 h-10 border-2 border-primary border-t-transparent rounded-full animate-spin"></div>
          <p className="text-sm text-zinc-500 font-medium">Loading your profile...</p>
        </div>
      </div>
    );
  }

  // Redirect if not authenticated
  if (!session) {
    router.push("/login");
    return null;
  }

  return (
    <div className="min-h-[85vh] bg-[#fcfcfd]/80 pt-20 md:pt-28 pb-20">
      <div className="max-w-7xl mx-auto px-4 md:px-8">
        
        {/* Page Title Header */}
        <div className="mb-10 text-center md:text-left">
          <span className="inline-flex text-[11px] md:text-xs font-bold tracking-[0.2em] text-primary uppercase bg-primary/10 px-3 py-1 rounded-full">
            Account Dashboard
          </span>
          <h1 className="text-3xl md:text-4xl font-heading font-medium tracking-tight text-zinc-900 mt-3 mb-2">
            Welcome, {userName}
          </h1>
          <p className="text-sm text-zinc-500 max-w-xl">
            Manage your personal profile details, billing addresses, security parameters, and tracking orders.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-[280px_1fr] gap-8 items-start">
          
          {/* Left Column: Glassmorphic Sidebar Card */}
          <div className="space-y-4">
            <div className="bg-white/80 backdrop-blur-md border border-zinc-200/50 shadow-[0_2px_8px_rgba(0,0,0,0.02)] rounded-2xl p-6">
              
              {/* User Avatar Summary Card */}
              <div className="flex flex-col items-center text-center gap-3 pb-6 border-b border-zinc-100">
                {userImage ? (
                  <div className="w-20 h-20 rounded-full overflow-hidden border-2 border-white shadow-sm relative">
                    <Image
                      src={userImage}
                      alt={userName}
                      fill
                      className="object-cover"
                    />
                  </div>
                ) : (
                  <div className="w-20 h-20 bg-linear-to-tr from-primary to-emerald-400 text-white rounded-full flex items-center justify-center text-3xl font-heading font-bold shadow-md shadow-emerald-100/50 select-none">
                    {firstName[0]}
                    {lastName[0]}
                  </div>
                )}
                
                <div className="w-full min-w-0">
                  <h3 className="text-base font-semibold text-zinc-950 truncate font-heading">
                    {userName}
                  </h3>
                  <div 
                    onClick={() => copyToClipboard(userEmail)}
                    className="flex items-center justify-center gap-1.5 mt-1 text-xs text-zinc-500 hover:text-zinc-700 cursor-pointer group/email select-none"
                    title="Click to copy email"
                  >
                    <Mail size={12} className="text-zinc-400" />
                    <span className="truncate max-w-44 text-[11px] font-numbers">{userEmail}</span>
                    {copiedEmail ? (
                      <CheckCircle size={10} className="text-emerald-500 stroke-3" />
                    ) : (
                      <Copy size={10} className="opacity-0 group-hover/email:opacity-100 transition-opacity text-zinc-400" />
                    )}
                  </div>
                  <div className="inline-flex items-center gap-1 mt-4 text-[11px] font-semibold text-zinc-400 bg-zinc-50 border border-zinc-100 px-2 py-0.5 rounded-full select-none">
                    <Calendar size={10} className="text-zinc-400" />
                    <span>Joined {user?.createdAt ? new Date(user.createdAt).getFullYear() : 2026}</span>
                  </div>
                </div>
              </div>

              {/* Navigation Tabs List */}
              <nav className="space-y-1 mt-6">
                {tabs.map((tab) => {
                  const Icon = tab.icon;
                  const isActive = activeTab === tab.id;
                  return (
                    <button
                      key={tab.id}
                      onClick={() => setActiveTab(tab.id)}
                      className={`w-full flex items-center gap-3 px-4 py-3 text-sm font-medium transition-all duration-200 border-l-4 rounded-r-xl group/btn ${
                        isActive
                          ? "bg-primary/4 text-primary border-primary font-semibold"
                          : "text-zinc-600 hover:bg-zinc-50 border-transparent hover:text-zinc-950"
                      }`}
                    >
                      <Icon size={16} className={isActive ? "text-primary" : "text-zinc-400 group-hover/btn:text-zinc-600"} />
                      <span>{tab.label}</span>
                      <ChevronRight 
                        size={14} 
                        className={`ml-auto transition-all ${
                          isActive 
                            ? "translate-x-0.5 text-primary opacity-100" 
                            : "opacity-0 -translate-x-1 group-hover/btn:opacity-100 group-hover/btn:translate-x-0 text-zinc-400"
                        }`} 
                      />
                    </button>
                  );
                })}
              </nav>

              {/* Sign Out Action Button */}
              <button
                onClick={handleLogout}
                className="w-full flex items-center gap-3 px-4 py-3 mt-8 text-sm font-medium text-red-500 hover:bg-red-50/50 border-l-4 border-transparent hover:border-red-400 rounded-r-xl transition-all duration-200 group/logout"
              >
                <LogOut size={16} className="text-red-400 group-hover/logout:text-red-500" />
                <span>Sign Out</span>
              </button>

            </div>
          </div>

          {/* Right Column: Premium Active View Panels */}
          <div className="min-h-125">
            <div className="bg-white/80 backdrop-blur-md border border-zinc-200/50 shadow-[0_4px_16px_rgba(0,0,0,0.015)] rounded-2xl p-6 md:p-8">
              
              {/* Floating Alert Messages */}
              {alertState.type && (
                <div 
                  className={`mb-6 p-4 rounded-xl flex items-start gap-3 border transition-all duration-300 animate-slide-up ${
                    alertState.type === "success"
                      ? "bg-emerald-50/70 border-emerald-150 text-emerald-900"
                      : "bg-red-50/70 border-red-150 text-red-900"
                  }`}
                >
                  <AlertCircle 
                    size={18} 
                    className={`shrink-0 mt-0.5 ${
                      alertState.type === "success" ? "text-emerald-600" : "text-red-600"
                    }`} 
                  />
                  <div className="flex-1 text-xs md:text-sm font-medium">
                    {alertState.message}
                  </div>
                  <button 
                    onClick={() => setAlertState({ type: null, message: "" })}
                    className="text-zinc-400 hover:text-zinc-600 transition-colors"
                  >
                    <XCircle size={16} />
                  </button>
                </div>
              )}

              {/* ────────────────────────────────────────────────────────
                  TAB CONTENT: ORDERS
                  ──────────────────────────────────────────────────────── */}
              {activeTab === "orders" && (
                <div className="space-y-6">
                  <div className="flex items-center justify-between border-b border-zinc-100 pb-5">
                    <div>
                      <h2 className="text-xl font-heading font-medium text-zinc-900">
                        Order History
                      </h2>
                      <p className="text-xs text-zinc-500 mt-1">
                        Track delivery state and details of your previous orders
                      </p>
                    </div>
                    <span className="text-xs bg-zinc-50 border border-zinc-200/50 text-zinc-600 px-3 py-1 rounded-full font-medium">
                      {orders.length} Order{orders.length !== 1 ? 's' : ''}
                    </span>
                  </div>

                  {loadingOrders ? (
                    <div className="flex flex-col items-center justify-center py-20 gap-3">
                      <div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin"></div>
                      <p className="text-xs text-zinc-400 font-medium">Fetching orders...</p>
                    </div>
                  ) : orders.length === 0 ? (
                    <div className="text-center py-20">
                      <div className="w-16 h-16 bg-zinc-50 rounded-full flex items-center justify-center mx-auto mb-4 border border-zinc-100">
                        <ShoppingBag size={24} className="text-zinc-400" />
                      </div>
                      <h3 className="text-sm font-bold tracking-widest uppercase text-zinc-800 mb-2 font-heading">
                        No orders yet
                      </h3>
                      <p className="text-sm text-zinc-500 mb-6 max-w-xs mx-auto">
                        Your transaction history is empty. Start exploring our home products collection!
                      </p>
                      <Link
                        href="/collections/all"
                        className="inline-flex items-center justify-center bg-primary text-white px-8 py-3 rounded-full text-xs font-bold tracking-wider uppercase hover:bg-primary/95 transition-all shadow-md shadow-emerald-100/10 hover:-translate-y-0.5 active:translate-y-0"
                      >
                        Shop Collection
                      </Link>
                    </div>
                  ) : (
                    <div className="space-y-6">
                      {orders.map((order) => {
                        const status = statusConfig[order.status as keyof typeof statusConfig] || statusConfig.pending;
                        const StatusIcon = status.icon;
                        const isCancelled = order.status.toLowerCase() === "cancelled";

                        return (
                          <div
                            key={order.id}
                            className="border border-zinc-200/60 rounded-2xl overflow-hidden hover:border-zinc-300 transition-colors bg-white/50"
                          >
                            {/* Card Top Block */}
                            <div className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-zinc-50/30 border-b border-zinc-100">
                              <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
                                <div>
                                  <p className="text-[11px] font-bold text-zinc-400 uppercase tracking-widest mb-0.5">
                                    Order Number
                                  </p>
                                  <div className="flex items-center gap-1.5">
                                    <span className="text-sm font-semibold text-zinc-900 font-numbers">
                                      {order.orderNumber}
                                    </span>
                                    <button 
                                      onClick={() => copyToClipboard(order.orderNumber)}
                                      className="text-zinc-400 hover:text-zinc-600 transition-colors p-0.5 rounded hover:bg-zinc-150"
                                      title="Copy order number"
                                    >
                                      <Copy size={11} />
                                    </button>
                                  </div>
                                </div>
                                
                                <div>
                                  <p className="text-[11px] font-bold text-zinc-400 uppercase tracking-widest mb-0.5">
                                    Placed Date
                                  </p>
                                  <p className="text-sm font-medium text-zinc-700">
                                    {new Date(order.createdAt).toLocaleDateString("en-US", {
                                      year: "numeric",
                                      month: "short",
                                      day: "numeric",
                                    })}
                                  </p>
                                </div>
                              </div>

                              <div className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full border text-xs font-semibold ${status.color}`}>
                                <StatusIcon size={12} className="stroke-[2.5]" />
                                <span>{status.label}</span>
                              </div>
                            </div>

                            {/* Stepper Timeline Tracker */}
                            <div className="px-5 py-4 border-b border-zinc-100">
                              {!isCancelled ? (
                                <div className="py-2">
                                  <div className="flex items-center justify-between relative">
                                    
                                    {/* Line background */}
                                    <div className="absolute left-0 right-0 top-3.5 -translate-y-1/2 h-0.75 bg-zinc-100 z-0 mx-8 md:mx-14 rounded-full" />
                                    
                                    {/* Colored active path */}
                                    <div 
                                      className="absolute left-0 top-3.5 -translate-y-1/2 h-0.75 bg-primary transition-all duration-500 ease-out z-0 mx-8 md:mx-14 rounded-full"
                                      style={{ width: `${(getStepIndex(order.status) / (steps.length - 1)) * 90}%` }}
                                    />

                                    {steps.map((step, idx) => {
                                      const stepIndex = getStepIndex(order.status);
                                      const isCompleted = idx <= stepIndex;
                                      const isCurrent = idx === stepIndex;
                                      
                                      return (
                                        <div key={idx} className="flex flex-col items-center flex-1 relative z-10 select-none">
                                          <div 
                                            className={`w-7 h-7 rounded-full flex items-center justify-center transition-all ${
                                              isCompleted 
                                                ? "bg-primary text-primary-foreground shadow-sm shadow-emerald-250 ring-4 ring-primary-foreground" 
                                                : "bg-white border-2 border-zinc-200 text-zinc-400"
                                            } ${isCurrent ? "scale-110 animate-pulse!" : ""}`}
                                          >
                                            {isCompleted ? (
                                              <CheckCircle size={13} className="stroke-3" />
                                            ) : (
                                              <span className="text-[11px] font-bold font-numbers">{idx + 1}</span>
                                            )}
                                          </div>
                                          <span className={`text-[11px] font-bold mt-2 tracking-[0.05em] ${isCompleted ? "text-zinc-950" : "text-zinc-400"}`}>
                                            {step.label}
                                          </span>
                                          <span className="text-[10px] text-zinc-400 hidden sm:block mt-0.5 font-medium">
                                            {step.desc}
                                          </span>
                                        </div>
                                      );
                                    })}
                                  </div>
                                </div>
                              ) : (
                                <div className="py-2 px-4 bg-red-50/30 border border-red-100/60 rounded-xl flex items-center gap-3">
                                  <AlertCircle className="text-red-500 shrink-0" size={16} />
                                  <div className="min-w-0">
                                    <p className="text-xs font-bold text-red-950">This order was cancelled</p>
                                    <p className="text-[11px] text-red-700 truncate mt-0.5">
                                      {order.cancelReason ? `Reason: ${order.cancelReason}` : "Order cancellation has been finalized."}
                                    </p>
                                  </div>
                                </div>
                              )}
                            </div>

                            {/* Order Product Images & Summary */}
                            <div className="p-5 flex flex-col md:flex-row md:items-center justify-between gap-5 bg-white/20">
                              <div className="flex items-center gap-3 overflow-x-auto no-scrollbar py-1">
                                {order.items.slice(0, 4).map((item, idx) => (
                                  <div
                                    key={`item-${item.id || idx}`}
                                    className="relative w-14 h-18 bg-zinc-50 border border-zinc-150 rounded-lg overflow-hidden shrink-0 group/img shadow-sm"
                                  >
                                    {item.imageUrl ? (
                                      <Image
                                        src={item.imageUrl}
                                        alt={item.productName}
                                        fill
                                        className="object-cover transition-transform duration-300 group-hover/img:scale-105"
                                        sizes="56px"
                                      />
                                    ) : (
                                      <div className="w-full h-full flex items-center justify-center bg-zinc-100 text-zinc-400">
                                        <ShoppingBag size={14} />
                                      </div>
                                    )}
                                    <span className="absolute top-1 right-1 min-w-4 h-4 bg-primary text-white text-[10px] font-extrabold flex items-center justify-center px-1 leading-none rounded-full border border-white">
                                      {item.quantity}
                                    </span>
                                  </div>
                                ))}
                                {order.items.length > 4 && (
                                  <div className="w-14 h-18 bg-zinc-50 border border-zinc-150 border-dashed rounded-lg flex items-center justify-center shrink-0">
                                    <span className="text-xs font-bold text-zinc-500">
                                      +{order.items.length - 4} More
                                    </span>
                                  </div>
                                )}
                              </div>

                              <div className="flex items-center justify-between md:justify-end gap-6 border-t md:border-t-0 border-zinc-100 pt-4 md:pt-0">
                                <div className="text-left md:text-right">
                                  <p className="text-[11px] text-zinc-400 uppercase tracking-widest mb-0.5">
                                    Total Amount
                                  </p>
                                  <p className="text-base font-bold text-zinc-950 font-numbers">
                                    <Price amount={Number(order.total)} />
                                  </p>
                                </div>
                                <div className="flex gap-2">
                                  <Link
                                    href={`/orders/${order.id}`}
                                    className="inline-flex items-center justify-center gap-1.5 px-4 py-2 bg-primary text-white rounded-full text-xs font-bold tracking-wider uppercase hover:bg-primary/95 transition-all shadow-sm"
                                  >
                                    <span>Details</span>
                                    <ChevronRight size={13} />
                                  </Link>
                                </div>
                              </div>
                            </div>

                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}

                  {/* Saved Addresses Tab */}
                  {activeTab === "addresses" && (
                    <div className="space-y-6">
                      <div className="flex items-center justify-between border-b border-zinc-100 pb-5">
                        <div>
                          <h2 className="text-xl font-heading font-medium text-zinc-900">
                            Saved Addresses
                          </h2>
                          <p className="text-xs text-zinc-500 mt-1">
                            Manage your shipping addresses for a faster checkout experience
                          </p>
                        </div>
                        <button 
                          onClick={() => {
                            setEditingAddress(null);
                            setIsAddressModalOpen(true);
                          }}
                          className="inline-flex items-center gap-1.5 px-4 py-2 bg-primary text-white rounded-full text-xs font-bold tracking-wider uppercase hover:bg-primary/95 transition-all shadow-sm"
                        >
                          <Plus size={14} />
                          <span>Add New</span>
                        </button>
                      </div>

                      {loadingAddresses ? (
                        <div className="flex flex-col items-center justify-center py-20 gap-3">
                          <div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin" />
                          <p className="text-xs text-zinc-400 font-medium">Loading addresses...</p>
                        </div>
                      ) : (
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                          {addresses.map((address) => (
                            <div 
                              key={address.id}
                              onClick={() => !address.isDefault && handleSetDefaultAddress(address.id)}
                              className={`border rounded-2xl p-5 relative cursor-pointer transition-all flex flex-col justify-between min-h-45 group/addr ${
                                address.isDefault 
                                  ? "bg-zinc-50/50 border-primary ring-2 ring-primary/10"
                                  : "bg-white border-zinc-200 hover:border-zinc-300"
                              }`}
                            >
                              <div>
                                <div className="flex items-center justify-between gap-4 mb-3">
                                  <span className="text-xs font-bold uppercase tracking-wider text-zinc-800 bg-zinc-100 px-2 py-0.5 rounded">
                                    {address.label}
                                  </span>
                                  {address.isDefault && (
                                    <span className="text-[11px] font-bold text-primary bg-primary/10 border border-primary/20 px-2.5 py-0.5 rounded-full uppercase tracking-wider select-none">
                                      Default
                                    </span>
                                  )}
                                </div>

                                <div className="space-y-1 text-xs text-zinc-600 font-medium">
                                  <p className="font-bold text-sm text-zinc-900 font-heading mb-1.5">{address.name}</p>
                                  <p>{address.address}</p>
                                  {address.apartment && <p>{address.apartment}</p>}
                                  <p className="text-zinc-500 font-semibold font-numbers pt-1">{address.phone}</p>
                                </div>
                              </div>

                              <div className="flex gap-2 mt-5 pt-3 border-t border-zinc-100">
                                <button 
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    setEditingAddress(address);
                                    setIsAddressModalOpen(true);
                                  }}
                                  className="flex-1 inline-flex items-center justify-center gap-1 py-1.5 border border-zinc-200 rounded-lg text-xs font-bold text-zinc-700 hover:bg-zinc-50 hover:text-zinc-950 transition-colors"
                                >
                                  <Edit2 size={11} />
                                  <span>Edit</span>
                                </button>
                                
                                <button 
                                  onClick={(e) => handleDeleteAddress(address.id, e)}
                                  className="inline-flex items-center justify-center p-1.5 border border-red-100 bg-red-50/60 text-red-600 hover:text-red-700 hover:border-red-250 hover:bg-red-100/80 rounded-lg transition-all shadow-sm"
                                  title="Delete address"
                                >
                                  <Trash2 size={13} />
                                </button>
                              </div>

                            </div>
                          ))}

                          {/* Dotted Placeholder Card for New Address */}
                          <div 
                            onClick={() => {
                              setEditingAddress(null);
                              setIsAddressModalOpen(true);
                            }}
                            className="border-2 border-dashed border-zinc-200 hover:border-zinc-300 rounded-2xl p-6 flex flex-col items-center justify-center cursor-pointer min-h-45 bg-zinc-50/10 hover:bg-zinc-50/35 transition-all text-center"
                          >
                            <div className="w-10 h-10 bg-zinc-100 border border-zinc-200/50 rounded-full flex items-center justify-center mb-3">
                              <MapPin size={18} className="text-zinc-400" />
                            </div>
                            <p className="text-xs font-bold text-zinc-800 uppercase tracking-widest">
                              Add New Address
                            </p>
                            <p className="text-[11px] text-zinc-400 mt-1 max-w-40">
                              Save additional shipping locations for future order placements.
                            </p>
                          </div>
                        </div>
                      )}
                    </div>
                  )}

              {/* ────────────────────────────────────────────────────────
                  TAB CONTENT: ACCOUNT SETTINGS
                  ──────────────────────────────────────────────────────── */}
              {activeTab === "settings" && (
                <div className="space-y-8">
                  
                  {/* Section 1: Profile Information */}
                  <div>
                    <div className="flex items-center justify-between border-b border-zinc-100 pb-4 mb-6">
                      <div>
                        <h2 className="text-xl font-heading font-medium text-zinc-900">
                          Account Profile
                        </h2>
                        <p className="text-xs text-zinc-500 mt-1">
                          Manage details regarding your registered account identity
                        </p>
                      </div>
                      <button
                        onClick={() => setIsEditing(!isEditing)}
                        className="inline-flex items-center gap-1.5 px-3.5 py-1.5 border border-zinc-200 text-xs font-bold text-zinc-700 hover:bg-zinc-50 hover:text-zinc-950 transition-all rounded-full"
                      >
                        <Edit2 size={12} />
                        <span>{isEditing ? "Cancel" : "Edit Details"}</span>
                      </button>
                    </div>

                    <form onSubmit={handleProfileSave} className="space-y-4 max-w-2xl">
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        
                        {/* Name Input Block (Floating Labels UI) */}
                        <div className="relative">
                          <input
                            type="text"
                            id="fullName"
                            value={profileName}
                            onChange={(e) => setProfileName(e.target.value)}
                            disabled={!isEditing}
                            className="peer w-full px-4 py-3 bg-white/50 border border-zinc-200 focus:border-primary focus:ring-4 focus:ring-primary/5 rounded-xl text-xs md:text-sm outline-none transition-all pt-5 pb-2 disabled:opacity-75 disabled:bg-zinc-50/40 disabled:cursor-not-allowed"
                            placeholder="Full Name"
                            required
                          />
                          <label
                            htmlFor="fullName"
                            className="absolute left-4 top-1.5 text-[9px] md:text-[10px] font-bold text-zinc-400 uppercase tracking-wider pointer-events-none transition-all select-none"
                          >
                            Full Name
                          </label>
                        </div>

                        {/* Email Address Block (View Only) */}
                        <div className="relative">
                          <input
                            type="email"
                            id="emailAddr"
                            value={userEmail}
                            disabled
                            className="peer w-full px-4 py-3 bg-zinc-50/40 border border-zinc-150 text-zinc-500 rounded-xl text-xs md:text-sm outline-none transition-all pt-5 pb-2 cursor-not-allowed select-none"
                            placeholder="Email Address"
                          />
                          <label
                            htmlFor="emailAddr"
                            className="absolute left-4 top-1.5 text-[9px] md:text-[10px] font-bold text-zinc-400 uppercase tracking-wider pointer-events-none transition-all"
                          >
                            Email Address
                          </label>
                        </div>

                      </div>

                      {isEditing && (
                        <div className="flex gap-2 pt-2">
                          <button 
                            type="submit"
                            className="px-6 py-2.5 bg-primary text-white rounded-full text-xs font-bold tracking-wider uppercase hover:bg-primary/95 transition-all shadow-sm"
                          >
                            Save Changes
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setIsEditing(false);
                              if (session?.user?.name) setProfileName(session.user.name);
                            }}
                            className="px-6 py-2.5 border border-zinc-200 text-zinc-700 hover:bg-zinc-50 rounded-full text-xs font-bold tracking-wider uppercase transition-colors"
                          >
                            Discard
                          </button>
                        </div>
                      )}
                    </form>
                  </div>

                  {/* Section 2: Change Password (If credentials login is enabled) */}
                  <div className="border-t border-zinc-100 pt-6">
                    <div className="mb-5">
                      <h3 className="text-base font-semibold text-zinc-950 font-heading">
                        Change Password
                      </h3>
                      <p className="text-xs text-zinc-500 mt-1">
                        Ensure your account remains secure by updating security parameters
                      </p>
                    </div>

                    <form onSubmit={handlePasswordChange} className="space-y-4 max-w-xl">
                      
                      {/* Current Password Field */}
                      <div className="relative">
                        <input
                          type={showPasswords.current ? "text" : "password"}
                          value={passwordData.currentPassword}
                          onChange={(e) => setPasswordData({ ...passwordData, currentPassword: e.target.value })}
                          className="peer w-full px-4 py-3 bg-white/50 border border-zinc-200 focus:border-primary focus:ring-4 focus:ring-primary/5 rounded-xl text-xs md:text-sm outline-none transition-all pt-5 pb-2 pr-11"
                          placeholder="Current Password"
                          required
                        />
                        <label className="absolute left-4 top-1.5 text-[9px] md:text-[10px] font-bold text-zinc-400 uppercase tracking-wider pointer-events-none select-none">
                          Current Password
                        </label>
                        <button
                          type="button"
                          onClick={() => togglePasswordVisibility("current")}
                          className="absolute right-4 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-zinc-600 transition-colors p-1"
                        >
                          {showPasswords.current ? <EyeOff size={16} /> : <Eye size={16} />}
                        </button>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        
                        {/* New Password Field */}
                        <div className="relative">
                          <input
                            type={showPasswords.new ? "text" : "password"}
                            value={passwordData.newPassword}
                            onChange={(e) => setPasswordData({ ...passwordData, newPassword: e.target.value })}
                            className="peer w-full px-4 py-3 bg-white/50 border border-zinc-200 focus:border-primary focus:ring-4 focus:ring-primary/5 rounded-xl text-xs md:text-sm outline-none transition-all pt-5 pb-2 pr-11"
                            placeholder="New Password"
                            required
                          />
                          <label className="absolute left-4 top-1.5 text-[9px] md:text-[10px] font-bold text-zinc-400 uppercase tracking-wider pointer-events-none select-none">
                            New Password
                          </label>
                          <button
                            type="button"
                            onClick={() => togglePasswordVisibility("new")}
                            className="absolute right-4 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-zinc-600 transition-colors p-1"
                          >
                            {showPasswords.new ? <EyeOff size={16} /> : <Eye size={16} />}
                          </button>
                        </div>

                        {/* Confirm Password Field */}
                        <div className="relative">
                          <input
                            type={showPasswords.confirm ? "text" : "password"}
                            value={passwordData.confirmPassword}
                            onChange={(e) => setPasswordData({ ...passwordData, confirmPassword: e.target.value })}
                            className="peer w-full px-4 py-3 bg-white/50 border border-zinc-200 focus:border-primary focus:ring-4 focus:ring-primary/5 rounded-xl text-xs md:text-sm outline-none transition-all pt-5 pb-2 pr-11"
                            placeholder="Confirm New Password"
                            required
                          />
                          <label className="absolute left-4 top-1.5 text-[9px] md:text-[10px] font-bold text-zinc-400 uppercase tracking-wider pointer-events-none select-none">
                            Confirm Password
                          </label>
                          <button
                            type="button"
                            onClick={() => togglePasswordVisibility("confirm")}
                            className="absolute right-4 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-zinc-600 transition-colors p-1"
                          >
                            {showPasswords.confirm ? <EyeOff size={16} /> : <Eye size={16} />}
                          </button>
                        </div>

                      </div>

                      <button
                        type="submit"
                        className="inline-flex items-center gap-1.5 px-6 py-2.5 bg-primary text-white rounded-full text-xs font-bold tracking-wider uppercase hover:bg-primary/95 transition-all shadow-sm"
                      >
                        <Lock size={13} />
                        <span>Update Password</span>
                      </button>
                    </form>
                  </div>

                  {/* Section 3: Danger Zone Block with Expandable Confirmation Panel */}
                  <div className="border-t border-red-100 pt-6">
                    <div className="bg-red-50/20 border border-red-100 rounded-2xl p-5 md:p-6">
                      <div className="flex gap-3 items-start mb-4">
                        <ShieldAlert className="text-red-500 shrink-0 mt-0.5" size={20} />
                        <div>
                          <h4 className="text-sm font-bold text-red-950 uppercase tracking-wider">
                            Danger Zone
                          </h4>
                          <p className="text-xs text-red-700/80 mt-1 max-w-xl">
                            Deleting your account is permanent and cannot be reversed. All orders, credentials, and address books will be wiped.
                          </p>
                        </div>
                      </div>

                      {!confirmDelete ? (
                        <button 
                          onClick={() => setConfirmDelete(true)}
                          className="px-5 py-2.5 bg-red-650 hover:bg-red-700 text-white rounded-full text-xs font-bold tracking-wider uppercase transition-colors"
                        >
                          Delete My Account
                        </button>
                      ) : (
                        <div className="mt-4 p-4 border border-red-200 bg-white rounded-xl space-y-4 max-w-xl animate-fade-in-up">
                          <p className="text-xs font-semibold text-zinc-800">
                            To confirm deletion, please type your registered email address <span className="font-bold underline text-red-600 select-none font-numbers">{userEmail}</span> below:
                          </p>
                          <input 
                            type="text" 
                            value={deleteEmailInput}
                            onChange={(e) => setDeleteEmailInput(e.target.value)}
                            placeholder="Enter your email to delete" 
                            className="w-full px-4 py-2 border border-zinc-200 focus:border-red-400 focus:ring-4 focus:ring-red-100 rounded-xl text-xs md:text-sm outline-none transition-all"
                          />
                          <div className="flex flex-wrap gap-2">
                            <button
                              onClick={handleDeleteAccount}
                              disabled={deletingAccountLoading}
                              className="px-4 py-2 bg-red-600 hover:bg-red-700 disabled:opacity-50 disabled:cursor-not-allowed text-white rounded-lg text-xs font-bold tracking-wider uppercase transition-colors inline-flex items-center gap-2"
                            >
                              {deletingAccountLoading ? (
                                <><Loader2 size={13} className="animate-spin" /><span>Deleting...</span></>
                              ) : (
                                <span>I Understand, Delete Permanent</span>
                              )}
                            </button>
                            <button
                              onClick={() => {
                                setConfirmDelete(false);
                                setDeleteEmailInput("");
                              }}
                              disabled={deletingAccountLoading}
                              className="px-4 py-2 border border-zinc-250 text-zinc-700 hover:bg-zinc-50 disabled:opacity-50 rounded-lg text-xs font-bold tracking-wider uppercase transition-colors"
                            >
                              Cancel
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  </div>

                </div>
              )}

            </div>
          </div>

        </div>

      </div>

      {/* ────────────────────────────────────────────────────────
          ADDRESS FORM MODAL POPUP (Backdrop Blur UI)
          ──────────────────────────────────────────────────────── */}
      {isAddressModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          
          {/* Backdrop Blur */}
          <div 
            className="absolute inset-0 bg-black/40 backdrop-blur-sm transition-opacity duration-300"
            onClick={() => {
              setIsAddressModalOpen(false);
              setEditingAddress(null);
            }}
          />

          {/* Modal Container */}
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-2xl relative z-10 border border-zinc-200/50 max-h-[90vh] overflow-y-auto no-scrollbar animate-slide-up">
            
            <div className="flex items-center justify-between border-b border-zinc-100 pb-4 mb-6">
              <h3 className="text-lg font-heading font-medium text-zinc-950">
                {editingAddress ? "Modify Address" : "Add New Address"}
              </h3>
              <button 
                onClick={() => {
                  setIsAddressModalOpen(false);
                  setEditingAddress(null);
                }}
                className="w-8 h-8 rounded-full bg-zinc-50 border border-zinc-100 text-zinc-400 hover:text-zinc-600 transition-colors flex items-center justify-center"
              >
                <XCircle size={15} />
              </button>
            </div>

            <form onSubmit={handleAddressSubmit} className="space-y-4">
              
              <div className="grid grid-cols-2 gap-4">
                
                {/* Address Label selection */}
                <div className="col-span-2">
                  <label className="block text-[11px] font-bold text-zinc-400 uppercase tracking-widest mb-1.5">
                    Address Type Label
                  </label>
                  <div className="flex gap-2">
                    {["Home", "Office", "Billing", "Other"].map((l) => (
                      <label 
                        key={l}
                        className={`flex-1 text-center py-2 border rounded-xl text-xs font-bold tracking-wider uppercase cursor-pointer select-none transition-all ${
                          editingAddress?.label === l || (!editingAddress && l === "Home")
                            ? "bg-primary/5 border-primary text-primary"
                            : "bg-white border-zinc-200 text-zinc-600 hover:border-zinc-300"
                        }`}
                      >
                        <input 
                          type="radio" 
                          name="label" 
                          value={l} 
                          className="sr-only"
                          defaultChecked={editingAddress ? editingAddress.label === l : l === "Home"}
                          onChange={(e) => {
                            if (editingAddress) {
                              setEditingAddress({ ...editingAddress, label: e.target.value });
                            }
                          }}
                        />
                        {l}
                      </label>
                    ))}
                  </div>
                </div>

                {/* Recipient Full Name */}
                <div className="col-span-2 relative mt-1">
                  <input
                    type="text"
                    id="addrName"
                    name="name"
                    defaultValue={editingAddress?.name || userName}
                    className="peer w-full px-4 py-3 bg-white border border-zinc-200 focus:border-primary focus:ring-4 focus:ring-primary/5 rounded-xl text-xs md:text-sm outline-none transition-all pt-5 pb-2"
                    placeholder="Recipient Name"
                    required
                  />
                  <label
                    htmlFor="addrName"
                    className="absolute left-4 top-1.5 text-[9px] font-bold text-zinc-400 uppercase tracking-wider pointer-events-none transition-all"
                  >
                    Recipient Full Name *
                  </label>
                </div>

                {/* Recipient Phone Number */}
                <div className="col-span-2 relative">
                  <input
                    type="tel"
                    id="addrPhone"
                    name="phone"
                    defaultValue={editingAddress?.phone || ""}
                    className="peer w-full px-4 py-3 bg-white border border-zinc-200 focus:border-primary focus:ring-4 focus:ring-primary/5 rounded-xl text-xs md:text-sm outline-none transition-all pt-5 pb-2 font-numbers"
                    placeholder="Phone Number"
                    required
                  />
                  <label
                    htmlFor="addrPhone"
                    className="absolute left-4 top-1.5 text-[9px] font-bold text-zinc-400 uppercase tracking-wider pointer-events-none transition-all"
                  >
                    Contact Phone Number *
                  </label>
                </div>

                {/* Street Address */}
                <div className="col-span-2 relative">
                  <input
                    type="text"
                    id="addrStreet"
                    name="address"
                    defaultValue={editingAddress?.address || ""}
                    className="peer w-full px-4 py-3 bg-white border border-zinc-200 focus:border-primary focus:ring-4 focus:ring-primary/5 rounded-xl text-xs md:text-sm outline-none transition-all pt-5 pb-2"
                    placeholder="Street Address"
                    required
                  />
                  <label
                    htmlFor="addrStreet"
                    className="absolute left-4 top-1.5 text-[9px] font-bold text-zinc-400 uppercase tracking-wider pointer-events-none transition-all"
                  >
                    Street Address / House *
                  </label>
                </div>



              </div>

              {/* Set Default check */}
              <div className="flex items-center gap-2 py-2 select-none">
                <input 
                  type="checkbox" 
                  id="addrDefault" 
                  name="isDefault"
                  defaultChecked={editingAddress ? editingAddress.isDefault : addresses.length === 0}
                  className="w-4 h-4 text-primary focus:ring-primary border-zinc-350 rounded transition-colors cursor-pointer"
                />
                <label htmlFor="addrDefault" className="text-xs font-semibold text-zinc-700 cursor-pointer">
                  Set as my default shipping address
                </label>
              </div>

              {/* Action Buttons */}
              <div className="flex gap-3 pt-4 border-t border-zinc-100">
                <button
                  type="submit"
                  disabled={savingAddress}
                  className="flex-1 py-3 bg-primary text-white rounded-xl text-xs font-bold tracking-wider uppercase hover:bg-primary/95 transition-all shadow-sm disabled:opacity-60 disabled:cursor-not-allowed inline-flex items-center justify-center gap-2"
                >
                  {savingAddress ? (
                    <><Loader2 size={14} className="animate-spin" /><span>Saving...</span></>
                  ) : (
                    <span>Save Address</span>
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setIsAddressModalOpen(false);
                    setEditingAddress(null);
                  }}
                  disabled={savingAddress}
                  className="px-6 py-3 border border-zinc-200 text-zinc-700 hover:bg-zinc-50 rounded-xl text-xs font-bold tracking-wider uppercase transition-colors disabled:opacity-60"
                >
                  Cancel
                </button>
              </div>

            </form>

          </div>
        </div>
      )}

    </div>
  );
}

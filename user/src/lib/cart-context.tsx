"use client";

import { getCookie, setCookie } from '@/lib/cookies';
import { pushToDataLayer, trackAddToCart } from '@/components/seo/DataLayer';

import React, {
  createContext,
  useContext,
  useState,
  useEffect,
  useCallback,
  useMemo,
} from "react";
import {
  getCart,
  addToCart as serverAddToCart,
  updateCartItem as serverUpdateCartItem,
  removeCartItem as serverRemoveCartItem,
  clearCart as serverClearCart,
  CartItem,
  AppliedDiscount,
} from "@/services/cart.service";

import { useSession } from "@/lib/auth-client";

interface CartContextType {
  items: CartItem[];
  addItem: (
    variantId: string | number,
    quantity: number,
    size?: string,
  ) => Promise<void>;
  removeItem: (itemId: number) => Promise<void>;
  updateQuantity: (itemId: number, quantity: number) => Promise<void>;
  clearCart: () => Promise<void>;
  totalItems: number;
  totalPrice: number;
  discount: number;
  appliedDiscounts: AppliedDiscount[];
  finalPrice: number;
  sessionId: string | null;
  isLoading: boolean;
  isRefreshing: boolean;
  refreshCart: (couponCode?: string, email?: string) => Promise<void>;
  isCartOpen: boolean;
  setCartOpen: (open: boolean) => void;
  error: string | null;
}

const CartContext = createContext<CartContextType | undefined>(undefined);

function getOrCreateSessionId(): string {
  if (typeof window === "undefined") return "";

  // Try to get session ID from cookie first (for cross-device persistence)
  let sessionId = getCookie("cart_session_id");
  
  // Fallback to localStorage for backward compatibility
  if (!sessionId) {
    sessionId = localStorage.getItem("cart_session_id");
  }
  
  if (!sessionId) {
    sessionId = `session-${Date.now()}-${Math.random().toString(36).substring(2, 9)}`;
    // Store in both cookie and localStorage for maximum persistence
    setCookie("cart_session_id", sessionId, {
      days: 30,
      path: '/',
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
    });
    localStorage.setItem("cart_session_id", sessionId);
  }
  
  return sessionId;
}

export function CartProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = useState<CartItem[]>([]);
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [totalPrice, setTotalPrice] = useState(0);
  const [discount, setDiscount] = useState(0);
  const [appliedDiscounts, setAppliedDiscounts] = useState<AppliedDiscount[]>([]);
  const [finalPrice, setFinalPrice] = useState(0);
  const [error, setError] = useState<string | null>(null);

  // Get user session to sync cart across devices
  const { data: session } = useSession();

  // Fetch cart once on mount and whenever auth state (session?.user?.id) changes
  // Track last loaded user ID (null = never loaded, undefined = guest, string = logged-in user)
  const lastLoadedUserIdRef = React.useRef<string | undefined | null>(null);

  useEffect(() => {
    const currentUserId = session?.user?.id;
    // Skip redundant reload if we already loaded for this exact auth state
    if (
      lastLoadedUserIdRef.current !== null &&
      lastLoadedUserIdRef.current === currentUserId
    ) {
      return;
    }

    const loadCart = async () => {
      try {
        const guestSid = getCookie("cart_session_id") || localStorage.getItem("cart_session_id");

        // Fast-path for first-time guests with no existing cart session: skip network fetch
        if (!currentUserId && !guestSid) {
          setItems([]);
          setTotalPrice(0);
          setDiscount(0);
          setAppliedDiscounts([]);
          setFinalPrice(0);
          setIsLoading(false);
          lastLoadedUserIdRef.current = currentUserId;
          return;
        }

        let sid = guestSid || getOrCreateSessionId();

        // If user is logged in, use their user ID as the cart session ID
        if (currentUserId) {
          const userSid = currentUserId;

          // Check if we need to merge a guest cart
          if (guestSid && guestSid.startsWith("session-") && guestSid !== userSid) {
            try {
              await fetch(`${process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000"}/cart/merge`, {
                method: "POST",
                credentials: "include",
                headers: {
                  "Content-Type": "application/json",
                  "x-session-id": userSid,
                },
                body: JSON.stringify({ guestSessionId: guestSid }),
              });
            } catch (mergeErr) {
              console.warn("Failed to merge guest cart:", mergeErr);
            }
          }

          sid = userSid;
          setCookie("cart_session_id", userSid, {
            days: 30,
            path: '/',
            secure: process.env.NODE_ENV === 'production',
            sameSite: 'lax',
          });
          localStorage.setItem("cart_session_id", userSid);
        }

        setSessionId(sid);
        const cart = await getCart(sid);
        
        setItems(cart.items);
        setTotalPrice(cart.totalPrice);
        setDiscount(cart.discount || 0);
        setAppliedDiscounts(cart.appliedDiscounts || []);
        setFinalPrice(cart.finalPrice);
        setIsLoading(false);
        lastLoadedUserIdRef.current = currentUserId;
      } catch {
        setIsLoading(false);
      }
    };

    loadCart();
  }, [session?.user?.id]);

  // Fire GTM view_cart only when the user actually opens the cart drawer
  const wasCartOpenRef = React.useRef(false);
  useEffect(() => {
    if (isCartOpen && !wasCartOpenRef.current && items.length > 0) {
      pushToDataLayer({
        event: 'view_cart',
        ecommerce: {
          currency: 'BDT',
          value: finalPrice,
          items: items.map(item => ({
            item_id: String(item.variantId) || item.sku,
            item_name: item.productName,
            price: item.price,
            quantity: item.quantity,
            item_brand: 'Orouwan',
            item_variant: item.variantName ? `${item.variantName} / ${item.size}` : item.size,
            item_category: item.categoryName || item.categoryId || '',
          })),
        },
      });
    }
    wasCartOpenRef.current = isCartOpen;
  }, [isCartOpen, items, finalPrice]);

  const pendingUpdatesRef = React.useRef<Record<number, NodeJS.Timeout>>({});

  // Clean up any pending debounced quantity update timers on unmount
  useEffect(() => {
    const timers = pendingUpdatesRef.current;
    return () => {
      Object.values(timers).forEach(clearTimeout);
    };
  }, []);

  // Expose a stable refresh function for manual cart updates
  const refreshCart = useCallback(async (couponCode?: string, email?: string) => {
    setIsRefreshing(true);
    setIsLoading(true);

    let sid = sessionId || getOrCreateSessionId();

    // If user is logged in, use their user ID as the cart session ID
    if (session?.user?.id) {
      sid = session.user.id;
    }

    setSessionId(sid);

    try {
      const cart = await getCart(sid, couponCode, email);
      setItems(cart.items);
      setTotalPrice(cart.totalPrice);
      setDiscount(cart.discount || 0);
      setAppliedDiscounts(cart.appliedDiscounts || []);
      setFinalPrice(cart.finalPrice);
    } catch (error) {
      // Reset discount state when coupon validation fails
      // so stale discounts don't remain visible
      setDiscount(0);
      setAppliedDiscounts([]);
      
      // Re-fetch cart without coupon to get correct base prices
      try {
        const cleanCart = await getCart(sid);
        setItems(cleanCart.items);
        setTotalPrice(cleanCart.totalPrice);
        setDiscount(cleanCart.discount || 0);
        setAppliedDiscounts(cleanCart.appliedDiscounts || []);
        setFinalPrice(cleanCart.finalPrice);
      } catch {
        // If even the clean fetch fails, keep current prices
        // Don't update totalPrice here to avoid dependency issues
      }
      
      // Re-throw the error so the caller can handle it (e.g., show error message)
      throw error;
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  }, [session, sessionId]);

  const addItem = useCallback(
    async (variantId: string | number, quantity: number, size?: string) => {
      const activeSessionId = sessionId || getOrCreateSessionId();
      if (!activeSessionId) return;

      // Show loading but do NOT open the cart drawer yet — wait for server confirmation
      setIsLoading(true);

      try {
        const numericVariantId = typeof variantId === 'string' ? parseInt(variantId, 10) : variantId;
        const cart = await serverAddToCart(
          [{ variantId: numericVariantId, quantity, size }],
          activeSessionId,
        );
        setItems(cart.items);
        setTotalPrice(cart.totalPrice);
        setDiscount(cart.discount || 0);
        setAppliedDiscounts(cart.appliedDiscounts || []);
        setFinalPrice(cart.finalPrice);
        setError(null);

        // Only open the cart drawer AFTER a successful add
        setIsCartOpen(true);
        
        // Track add_to_cart event (DataLayer + Meta Pixel)
        const addedItem = cart.items.find(item => item.variantId === numericVariantId);
        if (addedItem) {
          trackAddToCart({
            item_id: String((addedItem as unknown as { productId?: number | string }).productId || addedItem.variantId || addedItem.sku),
            item_name: addedItem.productName,
            price: addedItem.price,
            quantity,
            item_variant: addedItem.variantName ? `${addedItem.variantName} / ${addedItem.size}` : addedItem.size,
            item_category: addedItem.categoryName || (addedItem.categoryId ? String(addedItem.categoryId) : ''),
          });
        }
      } catch {
        setError("Failed to add item to cart. Please try again.");
      } finally {
        setIsLoading(false);
      }
    },
    [sessionId],
  );

  const removeItem = useCallback(
    async (itemId: number) => {
      const activeSessionId = sessionId || getOrCreateSessionId();
      if (!activeSessionId) {
        return;
      }

      // Clear any pending debounced updates for this item
      if (pendingUpdatesRef.current[itemId]) {
        clearTimeout(pendingUpdatesRef.current[itemId]);
        delete pendingUpdatesRef.current[itemId];
      }

      const previousItems = [...items];
      const removedItem = items.find(item => item.id === itemId);
      const newItems = items.filter((item) => item.id !== itemId);

      // Optimistic update of local states for instantaneous UI update
      setItems(newItems);
      const computedTotalPrice = newItems.reduce((sum, item) => sum + item.price * item.quantity, 0);
      setTotalPrice(computedTotalPrice);
      if (newItems.length === 0) {
        setDiscount(0);
        setAppliedDiscounts([]);
        setFinalPrice(0);
      } else if (removedItem) {
        setFinalPrice(prev => Math.max(0, prev - (removedItem.price * removedItem.quantity)));
      }

      try {
        const cart = await serverRemoveCartItem(itemId, activeSessionId);
        setItems(cart.items);
        setTotalPrice(cart.totalPrice);
        setDiscount(cart.discount || 0);
        setAppliedDiscounts(cart.appliedDiscounts || []);
        setFinalPrice(cart.finalPrice);
        
        // Track remove_from_cart event
        if (removedItem) {
          pushToDataLayer({
            event: 'remove_from_cart',
            ecommerce: {
              currency: 'BDT',
              value: removedItem.price * removedItem.quantity,
              items: [{
                item_id: String(removedItem.variantId) || removedItem.sku,
                item_name: removedItem.productName,
                price: removedItem.price,
                quantity: removedItem.quantity,
                item_brand: 'Orouwan',
                item_variant: removedItem.variantName ? `${removedItem.variantName} / ${removedItem.size}` : removedItem.size,
                item_category: removedItem.categoryName || removedItem.categoryId || '',
              }],
            },
          });
        }
      } catch (error) {
        // Revert on server error
        setItems(previousItems);
        const originalTotalPrice = previousItems.reduce((sum, item) => sum + item.price * item.quantity, 0);
        setTotalPrice(originalTotalPrice);
        const cleanCart = await getCart(activeSessionId).catch(() => null);
        if (cleanCart) {
          setItems(cleanCart.items);
          setTotalPrice(cleanCart.totalPrice);
          setDiscount(cleanCart.discount || 0);
          setAppliedDiscounts(cleanCart.appliedDiscounts || []);
          setFinalPrice(cleanCart.finalPrice);
        }
      }
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [sessionId, items],
  );

  const updateQuantity = useCallback(
    async (itemId: number, quantity: number) => {
      const activeSessionId = sessionId || getOrCreateSessionId();
      if (!activeSessionId) {
        return;
      }

      const targetQuantity = Math.max(1, quantity);
      const targetItem = items.find(item => item.id === itemId);
      if (!targetItem) return;

      const quantityDiff = targetQuantity - targetItem.quantity;

      // 1. Optimistic local state update (Instant UI!)
      setItems(prevItems =>
        prevItems.map((item) =>
          item.id === itemId ? { ...item, quantity: targetQuantity } : item,
        )
      );
      setTotalPrice(prev => prev + (targetItem.price * quantityDiff));
      setFinalPrice(prev => Math.max(0, prev + (targetItem.price * quantityDiff)));

      // 2. Debounce the network request by 500ms to avoid database rate limits and race conditions
      if (pendingUpdatesRef.current[itemId]) {
        clearTimeout(pendingUpdatesRef.current[itemId]);
      }

      pendingUpdatesRef.current[itemId] = setTimeout(async () => {
        try {
          const cart = await serverUpdateCartItem(itemId, targetQuantity, activeSessionId);
          setItems(cart.items);
          setTotalPrice(cart.totalPrice);
          setDiscount(cart.discount || 0);
          setAppliedDiscounts(cart.appliedDiscounts || []);
          setFinalPrice(cart.finalPrice);
        } catch (error) {
          // Revert to clean state on server failure
          const cleanCart = await getCart(activeSessionId).catch(() => null);
          if (cleanCart) {
            setItems(cleanCart.items);
            setTotalPrice(cleanCart.totalPrice);
            setDiscount(cleanCart.discount || 0);
            setAppliedDiscounts(cleanCart.appliedDiscounts || []);
            setFinalPrice(cleanCart.finalPrice);
          }
        } finally {
          delete pendingUpdatesRef.current[itemId];
        }
      }, 500);
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [sessionId, items],
  );

  const clearCartHandler = useCallback(async () => {
    const activeSessionId = sessionId || getOrCreateSessionId();
    setItems([]);
    setTotalPrice(0);
    setDiscount(0);
    setFinalPrice(0);
    setError(null);

    // Clear any active updates
    Object.values(pendingUpdatesRef.current).forEach(clearTimeout);
    pendingUpdatesRef.current = {};

    if (!activeSessionId) return;

    try {
      await serverClearCart(activeSessionId);
    } catch {
      // Local state is already cleared
    }
  }, [sessionId]);

  const totalItems = items.reduce((sum, item) => sum + item.quantity, 0);

  const contextValue = useMemo(
    () => ({
      items,
      addItem,
      removeItem,
      updateQuantity,
      clearCart: clearCartHandler,
      totalItems,
      totalPrice,
      discount,
      appliedDiscounts,
      finalPrice,
      sessionId,
      isLoading,
      isRefreshing,
      refreshCart,
      isCartOpen,
      setCartOpen: setIsCartOpen,
      error,
    }),
    [
      items,
      addItem,
      removeItem,
      updateQuantity,
      clearCartHandler,
      totalItems,
      totalPrice,
      discount,
      appliedDiscounts,
      finalPrice,
      sessionId,
      isLoading,
      isRefreshing,
      refreshCart,
      isCartOpen,
      error,
    ],
  );

  return (
    <CartContext.Provider value={contextValue}>
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const context = useContext(CartContext);
  if (context === undefined) {
    throw new Error("useCart must be used within a CartProvider");
  }
  return context;
}

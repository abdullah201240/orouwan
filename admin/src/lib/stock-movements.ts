// Stock Movement System - Simple stock tracking

export interface StockMovement {
  id: string;
  sku: string;
  movementType: 'IN' | 'OUT' | 'ADJUST';
  quantity: number;
  previousQuantity: number;
  newQuantity: number;
  buyingPrice: number;
  sellingPrice?: number;
  reason: string;
  timestamp: string;
  userId: string;
  reference?: string; // Order ID, etc.
}

/**
 * Create a stock movement record
 */
export const createStockMovement = (
  sku: string,
  movementType: 'IN' | 'OUT' | 'ADJUST',
  quantity: number,
  previousQuantity: number,
  buyingPrice: number,
  sellingPrice: number | undefined,
  reason: string,
  userId: string,
  reference?: string
): StockMovement => {
  const newQuantity =
    movementType === 'IN'
      ? previousQuantity + quantity
      : movementType === 'OUT'
      ? previousQuantity - quantity
      : quantity; // ADJUST sets directly

  return {
    id: `MOV-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
    sku,
    movementType,
    quantity,
    previousQuantity,
    newQuantity,
    buyingPrice,
    sellingPrice,
    reason,
    timestamp: new Date().toISOString(),
    userId,
    reference,
  };
};

/**
 * Calculate total inventory value
 */
export const calculateInventoryValue = (
  stock: Array<{ quantity: number; buyingPrice: number }>
): {
  totalValue: number;
  totalQuantity: number;
} => {
  const totalValue = stock.reduce(
    (sum, item) => sum + item.quantity * item.buyingPrice,
    0
  );
  const totalQuantity = stock.reduce(
    (sum, item) => sum + item.quantity,
    0
  );

  return {
    totalValue,
    totalQuantity,
  };
};

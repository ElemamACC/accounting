export interface RestaurantBaseCase {
  capitalMinor: number;
  equipmentMinor: number;
  inventoryPurchasesMinor: number;
  salesMinor: number;
  cashSalesMinor: number;
  cardSettlementMinor: number;
  cardFeeMinor: number;
  standardConsumptionMinor: number;
  wasteMinor: number;
  employeeMealsMinor: number;
  inventoryShortageMinor: number;
  wagesMinor: number;
  rentMinor: number;
  supplierPaymentsMinor: number;
  depreciationMinor: number;
}

export const RESTAURANT_BASE_CASE: RestaurantBaseCase = {
  capitalMinor: 80_000_000,
  equipmentMinor: 24_000_000,
  inventoryPurchasesMinor: 30_000_000,
  salesMinor: 50_000_000,
  cashSalesMinor: 20_000_000,
  cardSettlementMinor: 29_400_000,
  cardFeeMinor: 600_000,
  standardConsumptionMinor: 14_000_000,
  wasteMinor: 800_000,
  employeeMealsMinor: 700_000,
  inventoryShortageMinor: 500_000,
  wagesMinor: 12_000_000,
  rentMinor: 6_000_000,
  supplierPaymentsMinor: 20_000_000,
  depreciationMinor: 400_000
};

export interface RestaurantOutcome {
  foodCostPercent: number;
  profitMinor: number;
  inventoryMinor: number;
  cashMinor: number;
  trialBalanceTotalMinor: number;
  assetsMinor: number;
}

export function calculateRestaurantOutcome(input: RestaurantBaseCase): RestaurantOutcome {
  for (const [field, value] of Object.entries(input)) {
    if (!Number.isSafeInteger(value) || value < 0) {
      throw new RangeError(`${field} must be a non-negative safe integer in minor units`);
    }
  }
  if (input.salesMinor <= 0) throw new RangeError('salesMinor must be greater than zero');

  const inventoryConsumptionMinor =
    input.standardConsumptionMinor +
    input.wasteMinor +
    input.employeeMealsMinor +
    input.inventoryShortageMinor;
  const cashMinor =
    input.capitalMinor +
    input.cashSalesMinor +
    input.cardSettlementMinor -
    input.equipmentMinor -
    input.wagesMinor -
    input.rentMinor -
    input.supplierPaymentsMinor;
  const inventoryMinor = input.inventoryPurchasesMinor - inventoryConsumptionMinor;
  if(inventoryMinor<0||input.depreciationMinor>input.equipmentMinor||input.supplierPaymentsMinor>input.inventoryPurchasesMinor||input.salesMinor!==input.cashSalesMinor+input.cardSettlementMinor+input.cardFeeMinor)throw new RangeError('Inconsistent restaurant balances');
  const profitMinor =
    input.salesMinor -
    inventoryConsumptionMinor -
    input.cardFeeMinor -
    input.wagesMinor -
    input.rentMinor -
    input.depreciationMinor;
  const netEquipmentMinor = input.equipmentMinor - input.depreciationMinor;
  const assetsMinor = cashMinor + inventoryMinor + netEquipmentMinor;
  const trialBalanceTotalMinor =
    cashMinor +
    inventoryMinor +
    input.equipmentMinor +
    inventoryConsumptionMinor +
    input.cardFeeMinor +
    input.wagesMinor +
    input.rentMinor +
    input.depreciationMinor;
  const foodCostPercent =
    Math.floor(
      ((input.standardConsumptionMinor + input.inventoryShortageMinor) * 10_000 +
        input.salesMinor / 2) /
        input.salesMinor
    ) / 100;

  return {
    foodCostPercent,
    profitMinor,
    inventoryMinor,
    cashMinor,
    trialBalanceTotalMinor,
    assetsMinor
  };
}

export function calculateRecipeCostMinor(
  ingredientCostMinor: number,
  portions: number
): number {
  if (!Number.isSafeInteger(ingredientCostMinor) || ingredientCostMinor < 0) {
    throw new RangeError('ingredientCostMinor must be a non-negative safe integer');
  }
  if (!Number.isSafeInteger(portions) || portions <= 0) {
    throw new RangeError('portions must be a positive safe integer');
  }
  return Math.floor((ingredientCostMinor + Math.floor(portions / 2)) / portions);
}
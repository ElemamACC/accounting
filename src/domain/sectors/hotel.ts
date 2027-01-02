export interface HotelBaseCase {
  roomCount: number;
  days: number;
  soldRoomNights: number;
  roomRevenueMinor: number;
  foodRevenueMinor: number;
  eventsRevenueMinor: number;
  serviceFeeMinor: number;
  tourismFeeMinor: number;
  bankSettlementMinor: number;
  depositsAppliedMinor: number;
  receivableMinor: number;
  capitalMinor: number;
  depositsReceivedMinor: number;
  furnitureMinor: number;
  purchasesMinor: number;
  consumptionMinor: number;
  wagesMinor: number;
  serviceFeeDistributionMinor: number;
  utilitiesMinor: number;
  depreciationMinor: number;
}

export const HOTEL_BASE_CASE: HotelBaseCase = {
  roomCount: 40,
  days: 31,
  soldRoomNights: 744,
  roomRevenueMinor: 148_800_000,
  foodRevenueMinor: 40_000_000,
  eventsRevenueMinor: 11_200_000,
  serviceFeeMinor: 20_000_000,
  tourismFeeMinor: 1_488_000,
  bankSettlementMinor: 176_488_000,
  depositsAppliedMinor: 15_000_000,
  receivableMinor: 30_000_000,
  capitalMinor: 300_000_000,
  depositsReceivedMinor: 15_000_000,
  furnitureMinor: 120_000_000,
  purchasesMinor: 18_000_000,
  consumptionMinor: 14_000_000,
  wagesMinor: 50_000_000,
  serviceFeeDistributionMinor: 20_000_000,
  utilitiesMinor: 16_000_000,
  depreciationMinor: 2_000_000
};

export interface HotelOutcome {
  occupancyPercent: number;
  adrMinor: number | null;
  revparMinor: number;
  profitMinor: number;
  cashMinor: number;
  trialBalanceTotalMinor: number;
  assetsMinor: number;
  liabilitiesAndEquityMinor: number;
}

function roundToTwoDecimals(numerator: number, denominator: number): number {
  return Math.floor((numerator * 100 + denominator / 2) / denominator) / 100;
}

export function calculateHotelOutcome(input: HotelBaseCase): HotelOutcome {
  for (const [field, value] of Object.entries(input)) {
    if (!Number.isSafeInteger(value) || value < 0) {
      throw new RangeError(`${field} must be a non-negative safe integer`);
    }
  }
  if (input.roomCount <= 0 || input.days <= 0) {
    throw new RangeError('Room inventory, period days, and sold nights must be positive');
  }

  const availableNights = input.roomCount * input.days;
  if (input.soldRoomNights > availableNights) {
    throw new RangeError('Sold room nights cannot exceed available room nights');
  }
  const operatingRevenueMinor =
    input.roomRevenueMinor + input.foodRevenueMinor + input.eventsRevenueMinor;
  const profitMinor =
    operatingRevenueMinor -
    input.consumptionMinor -
    input.wagesMinor -
    input.utilitiesMinor -
    input.depreciationMinor;
  const cashMinor =
    input.capitalMinor +
    input.depositsReceivedMinor +
    input.bankSettlementMinor -
    input.furnitureMinor -
    input.wagesMinor -
    input.serviceFeeDistributionMinor -
    input.utilitiesMinor;
  const inventoryMinor = input.purchasesMinor - input.consumptionMinor;
  const netFurnitureMinor = input.furnitureMinor - input.depreciationMinor;
  const assetsMinor =
    cashMinor + input.receivableMinor + inventoryMinor + netFurnitureMinor;
  const liabilitiesAndEquityMinor =
    input.purchasesMinor +
    input.tourismFeeMinor +
    input.capitalMinor +
    profitMinor;
  if(assetsMinor!==liabilitiesAndEquityMinor||inventoryMinor<0||netFurnitureMinor<0||input.soldRoomNights===0&&input.roomRevenueMinor!==0)throw new RangeError('Inconsistent hotel balances');
  const trialBalanceTotalMinor =
    cashMinor +
    input.receivableMinor +
    inventoryMinor +
    input.furnitureMinor +
    input.consumptionMinor +
    input.wagesMinor +
    input.utilitiesMinor +
    input.depreciationMinor;

  return {
    occupancyPercent: roundToTwoDecimals(input.soldRoomNights * 100, availableNights),
    adrMinor: input.soldRoomNights===0?null:Math.floor(
      (input.roomRevenueMinor + input.soldRoomNights / 2) / input.soldRoomNights
    ),
    revparMinor: Math.floor(
      (input.roomRevenueMinor + availableNights / 2) / availableNights
    ),
    profitMinor,
    cashMinor,
    trialBalanceTotalMinor,
    assetsMinor,
    liabilitiesAndEquityMinor
  };
}
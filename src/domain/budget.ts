export interface ComprehensiveBudgetInput {
  salesUnits: number;
  sellingPriceMinor: number;
  desiredEndingInventoryUnits: number;
  openingInventoryUnits: number;
  materialsPerUnit: number;
  desiredEndingMaterialsInventoryUnits: number;
  openingMaterialsInventoryUnits: number;
  materialCostPerUnitMinor: number;
  variableConversionCostPerUnitMinor: number;
  fixedManufacturingCostsMinor: number;
  variableSellingCostPerUnitMinor: number;
  fixedSellingAndAdminCostsMinor: number;
  openingCashMinor: number;
  collectionRatePercent: number;
  paymentRatePercent: number;
}

export interface ComprehensiveBudget {
  salesRevenueMinor: number;
  productionUnits: number;
  materialsPurchasesUnits: number;
  materialsPurchasesMinor: number;
  variableManufacturingCostsMinor: number;
  totalManufacturingCostsMinor: number;
  variableSellingCostsMinor: number;
  fixedSellingAndAdminCostsMinor: number;
  budgetedProfitMinor: number;
  cashCollectionsMinor: number;
  cashPaymentsMinor: number;
  endingCashMinor: number;
  flexibleBudgetAtSalesVolume: {
    revenueMinor: number;
    variableCostsMinor: number;
    contributionMinor: number;
    fixedCostsMinor: number;
    operatingProfitMinor: number;
  };
}

function assertIntegerRange(
  name: string,
  value: number,
  minimum: number,
  maximum = Number.MAX_SAFE_INTEGER
): void {
  if (!Number.isSafeInteger(value) || value < minimum || value > maximum) {
    throw new RangeError(`${name} must be a whole number in the valid range.`);
  }
}

export function buildComprehensiveBudget(
  input: ComprehensiveBudgetInput
): ComprehensiveBudget {
  assertIntegerRange('salesUnits', input.salesUnits, 0);
  assertIntegerRange('desiredEndingInventoryUnits', input.desiredEndingInventoryUnits, 0);
  assertIntegerRange('openingInventoryUnits', input.openingInventoryUnits, 0);
  assertIntegerRange('materialsPerUnit', input.materialsPerUnit, 0);
  assertIntegerRange(
    'desiredEndingMaterialsInventoryUnits',
    input.desiredEndingMaterialsInventoryUnits,
    0
  );
  assertIntegerRange(
    'openingMaterialsInventoryUnits',
    input.openingMaterialsInventoryUnits,
    0
  );
  assertIntegerRange('sellingPriceMinor', input.sellingPriceMinor, 0);
  assertIntegerRange('materialCostPerUnitMinor', input.materialCostPerUnitMinor, 0);
  assertIntegerRange('variableConversionCostPerUnitMinor', input.variableConversionCostPerUnitMinor, 0);
  assertIntegerRange('fixedManufacturingCostsMinor', input.fixedManufacturingCostsMinor, 0);
  assertIntegerRange('variableSellingCostPerUnitMinor', input.variableSellingCostPerUnitMinor, 0);
  assertIntegerRange('fixedSellingAndAdminCostsMinor', input.fixedSellingAndAdminCostsMinor, 0);
  assertIntegerRange('openingCashMinor', input.openingCashMinor, 0);
  assertIntegerRange('collectionRatePercent', input.collectionRatePercent, 0, 100);
  assertIntegerRange('paymentRatePercent', input.paymentRatePercent, 0, 100);

  const productionUnits =
    input.salesUnits +
    input.desiredEndingInventoryUnits -
    input.openingInventoryUnits;
  if (productionUnits < 0) {
    throw new RangeError('Inventory targets cannot require negative production.');
  }
  const materialsPurchasesUnits =
    productionUnits * input.materialsPerUnit +
    input.desiredEndingMaterialsInventoryUnits -
    input.openingMaterialsInventoryUnits;
  if (materialsPurchasesUnits < 0) {
    throw new RangeError(
      'Materials inventory targets cannot require negative purchases.'
    );
  }
  const salesRevenueMinor = input.salesUnits * input.sellingPriceMinor;
  const materialsPurchasesMinor =
    materialsPurchasesUnits * input.materialCostPerUnitMinor;
  const variableManufacturingCostsMinor =
    productionUnits *
    (input.materialsPerUnit * input.materialCostPerUnitMinor +
      input.variableConversionCostPerUnitMinor);
  const totalManufacturingCostsMinor =
    variableManufacturingCostsMinor + input.fixedManufacturingCostsMinor;
  const variableSellingCostsMinor =
    input.salesUnits * input.variableSellingCostPerUnitMinor;
  const fixedCostsMinor =
    input.fixedManufacturingCostsMinor + input.fixedSellingAndAdminCostsMinor;
  const budgetedProfitMinor =
    salesRevenueMinor -
    variableManufacturingCostsMinor -
    input.fixedManufacturingCostsMinor -
    variableSellingCostsMinor -
    input.fixedSellingAndAdminCostsMinor;
  const cashCollectionsMinor = Math.round(
    (salesRevenueMinor * input.collectionRatePercent) / 100
  );
  const cashPaymentsMinor = Math.round(
    ((materialsPurchasesMinor +
      productionUnits * input.variableConversionCostPerUnitMinor +
      input.fixedManufacturingCostsMinor +
      variableSellingCostsMinor +
      input.fixedSellingAndAdminCostsMinor) *
      input.paymentRatePercent) /
      100
  );
  const variableCostsMinor =
    variableManufacturingCostsMinor + variableSellingCostsMinor;

  return {
    salesRevenueMinor,
    productionUnits,
    materialsPurchasesUnits,
    materialsPurchasesMinor,
    variableManufacturingCostsMinor,
    totalManufacturingCostsMinor,
    variableSellingCostsMinor,
    fixedSellingAndAdminCostsMinor: input.fixedSellingAndAdminCostsMinor,
    budgetedProfitMinor,
    cashCollectionsMinor,
    cashPaymentsMinor,
    endingCashMinor:
      input.openingCashMinor + cashCollectionsMinor - cashPaymentsMinor,
    flexibleBudgetAtSalesVolume: {
      revenueMinor: salesRevenueMinor,
      variableCostsMinor,
      contributionMinor: salesRevenueMinor - variableCostsMinor,
      fixedCostsMinor,
      operatingProfitMinor: budgetedProfitMinor
    }
  };
}

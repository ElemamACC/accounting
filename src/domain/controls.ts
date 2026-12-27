export interface ControlRoles {
  initiator: string;
  approver: string;
  payer: string;
  reconciler: string;
}

export interface SegregationAssessment {
  independent: boolean;
  conflictingRolePairs: [keyof ControlRoles, keyof ControlRoles][];
}

export function assessSegregationOfDuties(
  roles: ControlRoles
): SegregationAssessment {
  if (Object.values(roles).some((user) => !user.trim())) {
    throw new RangeError('Every control role must be assigned.');
  }
  const pairs: [keyof ControlRoles, keyof ControlRoles][] = [
    ['initiator', 'approver'],
    ['initiator', 'payer'],
    ['initiator', 'reconciler'],
    ['approver', 'payer'],
    ['approver', 'reconciler'],
    ['payer', 'reconciler']
  ];
  const conflictingRolePairs = pairs.filter(
    ([first, second]) => roles[first] === roles[second]
  );
  return {
    independent: conflictingRolePairs.length === 0,
    conflictingRolePairs
  };
}

export interface ThreeWayMatchInput {
  purchaseOrderQuantity: number;
  receivedQuantity: number;
  invoiceQuantity: number;
  purchaseOrderUnitPriceMinor: number;
  invoiceUnitPriceMinor: number;
}

export interface ThreeWayMatchResult {
  matched: boolean;
  exceptions: ('quantity' | 'unit_price')[];
}

export function evaluateThreeWayMatch(
  input: ThreeWayMatchInput
): ThreeWayMatchResult {
  if (
    Object.values(input).some((value) => !Number.isSafeInteger(value) || value < 0)
  ) {
    throw new RangeError('Three-way match inputs must be non-negative integers.');
  }
  const exceptions: ThreeWayMatchResult['exceptions'] = [];
  if (
    input.purchaseOrderQuantity !== input.receivedQuantity ||
    input.receivedQuantity !== input.invoiceQuantity
  ) {
    exceptions.push('quantity');
  }
  if (input.purchaseOrderUnitPriceMinor !== input.invoiceUnitPriceMinor) {
    exceptions.push('unit_price');
  }
  return { matched: exceptions.length === 0, exceptions };
}

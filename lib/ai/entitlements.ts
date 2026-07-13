type Entitlements = {
  maxMessagesPerHour: number;
};

export const entitlementsByUserType: Record<string, Entitlements> = {
  guest: {
    maxMessagesPerHour: 9999,
  },
  regular: {
    maxMessagesPerHour: 9999,
  },
};
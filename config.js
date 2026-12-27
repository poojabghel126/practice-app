// Every system parameter and the ABES Cloud rate card live in this one file.
export const ROLL_NO = "2026b01030009";

export const PARAMS = {
  targetUtilisation: 0.7,
  minInstances: 1,
  scaleUpDelayHours: 1,
  daysPerMonth: 30,
};

export const VMS = [
  { key: "small", name: "VM Small (2 vCPU, 4 GB)", price: 4, capacity: 100 },
  { key: "medium", name: "VM Medium (4 vCPU, 8 GB)", price: 8, capacity: 200 },
  { key: "large", name: "VM Large (8 vCPU, 16 GB)", price: 16, capacity: 400 },
];

export const RATES = {
  reservedDiscount: 0.4,
  paas: { price: 6, capacity: 150 },
  saasPerUser: 150,
  onPrem: { purchase: 240000, months: 36, upkeepPerMonth: 3000, capacity: 400 },
  storagePerGb: 2,
  transferPerGb: 5,
};

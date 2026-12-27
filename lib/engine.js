import { PARAMS, VMS, RATES } from "../config";

export const TEMPLATES = {
  "college ERP": [5,5,5,5,5,10,30,80,200,300,320,280,200,260,300,250,180,100,60,50,40,20,10,5],
  "food delivery": [40,20,10,10,10,20,50,90,120,150,220,400,500,350,180,150,180,300,500,600,550,350,180,80],
};

const HOURS_PER_MONTH = 24 * PARAMS.daysPerMonth;
const sum = (list) => list.reduce((a, b) => a + b, 0);
const round = (n) => Math.round(n * 100) / 100;

// Instances needed = ceiling(rps / (capacity x target utilisation)), never below the minimum
export function needed(rps, capacity) {
  return Math.max(PARAMS.minInstances, Math.ceil(rps / (capacity * PARAMS.targetUtilisation)));
}

// Checks the input and returns a clean copy, or throws a readable error
export function clean(body) {
  const number = (value, label) => {
    const n = Number(value);
    if (value === "" || value === null || !Number.isFinite(n) || n < 0 || n > 1e7) {
      throw new Error(`${label} must be a number from 0 to 1,00,00,000`);
    }
    return n;
  };
  if (!body || !Array.isArray(body.traffic) || body.traffic.length !== 24) {
    throw new Error("traffic must be a list of 24 values (requests per second)");
  }
  return {
    name: String(body.name || "My workload").slice(0, 60),
    users: number(body.users, "users"),
    traffic: body.traffic.map((v, h) => number(v, `traffic hour ${h}`)),
    storageGb: number(body.storageGb, "storageGb"),
    transferGb: number(body.transferGb, "transferGb"),
    osControl: Boolean(body.osControl),
    onCampus: Boolean(body.onCampus),
    shared: Boolean(body.shared),
  };
}

// Instances actually serving each hour, because new ones start only from the next hour.
// maxStep is how many can be added at once (PaaS adds one at a time).
function serving(need, maxStep) {
  const result = [];
  let previousNeed = need[23];
  let previous = need[23];
  // run two days so that hour 0 follows on from the previous night
  for (let i = 0; i < 48; i++) {
    const h = i % 24;
    const ready = maxStep === Infinity ? previousNeed : previous + maxStep;
    previous = Math.min(need[h], ready);
    previousNeed = need[h];
    if (i >= 24) result.push(previous);
  }
  return result;
}

export function simulate(traffic, price, capacity, maxStep = Infinity) {
  const need = traffic.map((r) => needed(r, capacity));
  const peak = Math.max(...need);
  const run = serving(need, maxStep);
  const fixedHours = peak * 24;
  const scaledHours = sum(need);
  return {
    need,
    serving: run,
    peak,
    wastePercent: round(((fixedHours - scaledHours) / fixedHours) * 100),
    savedPerMonth: round((fixedHours - scaledHours) * price * PARAMS.daysPerMonth),
    breachHours: need.map((n, h) => (run[h] < n ? h : null)).filter((h) => h !== null),
  };
}

function cheapest(list) {
  return list.reduce((best, item) => (item.compute < best.compute ? item : best));
}

export function estimate(input) {
  const { traffic, users, storageGb, transferGb } = input;
  const days = PARAMS.daysPerMonth;
  const storage = storageGb * RATES.storagePerGb;
  const transfer = transferGb * RATES.transferPerGb;
  const reservedRate = 1 - RATES.reservedDiscount;

  const onDemand = cheapest(VMS.map((vm) => {
    const need = traffic.map((r) => needed(r, vm.capacity));
    return { vm, compute: sum(need) * vm.price * days };
  }));

  const reserved = cheapest(VMS.map((vm) => {
    const count = Math.max(...traffic.map((r) => needed(r, vm.capacity)));
    return { vm, count, compute: round(count * vm.price * reservedRate * HOURS_PER_MONTH) };
  }));

  // Mixed plan: try every number of reserved instances, the rest on-demand
  const mixes = [];
  for (const vm of VMS) {
    const need = traffic.map((r) => needed(r, vm.capacity));
    for (let base = 0; base <= Math.max(...need); base++) {
      const reservedCost = base * vm.price * reservedRate * HOURS_PER_MONTH;
      const extra = sum(need.map((n) => Math.max(0, n - base))) * vm.price * days;
      mixes.push({ vm, base, compute: round(reservedCost + extra) });
    }
  }
  const mixed = cheapest(mixes);

  const paasNeed = traffic.map((r) => needed(r, RATES.paas.capacity));
  const paasCompute = sum(paasNeed) * RATES.paas.price * days;

  const { purchase, months, upkeepPerMonth, capacity } = RATES.onPrem;
  const servers = Math.max(...traffic.map((r) => needed(r, capacity)));
  const onPremCompute = round(servers * (purchase / months + upkeepPerMonth));

  const row = (key, label, detail, compute, s = storage, t = transfer) => ({
    key, label, detail, compute, storage: s, transfer: t, total: round(compute + s + t),
  });

  const options = [
    row("onDemand", "On-demand IaaS", `${onDemand.vm.name}, autoscaled`, onDemand.compute),
    row("reserved", "Reserved IaaS", `${reserved.count} x ${reserved.vm.name}, all month`, reserved.compute),
    row("paas", "PaaS", "autoscaled app instances", paasCompute),
    row("saas", "SaaS", `${users} users`, users * RATES.saasPerUser, 0, 0),
    row("onPrem", "On-premise", `${servers} server(s)`, onPremCompute, 0, 0),
  ];
  const mixedPlan = row("mixed", "Mixed plan", `${mixed.base} reserved + on-demand peaks, ${mixed.vm.name}`, mixed.compute);

  // Break-even: cumulative money spent, month by month
  const cloudMonthly = mixedPlan.total;
  const breakEven = Array.from({ length: months }, (_, i) => ({
    month: i + 1,
    cloud: round(cloudMonthly * (i + 1)),
    onPrem: servers * (purchase + upkeepPerMonth * (i + 1)),
  }));
  const breakEvenMonth = breakEven.find((m) => m.onPrem < m.cloud)?.month ?? null;

  const iaas = simulate(traffic, onDemand.vm.price, onDemand.vm.capacity);
  const paas = simulate(traffic, RATES.paas.price, RATES.paas.capacity, 1);

  return {
    options,
    mixedPlan,
    recommendation: recommend(input, options),
    elasticity: { iaas: { ...iaas, vm: onDemand.vm.name }, paas },
    breakEven,
    breakEvenMonth,
  };
}

export const RULES = {
  service: [
    "If OS-level control is needed, choose IaaS.",
    "Otherwise, if data may leave campus and SaaS costs less per month than PaaS, choose SaaS.",
    "Otherwise choose PaaS.",
  ],
  deployment: [
    "If data must stay on campus and the peak traffic is at least 2 times the average, choose Hybrid.",
    "If data must stay on campus, choose Private.",
    "Otherwise, if several organisations share the system, choose Community.",
    "Otherwise choose Public.",
  ],
};

export function recommend(input, options) {
  const total = (key) => options.find((o) => o.key === key).total;
  const average = sum(input.traffic) / 24;
  const peak = Math.max(...input.traffic);
  let service, serviceReason, deployment, deploymentReason;

  if (input.osControl) {
    service = "IaaS";
    serviceReason = "You need OS-level control, which only IaaS gives.";
  } else if (!input.onCampus && total("saas") < total("paas")) {
    service = "SaaS";
    serviceReason = `No OS control is needed and SaaS (₹${total("saas")}) is cheaper than PaaS (₹${total("paas")}).`;
  } else {
    service = "PaaS";
    serviceReason = input.onCampus
      ? "No OS control is needed, and SaaS is ruled out because data must stay on campus."
      : "No OS control is needed, and PaaS costs no more than SaaS.";
  }

  if (input.onCampus && peak >= 2 * average) {
    deployment = "Hybrid";
    deploymentReason = "Data stays on campus (private part), and the sharp peaks can burst to the public cloud.";
  } else if (input.onCampus) {
    deployment = "Private";
    deploymentReason = "Data must stay on campus and the load is fairly steady.";
  } else if (input.shared) {
    deployment = "Community";
    deploymentReason = "Several organisations with common needs share the system.";
  } else {
    deployment = "Public";
    deploymentReason = "No rule keeps data on campus, so use pay-as-you-go public cloud.";
  }
  return { service, serviceReason, deployment, deploymentReason };
}

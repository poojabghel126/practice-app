import { RULES } from "@/lib/engine";

const assumptions = [
  "Instances needed = ceiling(requests per second / (capacity x 0.7)), never below 1.",
  "A month is 30 days with the same 24-hour curve every day.",
  "On-demand IaaS and PaaS are billed for the instances needed in each hour.",
  "The cheapest VM size is picked for each IaaS plan.",
  "Reserved instances are sized for the peak and charged for all 720 hours at 40% off.",
  "IaaS can add many instances at once and PaaS only one. Both serve from the next hour. Scaling down is immediate.",
  "An SLA breach hour is an hour with fewer instances serving than needed.",
  "SaaS includes storage and transfer. On-premise has no cloud storage or transfer charges.",
];

function List({ title, items }) {
  return (
    <>
      <h2 className="mt-6 text-xl font-bold">{title}</h2>
      <ol className="ml-6 mt-2 list-decimal">{items.map((i) => <li key={i}>{i}</li>)}</ol>
    </>
  );
}

export default function How() {
  return (
    <>
      <h1 className="text-2xl font-bold">How we decide</h1>
      <List title="Service model rules (first match wins)" items={RULES.service} />
      <List title="Deployment model rules (first match wins)" items={RULES.deployment} />
      <List title="Cost and scaling assumptions" items={assumptions} />
    </>
  );
}

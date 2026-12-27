const money = (n) => "₹" + Math.round(n).toLocaleString("en-IN");

// Grey bar = fixed for peak, blue = needed, red mark = SLA breach
function Chart({ title, data }) {
  return (
    <div className="mt-4">
      <h3 className="font-semibold">{title}</h3>
      <div className="mt-2 flex h-40 items-end gap-1">
        {data.need.map((n, h) => (
          <div key={h} className="relative h-full flex-1 bg-gray-500/30" title={`Hour ${h}: needed ${n}, serving ${data.serving[h]}`}>
            <div
              className={`absolute bottom-0 w-full ${data.serving[h] < n ? "bg-red-500" : "bg-blue-500"}`}
              style={{ height: `${(n / data.peak) * 100}%` }}
            />
          </div>
        ))}
      </div>
      <div className="flex justify-between text-xs"><span>Hour 0</span><span>Peak: {data.peak} instances</span><span>Hour 23</span></div>
      <p className="mt-1 text-sm">
        Over-provisioning waste if fixed at peak: <b>{data.wastePercent}%</b> · Saved by scaling: <b>{money(data.savedPerMonth)}</b> a month ·
        SLA breach hours: <b>{data.breachHours.length ? data.breachHours.join(", ") : "none"}</b>
      </p>
    </div>
  );
}

function BreakEven({ data, month }) {
  const max = Math.max(...data.flatMap((d) => [d.cloud, d.onPrem]), 1);
  const line = (key) => data.map((d, i) => `${(i / (data.length - 1)) * 600},${160 - (d[key] / max) * 150}`).join(" ");
  return (
    <div className="mt-6">
      <h2 className="text-xl font-bold">Break-even (36 months)</h2>
      <svg viewBox="0 0 600 160" className="mt-2 w-full border">
        <polyline points={line("cloud")} fill="none" stroke="#3b82f6" strokeWidth="3" />
        <polyline points={line("onPrem")} fill="none" stroke="#f97316" strokeWidth="3" />
      </svg>
      <p className="text-sm">
        Blue: cloud (mixed plan) · Orange: on-premise. {month ? `On-premise becomes cheaper in month ${month}.` : "On-premise does not become cheaper within 36 months."}
      </p>
    </div>
  );
}

export default function Results({ result }) {
  const { recommendation: r, options, mixedPlan, elasticity } = result;
  return (
    <section className="mt-8">
      <div className="rounded border p-4">
        <p className="text-xl">Recommended: <b>{r.service}</b> on <b>{r.deployment}</b> cloud</p>
        <p className="mt-1">{r.serviceReason}</p>
        <p>{r.deploymentReason}</p>
      </div>

      <h2 className="mt-6 text-xl font-bold">Monthly cost (30 days)</h2>
      <div className="overflow-x-auto">
        <table className="mt-2 w-full text-left text-sm">
          <thead>
            <tr className="border-b"><th className="py-1">Option</th><th>Compute</th><th>Storage</th><th>Transfer</th><th>Total</th></tr>
          </thead>
          <tbody>
            {[...options, mixedPlan].map((o) => (
              <tr key={o.key} className="border-b">
                <td className="py-1">{o.label}<div className="text-xs opacity-70">{o.detail}</div></td>
                <td>{money(o.compute)}</td><td>{money(o.storage)}</td><td>{money(o.transfer)}</td><td><b>{money(o.total)}</b></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <h2 className="mt-6 text-xl font-bold">Elasticity simulator</h2>
      <p className="text-sm">Grey: fixed for peak · Blue: instances needed · Red: hour with an SLA breach</p>
      <Chart title={`IaaS: ${elasticity.iaas.vm}`} data={elasticity.iaas} />
      <Chart title="PaaS (adds one instance per hour)" data={elasticity.paas} />

      <BreakEven data={result.breakEven} month={result.breakEvenMonth} />
    </section>
  );
}

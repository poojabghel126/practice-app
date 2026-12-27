"use client";
import Link from "next/link";
import { useState } from "react";
import { TEMPLATES } from "@/lib/engine";
import Results from "./components/Results";

const box = "mt-1 w-full rounded border bg-transparent p-2";

export default function Home() {
  const [form, setForm] = useState({
    name: "My workload", users: 100, storageGb: 50, transferGb: 100,
    osControl: false, onCampus: false, shared: false,
    traffic: TEMPLATES["college ERP"],
  });
  const [result, setResult] = useState(null);
  const [savedId, setSavedId] = useState("");
  const [error, setError] = useState("");

  const set = (key, value) => {
    setForm({ ...form, [key]: value });
    setResult(null);
    setSavedId("");
  };

  async function send(url) {
    setError("");
    try {
      const response = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error);
      return data;
    } catch (e) {
      setError(e.message);
      return null;
    }
  }

  const calculate = async () => setResult(await send("/api/estimate"));
  const save = async () => setSavedId((await send("/api/scenarios"))?.id || "");

  const field = (key, label, type = "number") => (
    <label className="block">
      {label}
      <input type={type} min="0" className={box} value={form[key]} onChange={(e) => set(key, e.target.value)} />
    </label>
  );

  const check = (key, label) => (
    <label className="flex gap-2">
      <input type="checkbox" checked={form[key]} onChange={(e) => set(key, e.target.checked)} />
      {label}
    </label>
  );

  return (
    <>
      <h1 className="text-2xl font-bold">How should you run your workload?</h1>
      <div className="mt-4 grid gap-4 sm:grid-cols-2">
        {field("name", "Scenario name", "text")}
        {field("users", "Users")}
        {field("storageGb", "Storage (GB)")}
        {field("transferGb", "Data transfer out per month (GB)")}
      </div>
      <div className="mt-4 space-y-2">
        {check("osControl", "OS-level control is needed")}
        {check("onCampus", "Data must stay on campus")}
        {check("shared", "Shared by several colleges or organisations")}
      </div>

      <h2 className="mt-6 font-bold">Traffic over 24 hours (requests per second)</h2>
      <div className="mt-2 flex gap-2 print:hidden">
        {Object.keys(TEMPLATES).map((t) => (
          <button key={t} className="rounded border px-3 py-1" onClick={() => set("traffic", TEMPLATES[t])}>{t}</button>
        ))}
      </div>
      <div className="mt-2 grid grid-cols-4 gap-2 sm:grid-cols-8">
        {form.traffic.map((value, h) => (
          <label key={h} className="text-xs">
            Hour {h}
            <input type="number" min="0" className={box} value={value}
              onChange={(e) => set("traffic", form.traffic.map((v, i) => (i === h ? e.target.value : v)))} />
          </label>
        ))}
      </div>

      <div className="mt-6 flex flex-wrap gap-3 print:hidden">
        <button className="rounded bg-blue-600 px-4 py-2 text-white" onClick={calculate}>Calculate</button>
        <button className="rounded border px-4 py-2" onClick={save}>Save scenario</button>
        {result && <button className="rounded border px-4 py-2" onClick={() => window.print()}>Export PDF</button>}
      </div>
      {error && <p className="mt-3 text-red-500">{error}</p>}
      {savedId && <p className="mt-3">Saved. Share this link: <Link className="underline" href={`/scenario/${savedId}`}>/scenario/{savedId}</Link></p>}
      {result && <Results result={result} />}
    </>
  );
}

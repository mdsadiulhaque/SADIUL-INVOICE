"use client";
import { useEffect, useState } from "react";
import { currencies, Currency, inWords } from "../lib/words";

type Item = { desc: string; qty: number; unit: string; price: number };
type Doc = { type: "EXP" | "MR"; no: string; date: string; party: string; address: string; category: string; method: string; ref: string; purpose: string; remarks: string; discount: number; vat: number; extra: number; items: Item[] };
type Company = { name: string; address: string; contact: string; logo: string; currency: Currency; mark: boolean; opacity: number; size: number };

const KEY = "sadiul-invoice";
const company0: Company = { name: "", address: "", contact: "", logo: "", currency: "BDT", mark: true, opacity: 8, size: 65 };
const item0: Item = { desc: "", qty: 1, unit: "pcs", price: 0 };
const categories = ["Office Rent","Electricity Bill","Internet Bill","Employee Salary","Transportation","Food & Refreshment","Stationery","Printing","Marketing","Maintenance","Product Purchase","Delivery Charge","Other Expenses"];

function nextNo(type: Doc["type"], docs: Doc[]) {
  const p = `${type}-${new Date().getFullYear()}-`;
  const max = Math.max(0, ...docs.filter(d => d.no.startsWith(p)).map(d => Number(d.no.slice(p.length)) || 0));
  return p + String(max + 1).padStart(4, "0");
}
function blank(type: Doc["type"], docs: Doc[]): Doc {
  const t = new Date(); t.setMinutes(t.getMinutes() - t.getTimezoneOffset());
  return { type, no: nextNo(type, docs), date: t.toISOString().slice(0, 10), party: "", address: "", category: categories[0], method: "Cash", ref: "", purpose: "", remarks: "", discount: 0, vat: 0, extra: 0, items: [{ ...item0 }] };
}
function totals(d: Doc) {
  const sub = d.items.reduce((s, i) => s + i.qty * i.price, 0);
  return { sub, total: Math.max(0, sub - d.discount + d.vat + d.extra) };
}
const num = (v: string) => Math.max(0, Number(v) || 0);

export default function Page() {
  const [co, setCo] = useState(company0);
  const [docs, setDocs] = useState<Doc[]>([]);
  const [d, setD] = useState<Doc | null>(null);
  const [copies, setCopies] = useState("both");
  const [msg, setMsg] = useState("");
  const [canSave, setCanSave] = useState(true);

  useEffect(() => {
    let saved: Doc[] = [];
    try {
      const s = JSON.parse(localStorage.getItem(KEY) || "null");
      if (s) { saved = s.docs; setCo(s.co); setDocs(s.docs); }
    } catch { setCanSave(false); setMsg("Saved data could not be read. Saving is off to protect it."); }
    setD(blank("EXP", saved));
  }, []);

  if (!d) return null;

  function persist(c: Company, list: Doc[]) {
    if (!canSave) return false;
    try { localStorage.setItem(KEY, JSON.stringify({ co: c, docs: list })); return true; }
    catch { setMsg("Browser storage is full or blocked. Nothing was saved."); return false; }
  }
  const company = (p: Partial<Company>) => { const c = { ...co, ...p }; setCo(c); persist(c, docs); };
  const set = (p: Partial<Doc>) => setD({ ...d, ...p });
  const row = (n: number, p: Partial<Item>) => set({ items: d.items.map((i, x) => x === n ? { ...i, ...p } : i) });
  const problem = () => !co.name.trim() ? "Enter the company name." : !d.no.trim() ? "Enter a document number." : !d.date ? "Choose a date." : !d.party.trim() ? "Enter the recipient or customer name." : d.items.some(i => !i.desc.trim()) ? "Every item needs a description." : totals(d).total <= 0 ? "The total must be more than zero." : "";

  function save() {
    const err = problem(); if (err) return setMsg(err);
    const old = docs.find(x => x.no === d!.no);
    if (old && !confirm(`${d!.no} already exists. Replace it?`)) return;
    const list = [d!, ...docs.filter(x => x.no !== d!.no)];
    if (persist(co, list)) { setDocs(list); setMsg(`${d!.no} saved.`); }
  }
  function print() {
    const err = problem();
    if (err && !confirm(`${err} Print anyway?`)) return;
    window.print();
  }
  function logo(f?: File) {
    if (!f) return;
    if (!/^image\/(png|jpeg|webp)$/.test(f.type) || f.size > 1_000_000) return setMsg("Use a PNG, JPG or WebP logo under 1 MB.");
    const r = new FileReader(); r.onload = () => company({ logo: String(r.result) }); r.readAsDataURL(f);
  }

  const sym = currencies[co.currency][0];
  const money = (n: number) => sym + " " + n.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const { sub, total } = totals(d);
  const exp = d.type === "EXP";
  const field = (label: string, value: string, on: (v: string) => void, max = 60, type = "text") =>
    <label>{label}<input type={type} value={value} maxLength={max} onChange={e => on(e.target.value)} /></label>;

  const copy = (title: string) => (
    <section className="copy" key={title}>
      {co.mark && co.logo && <img className="mark" src={co.logo} alt="" style={{ opacity: co.opacity / 100, width: co.size + "%", height: co.size + "%" }} />}
      <header>
        {co.logo && <img src={co.logo} alt="logo" />}
        <div><h2>{co.name || "Company Name"}</h2><p>{co.address}</p><p>{co.contact}</p></div>
        <b>{title}</b>
      </header>
      <h3>{exp ? "Expense Voucher" : "Money Receipt"}</h3>
      <div className="meta">
        <span>No: <b>{d.no}</b></span><span>Date: {d.date}</span>
        <span>{exp ? "Paid to" : "Received from"}: <b>{d.party}</b></span><span>Payment: {d.method} {d.ref}</span>
        <span>Address: {d.address}</span><span>{exp ? "Category: " + d.category : "Purpose: " + d.purpose}</span>
      </div>
      <table>
        <thead><tr><th>SL</th><th>Description</th><th>Qty</th><th>Unit</th><th>Price</th><th>Total</th></tr></thead>
        <tbody>{d.items.map((i, n) => <tr key={n}><td>{n + 1}</td><td>{i.desc}</td><td>{i.qty}</td><td>{i.unit}</td><td>{money(i.price)}</td><td>{money(i.qty * i.price)}</td></tr>)}</tbody>
      </table>
      <p className="sum">Subtotal {money(sub)} | Discount {money(d.discount)} | VAT {money(d.vat)} | Charges {money(d.extra)}<br /><b>Grand Total: {money(total)}</b></p>
      <p><b>In words:</b> {inWords(total, co.currency)}</p>
      <p>Remarks: {d.remarks}</p>
      <footer>{(exp ? ["Prepared By","Approved By","Received By"] : ["Received By","Authorized Signature"]).map(s => <span key={s}>{s}</span>)}</footer>
    </section>
  );

  return (
    <main>
      <div className="form">
        <h1>SADIUL INVOICE</h1>
        <nav>{(["EXP","MR"] as const).map(t => <button key={t} className={d.type === t ? "on" : ""} onClick={() => d.type !== t && confirm("Start a new document? Unsaved entries will be lost.") && setD(blank(t, docs))}>{t === "EXP" ? "Expense Voucher" : "Money Receipt"}</button>)}</nav>
        <details open={!co.name}><summary>Company and watermark</summary>
          {field("Company name", co.name, v => company({ name: v }))}
          {field("Address", co.address, v => company({ address: v }), 90)}
          {field("Phone, email, website", co.contact, v => company({ contact: v }), 90)}
          <label>Logo<input type="file" accept=".png,.jpg,.jpeg,.webp" onChange={e => logo(e.target.files?.[0])} /></label>
          <label>Currency<select value={co.currency} onChange={e => company({ currency: e.target.value as Currency })}>{Object.keys(currencies).map(c => <option key={c}>{c}</option>)}</select></label>
          <label><span><input type="checkbox" checked={co.mark} onChange={e => company({ mark: e.target.checked })} /> Show watermark</span></label>
          <label>Opacity {co.opacity}%<input type="range" min={3} max={15} value={co.opacity} onChange={e => company({ opacity: +e.target.value })} /></label>
          <label>Size {co.size}%<input type="range" min={30} max={90} value={co.size} onChange={e => company({ size: +e.target.value })} /></label>
          <button onClick={() => company({ mark: true, opacity: 8, size: 65 })}>Reset watermark</button>
        </details>
        {field("Number", d.no, v => set({ no: v }), 24)}
        {field("Date", d.date, v => set({ date: v }), 10, "date")}
        {field(exp ? "Paid to" : "Received from", d.party, v => set({ party: v }))}
        {field("Their address", d.address, v => set({ address: v }))}
        {exp ? <label>Category<select value={d.category} onChange={e => set({ category: e.target.value })}>{categories.map(c => <option key={c}>{c}</option>)}</select></label> : field("Payment purpose", d.purpose, v => set({ purpose: v }))}
        <label>Payment method<select value={d.method} onChange={e => set({ method: e.target.value })}>{["Cash","Bank Transfer","Mobile Banking","Cheque","Card","Other"].map(c => <option key={c}>{c}</option>)}</select></label>
        {field("Transaction reference", d.ref, v => set({ ref: v }), 30)}
        <h4>Items (up to 5)</h4>
        {d.items.map((i, n) => <div className="item" key={n}>
          {field("Description", i.desc, v => row(n, { desc: v }), 45)}
          {field("Qty", String(i.qty), v => row(n, { qty: num(v) }), 8, "number")}
          {field("Unit", i.unit, v => row(n, { unit: v }), 8)}
          {field("Unit price", String(i.price), v => row(n, { price: num(v) }), 12, "number")}
          {d.items.length > 1 && <button onClick={() => set({ items: d.items.filter((_, x) => x !== n) })}>Remove</button>}
        </div>)}
        {d.items.length < 5 && <button onClick={() => set({ items: [...d.items, { ...item0 }] })}>Add item</button>}
        {(["discount","vat","extra"] as const).map(k => <div key={k}>{field({ discount: "Discount", vat: "VAT amount", extra: "Additional charges" }[k], String(d[k]), v => set({ [k]: num(v) }), 12, "number")}</div>)}
        {field("Remarks", d.remarks, v => set({ remarks: v }), 80)}
        <label>Print<select value={copies} onChange={e => setCopies(e.target.value)}><option value="both">Both copies</option><option value="office">Office copy only</option><option value="customer">Customer copy only</option></select></label>
        <nav><button onClick={save}>Save</button><button onClick={print}>Print / Save as PDF</button><button onClick={() => confirm("Clear the form?") && setD(blank(d.type, docs))}>New</button></nav>
        <p role="status">{msg}</p>
        <h4>History</h4>
        {!docs.length && <p>Save a document and it appears here.</p>}
        {docs.map(x => <nav key={x.no}>
          <button onClick={() => setD(x)}>{x.no} {x.party}</button>
          <button onClick={() => { if (!confirm(`Delete ${x.no}?`)) return; const l = docs.filter(y => y.no !== x.no); if (persist(co, l)) setDocs(l); }}>Delete</button>
        </nav>)}
      </div>
      <div className="preview"><div className="sheet">
        {copies !== "customer" && copy("OFFICE COPY")}
        {copies !== "office" && copy("CUSTOMER COPY")}
      </div></div>
    </main>
  );
}

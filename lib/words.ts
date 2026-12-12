const a = ["", "One","Two","Three","Four","Five","Six","Seven","Eight","Nine","Ten","Eleven","Twelve","Thirteen","Fourteen","Fifteen","Sixteen","Seventeen","Eighteen","Nineteen"];
const b = ["","","Twenty","Thirty","Forty","Fifty","Sixty","Seventy","Eighty","Ninety"];
function say(n: number): string {
  if (n < 20) return a[n];
  if (n < 100) return `${b[Math.floor(n / 10)]} ${a[n % 10]}`.trim();
  for (const [v, w] of [[1e9,"Billion"],[1e6,"Million"],[1e3,"Thousand"],[100,"Hundred"]] as const)
    if (n >= v) return `${say(Math.floor(n / v))} ${w} ${say(n % v)}`.trim();
  return "";
}
export const currencies = { BDT:["৳","Taka","Paisa"], USD:["$","Dollars","Cents"], INR:["₹","Rupees","Paise"], EUR:["€","Euros","Cents"], GBP:["£","Pounds","Pence"] } as const;
export type Currency = keyof typeof currencies;
export function inWords(amount: number, c: Currency) {
  const t = Math.round(amount * 100), whole = Math.floor(t / 100), part = t % 100;
  return `${say(whole) || "Zero"} ${currencies[c][1]}${part ? ` and ${say(part)} ${currencies[c][2]}` : ""} Only.`;
}

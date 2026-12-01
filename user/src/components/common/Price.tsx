import TakaIcon from "./TakaIcon";

interface PriceProps {
  amount: number | string;
  className?: string;
  iconClassName?: string;
}

export default function Price({ amount, className = "", iconClassName = "" }: PriceProps) {
  let displayValue = "";
  
  if (typeof amount === "number") {
    displayValue = amount.toLocaleString();
  } else if (typeof amount === "string") {
    // Strip "TK " or "TK" prefix if present
    displayValue = amount.replace(/^TK\s*/i, "");
  }
  
  return (
    <span className={`inline-flex items-center gap-0.5 font-numbers ${className}`}>
      <TakaIcon className={`w-[1em] h-[1em] shrink-0 align-middle -mt-[0.08em] ${iconClassName}`} />
      <span>{displayValue}</span>
    </span>
  );
}

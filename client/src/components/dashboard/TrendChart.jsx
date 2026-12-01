import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { formatCompact, formatPrice } from "@/lib/format";

function ChartTooltip({ active, payload, label }) {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-xl border bg-card px-3 py-2 text-sm shadow-lg">
      <p className="text-xs text-muted-foreground">{label}</p>
      <p className="font-bold">{formatPrice(payload[0].value)}</p>
    </div>
  );
}

/** 30-day money trend with the Bazaaro gradient fill. */
export default function TrendChart({ data, dataKey, height = 260 }) {
  return (
    <div style={{ height }} className="w-full">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data} margin={{ top: 8, right: 8, left: -8, bottom: 0 }}>
          <defs>
            <linearGradient id={`bz-fill-${dataKey}`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#e6197a" stopOpacity={0.35} />
              <stop offset="100%" stopColor="#ff8a00" stopOpacity={0.02} />
            </linearGradient>
            <linearGradient id={`bz-stroke-${dataKey}`} x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor="#e6197a" />
              <stop offset="100%" stopColor="#ff8a00" />
            </linearGradient>
          </defs>
          <CartesianGrid vertical={false} stroke="var(--border)" strokeDasharray="4 4" />
          <XAxis
            dataKey="label"
            tickLine={false}
            axisLine={false}
            interval="preserveStartEnd"
            minTickGap={24}
            tick={{ fontSize: 11, fill: "var(--muted-foreground)" }}
          />
          <YAxis
            tickLine={false}
            axisLine={false}
            width={48}
            tickFormatter={(v) => `₹${formatCompact(v)}`}
            tick={{ fontSize: 11, fill: "var(--muted-foreground)" }}
          />
          <Tooltip content={<ChartTooltip />} cursor={{ stroke: "var(--primary)", strokeOpacity: 0.3 }} />
          <Area
            type="monotone"
            dataKey={dataKey}
            stroke={`url(#bz-stroke-${dataKey})`}
            strokeWidth={3}
            fill={`url(#bz-fill-${dataKey})`}
            activeDot={{ r: 5, fill: "#e6197a", stroke: "white", strokeWidth: 2 }}
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}

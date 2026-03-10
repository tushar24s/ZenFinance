"use client";

import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

import { CATEGORY_COLORS } from "@/lib/constants";
import { convertFromUSD, type CurrencyCode } from "@/lib/currency";
import { formatCurrency, formatDateLabel } from "@/lib/utils";

type SparklinePoint = {
  date: string;
  value: number;
};

type SpendingPoint = {
  date: string;
  expense: number;
};

type CategoryPoint = {
  category: string;
  value: number;
};

type IncomeExpensePoint = {
  date: string;
  income: number;
  expense: number;
};

const tooltipStyle = {
  backgroundColor: "#111217",
  border: "1px solid rgba(255,255,255,0.15)",
  borderRadius: 12,
  color: "#fafafa",
};

function isValidNumber(value: unknown) {
  return Number.isFinite(typeof value === "number" ? value : Number(value));
}

function toCurrency(value: unknown, currency: CurrencyCode) {
  const normalized = typeof value === "number" ? value : Number(value ?? 0);
  return formatCurrency(Number.isFinite(normalized) ? normalized : 0, currency);
}

function toCompactCurrency(value: unknown, currency: CurrencyCode) {
  const normalizedUSD = typeof value === "number" ? value : Number(value ?? 0);
  const normalized = Number.isFinite(normalizedUSD) ? convertFromUSD(normalizedUSD, currency) : 0;

  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency,
    notation: "compact",
    maximumFractionDigits: 1,
  }).format(normalized);
}

function toSafeDateLabel(value: string) {
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) {
    return "";
  }

  return formatDateLabel(value);
}

function toSafeMonthLabel(value: string) {
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) {
    return "";
  }

  return new Intl.DateTimeFormat("en-US", { month: "short" }).format(parsed);
}

function formatISODate(date: Date) {
  return date.toISOString().slice(0, 10);
}

function buildSparklineFallback(): SparklinePoint[] {
  const base = new Date();
  base.setHours(0, 0, 0, 0);

  return Array.from({ length: 30 }, (_, index) => {
    const next = new Date(base);
    next.setDate(base.getDate() - (29 - index));
    return {
      date: formatISODate(next),
      value: 0,
    };
  });
}

function buildSpendingFallback(): SpendingPoint[] {
  const base = new Date();
  base.setHours(0, 0, 0, 0);

  return Array.from({ length: 30 }, (_, index) => {
    const next = new Date(base);
    next.setDate(base.getDate() - (29 - index));
    return {
      date: formatISODate(next),
      expense: 0,
    };
  });
}

function buildIncomeExpenseFallback(): IncomeExpensePoint[] {
  const base = new Date();
  base.setDate(1);
  base.setHours(0, 0, 0, 0);

  return Array.from({ length: 6 }, (_, index) => {
    const next = new Date(base);
    next.setMonth(base.getMonth() - (5 - index));
    return {
      date: formatISODate(next),
      income: 0,
      expense: 0,
    };
  });
}

function ChartEmptyState({ message }: { message: string }) {
  return (
    <div className="pointer-events-none absolute inset-x-4 bottom-4 top-4 flex items-center justify-center">
      <div className="rounded-full border border-[color:var(--line)] bg-[color:var(--panel)]/90 px-4 py-2 text-xs text-[color:var(--muted)] shadow-lg backdrop-blur-xl">
        {message}
      </div>
    </div>
  );
}

export function NetWorthSparkline({ data }: { data: SparklinePoint[] }) {
  const chartData = data.length > 0 ? data : buildSparklineFallback();

  return (
    <div className="relative h-24 w-full min-w-0">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={chartData} margin={{ top: 6, right: 0, left: 0, bottom: 0 }}>
          <defs>
            <linearGradient id="sparklineIncome" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="#10b981" stopOpacity={0.45} />
              <stop offset="95%" stopColor="#10b981" stopOpacity={0} />
            </linearGradient>
          </defs>
          <Area
            type="monotone"
            dataKey="value"
            stroke="#10b981"
            strokeWidth={2}
            fill="url(#sparklineIncome)"
            isAnimationActive={chartData.length > 1}
          />
        </AreaChart>
      </ResponsiveContainer>
      {data.length === 0 ? <ChartEmptyState message="Net worth history appears after your first transactions." /> : null}
    </div>
  );
}

export function SpendingAreaChart({ data, currency }: { data: SpendingPoint[]; currency: CurrencyCode }) {
  const hasData = data.some((point) => isValidNumber(point.expense) && Number(point.expense) > 0);
  const chartData = hasData ? data : buildSpendingFallback();

  return (
    <div className="relative h-72 w-full min-w-0">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={chartData} margin={{ top: 8, right: 8, left: 8, bottom: 0 }}>
          <defs>
            <linearGradient id="spendingArea" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="#fb7185" stopOpacity={0.35} />
              <stop offset="95%" stopColor="#fb7185" stopOpacity={0} />
            </linearGradient>
          </defs>
          <CartesianGrid vertical={false} stroke="rgba(255,255,255,0.06)" />
          <XAxis
            dataKey="date"
            tickFormatter={toSafeDateLabel}
            stroke="#71717a"
            fontSize={12}
            tickLine={false}
            axisLine={false}
          />
          <YAxis
            width={72}
            stroke="#71717a"
            fontSize={12}
            tickLine={false}
            axisLine={false}
            tickFormatter={(value) => toCompactCurrency(value, currency)}
          />
          <Tooltip
            contentStyle={tooltipStyle}
            formatter={(value) => toCurrency(value, currency)}
            labelFormatter={(label) => toSafeDateLabel(String(label))}
          />
          <Area
            type="monotone"
            dataKey="expense"
            name="Spending"
            stroke="#fb7185"
            strokeWidth={2}
            fill="url(#spendingArea)"
            isAnimationActive={chartData.length > 1}
          />
        </AreaChart>
      </ResponsiveContainer>
      {!hasData ? <ChartEmptyState message="No spending tracked yet. Add expenses to populate this graph." /> : null}
    </div>
  );
}

export function SpendingDonutChart({ data, currency }: { data: CategoryPoint[]; currency: CurrencyCode }) {
  const hasData = data.some((item) => isValidNumber(item.value) && Number(item.value) > 0);
  const chartData = hasData ? data : [{ category: "No Data", value: 1 }];

  return (
    <div className="relative h-72 w-full min-w-0">
      <ResponsiveContainer width="100%" height="100%">
        <PieChart>
          <Pie
            data={chartData}
            dataKey="value"
            nameKey="category"
            innerRadius={70}
            outerRadius={110}
            cornerRadius={10}
            paddingAngle={3}
            isAnimationActive={chartData.length > 1}
          >
            {chartData.map((entry) => (
              <Cell key={entry.category} fill={hasData ? (CATEGORY_COLORS[entry.category] ?? "#94a3b8") : "#334155"} />
            ))}
          </Pie>
          {hasData ? (
            <Tooltip
              contentStyle={tooltipStyle}
              formatter={(value, _name, item) => [toCurrency(value, currency), String(item.payload.category)]}
            />
          ) : null}
        </PieChart>
      </ResponsiveContainer>
      {!hasData ? <ChartEmptyState message="Your category mix will show here after expenses are added." /> : null}
    </div>
  );
}

export function IncomeExpenseBarChart({
  data,
  currency,
}: {
  data: IncomeExpensePoint[];
  currency: CurrencyCode;
}) {
  const hasData = data.some(
    (point) =>
      (isValidNumber(point.income) && Number(point.income) > 0) ||
      (isValidNumber(point.expense) && Number(point.expense) > 0),
  );
  const chartData = hasData ? data : buildIncomeExpenseFallback();

  return (
    <div className="relative h-72 w-full min-w-0">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={chartData} barSize={22} margin={{ top: 8, right: 8, left: 8, bottom: 0 }}>
          <CartesianGrid vertical={false} stroke="rgba(255,255,255,0.06)" />
          <XAxis
            dataKey="date"
            tickFormatter={(value) => toSafeMonthLabel(String(value))}
            stroke="#71717a"
            fontSize={12}
            tickLine={false}
            axisLine={false}
          />
          <YAxis
            width={72}
            stroke="#71717a"
            fontSize={12}
            tickLine={false}
            axisLine={false}
            tickFormatter={(value) => toCompactCurrency(value, currency)}
          />
          <Tooltip
            contentStyle={tooltipStyle}
            formatter={(value, name) => [toCurrency(value, currency), String(name)]}
          />
          <Bar dataKey="income" fill="#10b981" radius={[8, 8, 0, 0]} isAnimationActive={chartData.length > 0} />
          <Bar dataKey="expense" fill="#fb7185" radius={[8, 8, 0, 0]} isAnimationActive={chartData.length > 0} />
        </BarChart>
      </ResponsiveContainer>
      {!hasData ? <ChartEmptyState message="Monthly trend data appears once income or expenses are recorded." /> : null}
    </div>
  );
}

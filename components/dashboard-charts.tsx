"use client";

import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

type ChartPoint = { name: string; value: number };
type TrendPoint = { date: string; percentage: number };

export function DashboardCharts({
  sections,
  subjects,
  distribution,
  trend,
}: {
  sections: ChartPoint[];
  subjects: ChartPoint[];
  distribution: ChartPoint[];
  trend: TrendPoint[];
}) {
  const tooltipStyle = {
    borderRadius: 10,
    border: "1px solid #d9e2ef",
    fontSize: 12,
  };
  return (
    <div className="grid gap-4 xl:grid-cols-2">
      <ChartCard title="Section-wise attendance" empty={!sections.length}>
        <ResponsiveContainer width="100%" height={260}>
          <BarChart data={sections} margin={{ left: -20, right: 8 }}>
            <CartesianGrid
              strokeDasharray="3 3"
              vertical={false}
              stroke="#e8edf4"
            />
            <XAxis dataKey="name" tick={{ fontSize: 11 }} />
            <YAxis domain={[0, 100]} tick={{ fontSize: 11 }} />
            <Tooltip
              contentStyle={tooltipStyle}
              formatter={(value) => [
                `${Number(value).toFixed(1)}%`,
                "Attendance",
              ]}
            />
            <Bar dataKey="value" fill="#2563eb" radius={[6, 6, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </ChartCard>
      <ChartCard title="Subject-wise attendance" empty={!subjects.length}>
        <ResponsiveContainer width="100%" height={260}>
          <BarChart
            data={subjects}
            layout="vertical"
            margin={{ left: 8, right: 18 }}
          >
            <CartesianGrid
              strokeDasharray="3 3"
              horizontal={false}
              stroke="#e8edf4"
            />
            <XAxis type="number" domain={[0, 100]} tick={{ fontSize: 11 }} />
            <YAxis
              type="category"
              dataKey="name"
              width={100}
              tick={{ fontSize: 10 }}
            />
            <Tooltip
              contentStyle={tooltipStyle}
              formatter={(value) => [
                `${Number(value).toFixed(1)}%`,
                "Attendance",
              ]}
            />
            <Bar dataKey="value" fill="#102a4c" radius={[0, 6, 6, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </ChartCard>
      <ChartCard
        title="Present versus absent"
        empty={!distribution.some((item) => item.value > 0)}
      >
        <ResponsiveContainer width="100%" height={260}>
          <PieChart>
            <Pie
              data={distribution}
              dataKey="value"
              nameKey="name"
              innerRadius={58}
              outerRadius={92}
              paddingAngle={3}
            >
              {distribution.map((item) => (
                <Cell
                  key={item.name}
                  fill={
                    item.name === "Present (P + PC)" ? "#15803d" : "#c62828"
                  }
                />
              ))}
            </Pie>
            <Tooltip contentStyle={tooltipStyle} />
          </PieChart>
        </ResponsiveContainer>
        <div className="flex justify-center gap-5 text-xs font-semibold text-slate-600">
          <span>
            <i className="mr-2 inline-block size-2 rounded-full bg-green-700" />
            Present (P + PC)
          </span>
          <span>
            <i className="mr-2 inline-block size-2 rounded-full bg-red-700" />
            Absent
          </span>
        </div>
      </ChartCard>
      <ChartCard title="Attendance trend" empty={!trend.length}>
        <ResponsiveContainer width="100%" height={260}>
          <LineChart data={trend} margin={{ left: -20, right: 14 }}>
            <CartesianGrid
              strokeDasharray="3 3"
              vertical={false}
              stroke="#e8edf4"
            />
            <XAxis dataKey="date" tick={{ fontSize: 10 }} />
            <YAxis domain={[0, 100]} tick={{ fontSize: 11 }} />
            <Tooltip
              contentStyle={tooltipStyle}
              formatter={(value) => [
                `${Number(value).toFixed(1)}%`,
                "Attendance",
              ]}
            />
            <Line
              type="monotone"
              dataKey="percentage"
              stroke="#2563eb"
              strokeWidth={3}
              dot={{ r: 3, fill: "#2563eb" }}
            />
          </LineChart>
        </ResponsiveContainer>
      </ChartCard>
    </div>
  );
}

function ChartCard({
  title,
  empty,
  children,
}: {
  title: string;
  empty: boolean;
  children: React.ReactNode;
}) {
  return (
    <section className="card-surface min-w-0 p-4 sm:p-5">
      <h2 className="text-sm font-bold text-[#102a4c]">{title}</h2>
      {empty ? (
        <div className="flex h-64 items-center justify-center text-sm text-slate-500">
          Complete attendance sessions to populate this chart.
        </div>
      ) : (
        <div className="mt-3 min-w-0">{children}</div>
      )}
    </section>
  );
}

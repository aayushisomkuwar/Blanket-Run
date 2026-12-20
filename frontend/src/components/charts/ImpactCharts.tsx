import React from 'react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { AnalyticsData } from '../../types';

const TOOLTIP_STYLE = {
  backgroundColor: '#FCFBF7',
  border: '1px solid #E7E5DF',
  borderRadius: '2px',
  fontSize: '12px',
  color: '#292D29',
};

export function MonthlyTrendsChart({ data }: { data: AnalyticsData['monthlyTrends'] }) {
  return (
    <div className="border border-[#E7E5DF] bg-[#FCFBF7] p-5 rounded-sm">
      <div className="mb-4">
        <h3 className="font-editorial text-lg text-[#263D32]">Registered vs. allocated units</h3>
        <p className="text-xs text-[#5F645E]">Activity across all donation categories by month</p>
      </div>
      <div className="h-72 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={data} margin={{ top: 8, right: 12, left: -12, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#E7E5DF" vertical={false} />
            <XAxis dataKey="month" tick={{ fontSize: 12, fill: '#5F645E' }} axisLine={{ stroke: '#E7E5DF' }} tickLine={false} />
            <YAxis tick={{ fontSize: 12, fill: '#5F645E' }} axisLine={false} tickLine={false} />
            <Tooltip contentStyle={TOOLTIP_STYLE} />
            <Legend wrapperStyle={{ fontSize: '12px', paddingTop: '12px' }} />
            <Area
              type="monotone"
              dataKey="registered"
              name="Units Registered"
              stroke="#263D32"
              strokeWidth={2}
              fill="#263D32"
              fillOpacity={0.14}
            />
            <Area
              type="monotone"
              dataKey="allocated"
              name="Units Allocated"
              stroke="#D99A61"
              strokeWidth={2}
              fill="#D99A61"
              fillOpacity={0.18}
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}

export function CategoryDistributionChart({
  data,
}: {
  data: AnalyticsData['categoryDistribution'];
}) {
  const total = data.reduce((sum, item) => sum + item.value, 0);

  return (
    <div className="border border-[#E7E5DF] bg-[#FCFBF7] p-5 rounded-sm">
      <div className="mb-4">
        <h3 className="font-editorial text-lg text-[#263D32]">Distribution by category</h3>
        <p className="text-xs text-[#5F645E]">Share of registered units across active categories</p>
      </div>
      <div className="h-72 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie
              data={data}
              dataKey="value"
              nameKey="name"
              cx="50%"
              cy="46%"
              innerRadius={56}
              outerRadius={88}
              paddingAngle={2}
            >
              {data.map((entry) => (
                <Cell key={entry.name} fill={entry.color} />
              ))}
            </Pie>
            <Tooltip
              contentStyle={TOOLTIP_STYLE}
              formatter={(value) => {
                const n = Number(value ?? 0);
                const pct = total > 0 ? Math.round((n / total) * 100) : 0;
                return [`${n.toLocaleString()} units (${pct}%)`, 'Registered'];
              }}
            />
            <Legend wrapperStyle={{ fontSize: '12px' }} />
          </PieChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}

export function DeliveryCompletionChart({ data }: { data: AnalyticsData['deliveryBreakdown'] }) {
  return (
    <div className="border border-[#E7E5DF] bg-[#FCFBF7] p-5 rounded-sm">
      <div className="mb-4">
        <h3 className="font-editorial text-lg text-[#263D32]">Delivery completion</h3>
        <p className="text-xs text-[#5F645E]">Assignments across current fulfilment stages</p>
      </div>
      <div className="h-72 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} margin={{ top: 8, right: 12, left: -12, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#E7E5DF" vertical={false} />
            <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#5F645E' }} axisLine={{ stroke: '#E7E5DF' }} tickLine={false} />
            <YAxis allowDecimals={false} tick={{ fontSize: 12, fill: '#5F645E' }} axisLine={false} tickLine={false} />
            <Tooltip contentStyle={TOOLTIP_STYLE} />
            <Bar dataKey="count" name="Assignments" radius={[2, 2, 0, 0]} maxBarSize={48}>
              {data.map((entry) => (
                <Cell key={entry.name} fill={entry.color} />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}

export function AllocationProgressChart({ data }: { data: AnalyticsData['allocationProgress'] }) {
  return (
    <div className="border border-[#E7E5DF] bg-[#FCFBF7] p-5 rounded-sm">
      <div className="mb-4">
        <h3 className="font-editorial text-lg text-[#263D32]">Allocation progress by category</h3>
        <p className="text-xs text-[#5F645E]">Allocated units versus remaining shelter demand</p>
      </div>
      <div className="h-72 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart
            data={data}
            layout="vertical"
            margin={{ top: 8, right: 16, left: 24, bottom: 0 }}
          >
            <CartesianGrid strokeDasharray="3 3" stroke="#E7E5DF" horizontal={false} />
            <XAxis type="number" tick={{ fontSize: 12, fill: '#5F645E' }} axisLine={{ stroke: '#E7E5DF' }} tickLine={false} />
            <YAxis
              type="category"
              dataKey="category"
              width={132}
              tick={{ fontSize: 11, fill: '#292D29' }}
              axisLine={false}
              tickLine={false}
            />
            <Tooltip contentStyle={TOOLTIP_STYLE} />
            <Legend wrapperStyle={{ fontSize: '12px', paddingTop: '12px' }} />
            <Bar dataKey="allocated" name="Allocated" stackId="a" fill="#263D32" barSize={20} />
            <Bar
              dataKey="remaining"
              name="Remaining Need"
              stackId="a"
              fill="#D99A61"
              radius={[0, 2, 2, 0]}
              barSize={20}
            />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}

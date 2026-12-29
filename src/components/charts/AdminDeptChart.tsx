import React from 'react';
import {
  Bar,
  BarChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useCampus } from '../../contexts/CampusContext';

const DEPT_CHART_DATA = [
  { name: 'CSE', bookings: 24 },
  { name: 'ISE', bookings: 16 },
  { name: 'AI & ML', bookings: 19 },
  { name: 'ECE', bookings: 13 },
  { name: 'ME / Arch', bookings: 11 },
];

export default function AdminDeptChart() {
  const { theme } = useCampus();
  const isDark = theme === 'dark';

  return (
    <div className="h-[240px] w-full">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={DEPT_CHART_DATA}>
          <XAxis
            dataKey="name"
            stroke={isDark ? '#E4E4E7' : '#18181B'}
            fontSize={12}
            tickLine={false}
            axisLine={{ stroke: isDark ? '#3F3F46' : '#A1A1AA' }}
          />
          <YAxis
            stroke={isDark ? '#E4E4E7' : '#18181B'}
            fontSize={12}
            tickLine={false}
            axisLine={{ stroke: isDark ? '#3F3F46' : '#A1A1AA' }}
          />
          <Tooltip
            cursor={{ fill: isDark ? 'rgba(255,255,255,0.06)' : 'rgba(9,9,11,0.06)' }}
            contentStyle={{
              backgroundColor: isDark ? '#18181B' : '#FFFFFF',
              borderColor: isDark ? '#3F3F46' : '#18181B',
              borderRadius: '10px',
              color: isDark ? '#FFFFFF' : '#09090B',
              fontSize: '12px',
            }}
          />
          <Bar
            dataKey="bookings"
            fill={isDark ? '#FFFFFF' : '#09090B'}
            radius={[6, 6, 0, 0]}
          />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

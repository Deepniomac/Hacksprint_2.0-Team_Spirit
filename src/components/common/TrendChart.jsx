import React from 'react';
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ReferenceArea,
  ReferenceLine
} from 'recharts';

export const TrendChart = ({
  data = [],
  dataKey = 'value',
  xAxisKey = 'date',
  unit = 'g/dL',
  title = 'Hemoglobin Trajectory',
  minNormal = 12.0,
  maxNormal = 15.5,
  color = '#0d9488',
  height = 240
}) => {
  if (!data || data.length === 0) {
    return (
      <div className="h-48 flex items-center justify-center bg-slate-50 rounded-xl text-slate-400 text-sm">
        No historical trend data available yet
      </div>
    );
  }

  const CustomTooltip = ({ active, payload, label }) => {
    if (active && payload && payload.length) {
      const val = payload[0].value;
      const isNormal = (minNormal === undefined || val >= minNormal) && (maxNormal === undefined || val <= maxNormal);
      return (
        <div className="bg-slate-900 text-white p-3 rounded-xl shadow-lg border border-slate-700 text-xs">
          <p className="font-semibold text-slate-300">{label}</p>
          <p className="text-base font-bold text-teal-300 mt-0.5">
            {val} {unit}
          </p>
          {minNormal !== undefined && maxNormal !== undefined && (
            <p className={`mt-1 font-medium ${isNormal ? 'text-emerald-400' : 'text-amber-400'}`}>
              {isNormal ? '✓ Within Normal Range' : '⚠ Outside Target Range'}
            </p>
          )}
        </div>
      );
    }
    return null;
  };

  return (
    <div className="w-full">
      <div className="flex items-center justify-between mb-3 text-xs sm:text-sm text-slate-600">
        <span className="font-semibold text-slate-800">{title}</span>
        {minNormal !== undefined && maxNormal !== undefined && (
          <span className="inline-flex items-center gap-1.5 bg-emerald-50 text-emerald-800 px-2.5 py-0.5 rounded-md text-xs font-medium border border-emerald-200">
            Target: {minNormal} - {maxNormal} {unit}
          </span>
        )}
      </div>

      <div style={{ width: '100%', height }}>
        <ResponsiveContainer>
          <LineChart data={data} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
            <XAxis
              dataKey={xAxisKey}
              stroke="#64748b"
              fontSize={12}
              tickLine={false}
              axisLine={{ stroke: '#cbd5e1' }}
            />
            <YAxis
              stroke="#64748b"
              fontSize={12}
              tickLine={false}
              axisLine={{ stroke: '#cbd5e1' }}
              domain={['auto', 'auto']}
            />
            <Tooltip content={<CustomTooltip />} />
            
            {/* Target normal band highlight */}
            {minNormal !== undefined && maxNormal !== undefined && (
              <ReferenceArea
                y1={minNormal}
                y2={maxNormal}
                fill="#ecfdf5"
                fillOpacity={0.6}
              />
            )}
            {minNormal !== undefined && (
              <ReferenceLine y={minNormal} stroke="#10b981" strokeDasharray="3 3" />
            )}

            <Line
              type="monotone"
              dataKey={dataKey}
              stroke={color}
              strokeWidth={3}
              dot={{ r: 5, fill: color, strokeWidth: 2, stroke: '#ffffff' }}
              activeDot={{ r: 7, fill: color, stroke: '#ccfbf1', strokeWidth: 3 }}
            />
          </LineChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
};

export default TrendChart;


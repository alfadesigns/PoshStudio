
import React from 'react';

interface MetricCardProps {
  label: string;
  value: string | number;
  change?: string;
  changeType?: 'up' | 'down' | 'neutral';
  icon: React.ReactNode;
}

export const MetricCard: React.FC<MetricCardProps> = ({ label, value, change, changeType = 'neutral', icon }) => {
  const changeColor = {
    up: 'text-emerald-500',
    down: 'text-red-500',
    neutral: 'text-slate-500',
  }[changeType];

  return (
    <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200/50 flex items-start space-x-4">
      <div className="bg-slate-100 p-3 rounded-full text-slate-600">
        {icon}
      </div>
      <div>
        <p className="text-sm font-medium text-slate-500 uppercase tracking-wider">{label}</p>
        <p className="text-3xl font-bold text-slate-800 mt-1">{value}</p>
        {change && (
          <p className={`text-sm font-medium mt-1 ${changeColor}`}>
            {change}
          </p>
        )}
      </div>
    </div>
  );
};

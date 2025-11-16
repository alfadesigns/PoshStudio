
import React, { useState, useMemo } from 'react';
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, PieChart, Pie, Cell, Legend, LineChart, Line, CartesianGrid } from 'recharts';
import type { AnalysisData, HistoricalData, MarketCategoryKey } from '../types';
import { MARKET_CATEGORIES, CHART_COLORS } from '../constants';
import { MetricCard } from '../components/MetricCard';
import { ChartContainer } from '../components/ChartContainer';
import { PriceTagIcon, SparklesIcon, TrendingUpIcon, ScaleIcon } from '../components/icons/Icons';
import ReactMarkdown from 'react-markdown';

interface MarketOverviewProps {
  onRunAnalysis: (category: MarketCategoryKey, depth: number) => void;
  data: AnalysisData | null;
  historicalData: HistoricalData[];
  isLoading: boolean;
  aiInsights: string | null;
  error: string | null;
}

const LoadingSpinner: React.FC = () => (
    <div className="flex flex-col items-center justify-center p-8 text-center bg-white rounded-2xl shadow-sm border border-slate-200/50">
        <svg className="animate-spin -ml-1 mr-3 h-8 w-8 text-indigo-600" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
        </svg>
        <p className="mt-4 text-slate-600 font-medium">Extracting competitive intelligence...</p>
        <p className="text-sm text-slate-500">This may take a moment.</p>
    </div>
);

const CustomTooltip = ({ active, payload, label }: any) => {
  if (active && payload && payload.length) {
    return (
      <div className="p-2 bg-white/80 backdrop-blur-sm rounded-lg shadow-lg border border-slate-200 text-sm">
        <p className="font-bold text-slate-800">{`Price Range: ${label}`}</p>
        <p className="text-slate-600">{`Products: ${payload[0].value}`}</p>
      </div>
    );
  }
  return null;
};

const CompetitiveIntensity: React.FC<{ rate: number }> = ({ rate }) => {
    const { level, color, insight } = useMemo(() => {
        if (rate > 60) return { level: "VERY HIGH", color: "bg-red-500", insight: "Aggressive discounting across the market." };
        if (rate > 45) return { level: "HIGH", color: "bg-orange-500", insight: "Frequent price reductions observed." };
        if (rate > 30) return { level: "MODERATE", color: "bg-yellow-400", insight: "Balanced market with selective discounts." };
        return { level: "LOW", color: "bg-emerald-500", insight: "Premium market with minimal discounting." };
    }, [rate]);

    return (
        <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200/50">
            <h3 className="text-lg font-semibold text-slate-800 mb-2">Competitive Intensity</h3>
            <div className={`w-full bg-slate-200 rounded-full h-2.5`}>
                <div className={`${color} h-2.5 rounded-full`} style={{ width: `${Math.min(rate, 100)}%` }}></div>
            </div>
            <div className="text-center mt-3">
                <p className={`text-2xl font-bold ${color.replace('bg-', 'text-')}`}>{level}</p>
                <p className="text-sm text-slate-500">{insight}</p>
            </div>
        </div>
    );
};


export const MarketOverview: React.FC<MarketOverviewProps> = ({ onRunAnalysis, data, historicalData, isLoading, aiInsights, error }) => {
  const [selectedCategory, setSelectedCategory] = useState<MarketCategoryKey>("Luxury Handbags");
  const [analysisDepth, setAnalysisDepth] = useState<number>(30);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onRunAnalysis(selectedCategory, analysisDepth);
  };

  const categoryInfo = MARKET_CATEGORIES[selectedCategory];

  const metrics = useMemo(() => {
    if (!data || !data.products.length) return null;
    const prices = data.products.map(p => p.current_price);
    const avgPrice = prices.reduce((a, b) => a + b, 0) / prices.length;
    const medianPrice = [...prices].sort((a, b) => a - b)[Math.floor(prices.length / 2)];
    const discountRate = (data.products.filter(p => p.is_discounted).length / data.products.length) * 100;
    const priceRange = `${Math.min(...prices).toLocaleString('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 })} - ${Math.max(...prices).toLocaleString('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 })}`;
    return { avgPrice, medianPrice, discountRate, priceRange };
  }, [data]);

  const chartData = useMemo(() => {
    if (!data || !data.products.length) return null;
    // Price distribution
    const prices = data.products.map(p => p.current_price);
    const maxPrice = Math.max(...prices);
    const binCount = 10;
    const binSize = Math.ceil(maxPrice / binCount);
    const bins = Array(binCount).fill(0).map((_, i) => ({
        name: `$${i * binSize}`,
        products: 0,
    }));
    prices.forEach(price => {
        const binIndex = Math.min(Math.floor(price / binSize), binCount - 1);
        bins[binIndex].products++;
    });
    
    // Category distribution
    const priceCategories = data.products.reduce((acc, p) => {
        acc[p.price_category] = (acc[p.price_category] || 0) + 1;
        return acc;
    }, {} as Record<string, number>);

    const pieData = Object.entries(priceCategories).map(([name, value]) => ({ name, value }));
    return { priceDist: bins, categoryDist: pieData };
  }, [data]);

  const historicalChartData = useMemo(() => {
    return historicalData
        .filter(h => h.category === selectedCategory)
        .map(h => ({
            time: new Date(h.timestamp).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'}),
            avgPrice: h.avg_price,
            discountRate: h.discount_rate,
        }));
  }, [historicalData, selectedCategory]);

  return (
    <div>
        <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200/50 mb-8">
            <form onSubmit={handleSubmit} className="grid grid-cols-1 md:grid-cols-3 gap-6 items-end">
                <div>
                    <label htmlFor="category" className="block text-sm font-medium text-slate-700 mb-1">Market Category</label>
                    <select id="category" value={selectedCategory} onChange={e => setSelectedCategory(e.target.value as MarketCategoryKey)} className="w-full p-2 border border-slate-300 rounded-lg shadow-sm focus:ring-indigo-500 focus:border-indigo-500">
                        {Object.keys(MARKET_CATEGORIES).map(cat => <option key={cat} value={cat}>{cat}</option>)}
                    </select>
                </div>
                <div>
                    <label htmlFor="depth" className="block text-sm font-medium text-slate-700 mb-1">Analysis Depth</label>
                    <select id="depth" value={analysisDepth} onChange={e => setAnalysisDepth(Number(e.target.value))} className="w-full p-2 border border-slate-300 rounded-lg shadow-sm focus:ring-indigo-500 focus:border-indigo-500">
                        <option value={20}>Quick Scan (20 items/search)</option>
                        <option value={30}>Standard (30 items/search)</option>
                        <option value={50}>Deep Dive (50 items/search)</option>
                    </select>
                </div>
                <button type="submit" disabled={isLoading} className="w-full text-white bg-indigo-600 hover:bg-indigo-700 disabled:bg-indigo-300 font-semibold py-2.5 px-4 rounded-lg shadow-sm transition-colors duration-200 flex items-center justify-center">
                    {isLoading ? 'Analyzing...' : '🚀 Run Analysis'}
                </button>
            </form>
        </div>

        {isLoading && <LoadingSpinner />}
        {error && <div className="bg-red-100 border-l-4 border-red-500 text-red-700 p-4 rounded-r-lg" role="alert"><p className="font-bold">Analysis Failed</p><p>{error}</p></div>}
        
        {data && metrics && (
          <div className="space-y-8">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                <MetricCard label="Average Price" value={metrics.avgPrice.toLocaleString('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 })} change={`Median: ${metrics.medianPrice.toLocaleString('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 })}`} icon={<PriceTagIcon />} />
                <MetricCard label="Discount Rate" value={`${metrics.discountRate.toFixed(1)}%`} change="of listings" icon={<TrendingUpIcon />} />
                <MetricCard label="Price Range" value={metrics.priceRange} change="Min - Max" icon={<ScaleIcon />} />
                <MetricCard label="AI Insights" value="Generated" change="from market data" icon={<SparklesIcon />} />
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                <div className="lg:col-span-2 bg-white p-6 rounded-2xl shadow-sm border border-slate-200/50">
                    <h3 className="text-xl font-bold text-slate-800 mb-4">Gemini AI Insights</h3>
                    {aiInsights ? (
                         <div className="prose prose-slate max-w-none prose-h3:font-semibold prose-h3:text-lg prose-h3:mb-2 prose-p:text-slate-600 prose-li:text-slate-600">
                            <ReactMarkdown>{aiInsights}</ReactMarkdown>
                        </div>
                    ) : (
                        <div className="flex items-center space-x-3 text-slate-500">
                            <svg className="animate-spin h-5 w-5" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path></svg>
                            <span>Generating insights...</span>
                        </div>
                    )}
                </div>
                <div className="space-y-6">
                    <CompetitiveIntensity rate={metrics.discountRate} />
                    {chartData && (
                        <ChartContainer title="Price Category Distribution">
                            <ResponsiveContainer width="100%" height="100%">
                                <PieChart>
                                    <Pie data={chartData.categoryDist} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={80} fill="#8884d8" label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}>
                                        {chartData.categoryDist.map((entry, index) => (
                                            <Cell key={`cell-${index}`} fill={CHART_COLORS[index % CHART_COLORS.length]} />
                                        ))}
                                    </Pie>
                                    <Tooltip />
                                </PieChart>
                            </ResponsiveContainer>
                        </ChartContainer>
                    )}
                </div>
            </div>
            
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {chartData && (
                    <ChartContainer title="Product Price Distribution">
                        <ResponsiveContainer width="100%" height="100%">
                            <BarChart data={chartData.priceDist} margin={{ top: 5, right: 20, left: -10, bottom: 5 }}>
                                <XAxis dataKey="name" tick={{ fontSize: 12 }} />
                                <YAxis tick={{ fontSize: 12 }} />
                                <Tooltip content={<CustomTooltip />} cursor={{ fill: 'rgba(239, 246, 255, 0.5)' }} />
                                <Bar dataKey="products" fill={categoryInfo.color} radius={[4, 4, 0, 0]} />
                            </BarChart>
                        </ResponsiveContainer>
                    </ChartContainer>
                )}
                {historicalChartData.length > 1 && (
                    <ChartContainer title="Historical Performance">
                        <ResponsiveContainer width="100%" height="100%">
                            <LineChart data={historicalChartData} margin={{ top: 5, right: 20, left: -10, bottom: 5 }}>
                                <CartesianGrid strokeDasharray="3 3" />
                                <XAxis dataKey="time" tick={{ fontSize: 12 }} />
                                <YAxis yAxisId="left" label={{ value: 'Avg Price ($)', angle: -90, position: 'insideLeft', fontSize: 12 }} tick={{ fontSize: 12 }} />
                                <YAxis yAxisId="right" orientation="right" label={{ value: 'Discount Rate (%)', angle: 90, position: 'insideRight', fontSize: 12 }} tick={{ fontSize: 12 }} />
                                <Tooltip />
                                <Legend />
                                <Line yAxisId="left" type="monotone" dataKey="avgPrice" name="Avg. Price" stroke={CHART_COLORS[0]} />
                                <Line yAxisId="right" type="monotone" dataKey="discountRate" name="Discount Rate" stroke={CHART_COLORS[1]} />
                            </LineChart>
                        </ResponsiveContainer>
                    </ChartContainer>
                )}
            </div>

          </div>
        )}
    </div>
  );
};

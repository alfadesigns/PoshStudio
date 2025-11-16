import React, { useMemo, useState, useCallback } from 'react';
import type { AnalysisData, BrandStats } from '../types';
import { ResponsiveContainer, ScatterChart, Scatter, XAxis, YAxis, ZAxis, Tooltip, Legend, Treemap, Cell, CartesianGrid, ReferenceLine } from 'recharts';
import { ChartContainer } from '../components/ChartContainer';
import { generateBrandInsights } from '../services/geminiService';
import { LightbulbIcon } from '../components/icons/Icons';
import ReactMarkdown from 'react-markdown';
import { CHART_COLORS } from '../constants';

interface BrandIntelligenceProps {
  data: AnalysisData | null;
  aiBrandInsights: string | null;
  setAiBrandInsights: (insights: string | null) => void;
}

const CustomTooltip = ({ active, payload }: any) => {
  if (active && payload && payload.length) {
    const data = payload[0].payload;
    return (
      <div className="p-3 bg-white/80 backdrop-blur-sm rounded-lg shadow-lg border border-slate-200 text-sm">
        <p className="font-bold text-slate-800 text-base">{data.brand}</p>
        <p className="text-slate-600">Avg Price: ${data.avgPrice.toFixed(0)}</p>
        <p className="text-slate-600">Avg Engagement: {data.avgEngagement.toFixed(0)}</p>
        <p className="text-slate-600">Product Count: {data.productCount}</p>
      </div>
    );
  }
  return null;
};

const CustomizedTreemapContent = (props: any) => {
    const { root, depth, x, y, width, height, index, colors, name } = props;
    return (
      <g>
        <rect
          x={x}
          y={y}
          width={width}
          height={height}
          style={{
            fill: depth === 1 ? colors[index % colors.length] : 'none',
            stroke: '#fff',
            strokeWidth: 2 / (depth + 1e-10),
            strokeOpacity: 1 / (depth + 1e-10),
          }}
        />
        {depth === 2 ? (
          <text x={x + width / 2} y={y + height / 2 + 7} textAnchor="middle" fill="#fff" fontSize={14}>
            {name}
          </text>
        ) : null}
         {depth === 1 ? (
          <text x={x + 4} y={y + 18} fill="#fff" fontSize={16} fillOpacity={0.9}>
            {name}
          </text>
        ) : null}
      </g>
    );
};


export const BrandIntelligence: React.FC<BrandIntelligenceProps> = ({ data, aiBrandInsights, setAiBrandInsights }) => {
  const [selectedBrands, setSelectedBrands] = useState<string[]>([]);
  const [isInsightsLoading, setIsInsightsLoading] = useState(false);

  const { brandStats, uniqueBrands, marketShareData } = useMemo(() => {
    if (!data || !data.products) return { brandStats: [], uniqueBrands: [], marketShareData: [] };

    const brandData = data.products.reduce((acc, p) => {
      if (!p.brand || p.brand === 'N/A') return acc;
      if (!acc[p.brand]) {
        acc[p.brand] = { prices: [], engagements: [], discounts: [], count: 0, categories: {} };
      }
      acc[p.brand].prices.push(p.current_price);
      acc[p.brand].engagements.push(p.engagement_score);
      acc[p.brand].discounts.push(p.discount_percent);
      acc[p.brand].count++;
      acc[p.brand].categories[p.price_category] = (acc[p.brand].categories[p.price_category] || 0) + 1;
      return acc;
    }, {} as Record<string, { prices: number[], engagements: number[], discounts: number[], count: number, categories: Record<string, number> }>);
    
    const calculatedStats: BrandStats[] = Object.entries(brandData)
      .map(([brand, stats]) => ({
        brand,
        avgPrice: stats.prices.reduce((a, b) => a + b, 0) / stats.count,
        productCount: stats.count,
        avgEngagement: stats.engagements.reduce((a, b) => a + b, 0) / stats.count,
        avgDiscount: stats.discounts.reduce((a, b) => a + b, 0) / stats.count,
      }))
      .filter(brand => brand.productCount > 1)
      .sort((a,b) => b.productCount - a.productCount);
      
    const uBrands = calculatedStats.map(b => b.brand);

    if (selectedBrands.length === 0 && uBrands.length > 0) {
        setSelectedBrands(uBrands.slice(0, 5));
    }

    const mShareData = Object.entries(brandData)
        .filter(([brand]) => selectedBrands.includes(brand))
        .map(([brand, stats]) => ({
            name: brand,
            children: Object.entries(stats.categories).map(([category, count]) => ({
                name: category,
                size: count
            }))
        }));

    return { brandStats: calculatedStats, uniqueBrands: uBrands, marketShareData: mShareData };
  }, [data, selectedBrands]);

  const handleGenerateInsights = useCallback(async () => {
    setIsInsightsLoading(true);
    setAiBrandInsights(null);
    const selectedStats = brandStats.filter(b => selectedBrands.includes(b.brand));
    const insights = await generateBrandInsights(selectedStats);
    setAiBrandInsights(insights);
    setIsInsightsLoading(false);
  }, [brandStats, selectedBrands, setAiBrandInsights]);

  if (!data) {
    return (
      <div className="text-center py-20 bg-white rounded-2xl shadow-sm border border-slate-200/50">
        <h2 className="text-2xl font-semibold text-slate-800">No Brand Data Available</h2>
        <p className="mt-2 text-slate-500">Please run an analysis on the 'Overview' tab first.</p>
      </div>
    );
  }

  const filteredBrandStats = brandStats.filter(b => selectedBrands.includes(b.brand));
  const medianAvgPrice = filteredBrandStats.length > 0 ? [...filteredBrandStats].sort((a,b) => a.avgPrice - b.avgPrice)[Math.floor(filteredBrandStats.length/2)].avgPrice : 0;
  const medianAvgEngagement = filteredBrandStats.length > 0 ? [...filteredBrandStats].sort((a,b) => a.avgEngagement - b.avgEngagement)[Math.floor(filteredBrandStats.length/2)].avgEngagement : 0;

  return (
    <div className="space-y-8">
        <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200/50">
            <h3 className="text-xl font-bold text-slate-800 mb-4">Select Brands for Analysis</h3>
            <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-2">
                {uniqueBrands.map(brand => (
                    <button key={brand} onClick={() => setSelectedBrands(current => current.includes(brand) ? current.filter(b => b !== brand) : [...current, brand])}
                    className={`p-2 rounded-lg text-sm transition-colors duration-200 ${selectedBrands.includes(brand) ? 'bg-indigo-600 text-white' : 'bg-slate-100 hover:bg-slate-200'}`}>
                        {brand}
                    </button>
                ))}
            </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200/50">
                <div className="flex justify-between items-center mb-4">
                    <h3 className="text-xl font-bold text-slate-800">AI Competitive Analysis</h3>
                    <button onClick={handleGenerateInsights} disabled={isInsightsLoading || selectedBrands.length < 2} className="flex items-center space-x-2 text-sm bg-indigo-100 text-indigo-700 font-semibold px-3 py-1.5 rounded-lg hover:bg-indigo-200 disabled:bg-slate-100 disabled:text-slate-400">
                        <LightbulbIcon />
                        <span>{isInsightsLoading ? "Generating..." : "Generate"}</span>
                    </button>
                </div>
                 {aiBrandInsights ? (
                    <div className="prose prose-slate max-w-none prose-h3:font-semibold prose-h3:text-lg prose-h3:mb-2 prose-p:text-slate-600 prose-li:text-slate-600">
                        <ReactMarkdown>{aiBrandInsights}</ReactMarkdown>
                    </div>
                 ) : (
                    <div className="text-center py-12 text-slate-500">
                        <p>{isInsightsLoading ? "The AI is analyzing the brands..." : "Select at least two brands and click 'Generate' for a competitive analysis."}</p>
                    </div>
                 )}
            </div>
             <ChartContainer title="Brand Market Share by Price Category">
                <ResponsiveContainer width="100%" height="100%">
                    <Treemap
                        data={marketShareData}
                        dataKey="size"
                        ratio={4/3}
                        stroke="#fff"
                        fill="#8884d8"
                        content={<CustomizedTreemapContent colors={CHART_COLORS} />}
                    />
                </ResponsiveContainer>
             </ChartContainer>
        </div>
        
        <ChartContainer title="Brand Positioning Matrix (Price vs. Engagement)">
             <ResponsiveContainer width="100%" height="100%">
                <ScatterChart margin={{ top: 20, right: 30, bottom: 20, left: 20 }}>
                    <CartesianGrid />
                    <XAxis type="number" dataKey="avgPrice" name="Average Price" unit="$" tick={{ fontSize: 12 }} />
                    <YAxis type="number" dataKey="avgEngagement" name="Average Engagement" tick={{ fontSize: 12 }} />
                    <ZAxis type="number" dataKey="productCount" range={[100, 1000]} name="Product Count" />
                    <Tooltip cursor={{ strokeDasharray: '3 3' }} content={<CustomTooltip />} />
                    <Legend />
                    <ReferenceLine y={medianAvgEngagement} stroke="grey" strokeDasharray="3 3" />
                    <ReferenceLine x={medianAvgPrice} stroke="grey" strokeDasharray="3 3" />
                    <Scatter name="Selected Brands" data={filteredBrandStats} fill="#6366f1" shape="circle" />
                </ScatterChart>
            </ResponsiveContainer>
        </ChartContainer>
    </div>
  );
};
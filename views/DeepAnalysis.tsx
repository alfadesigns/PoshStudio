
import React, { useState, useMemo } from 'react';
import type { AnalysisData, Product } from '../types';
import { CheckCircleIcon, XCircleIcon } from '../components/icons/Icons';

interface DeepAnalysisProps {
  data: AnalysisData | null;
}

const MiniMetricCard: React.FC<{label: string, value: string}> = ({ label, value }) => (
    <div className="bg-slate-100 p-4 rounded-lg text-center">
        <p className="text-sm font-medium text-slate-500 uppercase tracking-wider">{label}</p>
        <p className="text-2xl font-bold text-slate-800 mt-1">{value}</p>
    </div>
);

const ProductTable: React.FC<{products: Product[]}> = ({ products }) => {
    return (
        <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200">
                <thead className="bg-slate-100">
                    <tr>
                        <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-slate-500 uppercase tracking-wider">Product</th>
                        <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-slate-500 uppercase tracking-wider">Brand</th>
                        <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-slate-500 uppercase tracking-wider">Price</th>
                        <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-slate-500 uppercase tracking-wider">Discount</th>
                        <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-slate-500 uppercase tracking-wider">Condition</th>
                        <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-slate-500 uppercase tracking-wider">Engagement</th>
                    </tr>
                </thead>
                <tbody className="bg-white divide-y divide-slate-200">
                    {products.map((product) => (
                        <tr key={product.id} className="hover:bg-slate-50">
                            <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-slate-900 max-w-xs truncate">{product.title}</td>
                            <td className="px-6 py-4 whitespace-nowrap text-sm text-slate-500">{product.brand}</td>
                            <td className="px-6 py-4 whitespace-nowrap text-sm text-slate-500">${product.current_price.toFixed(2)}</td>
                            <td className="px-6 py-4 whitespace-nowrap text-sm text-slate-500 flex items-center">
                                {product.is_discounted ? <CheckCircleIcon /> : <XCircleIcon />}
                                <span className="ml-2">{product.discount_percent > 0 ? `${product.discount_percent}%` : 'N/A'}</span>
                            </td>
                            <td className="px-6 py-4 whitespace-nowrap text-sm text-slate-500">{product.condition}</td>
                            <td className="px-6 py-4 whitespace-nowrap text-sm text-slate-500">{product.engagement_score}</td>
                        </tr>
                    ))}
                </tbody>
            </table>
        </div>
    );
}

export const DeepAnalysis: React.FC<DeepAnalysisProps> = ({ data }) => {
  const [brandFilter, setBrandFilter] = useState<string[]>([]);
  const [conditionFilter, setConditionFilter] = useState<string[]>([]);
  const [discountFilter, setDiscountFilter] = useState<string>('All');
  const [priceRange, setPriceRange] = useState<[number, number]>([0, 0]);

  const { uniqueBrands, uniqueConditions, filteredProducts, metrics } = useMemo(() => {
    if (!data || !data.products || data.products.length === 0) {
        return { uniqueBrands: [], uniqueConditions: [], filteredProducts: [], metrics: null };
    }
    
    const brands = [...new Set(data.products.map(p => p.brand))].sort();
    const conditions = [...new Set(data.products.map(p => p.condition))].sort();
    const minPrice = Math.min(...data.products.map(p => p.current_price));
    const maxPrice = Math.max(...data.products.map(p => p.current_price));
    
    if (priceRange[1] === 0) { // Initialize price range on first load
        setPriceRange([minPrice, maxPrice]);
    }
    
    let products = data.products;
    if (brandFilter.length > 0) {
        products = products.filter(p => brandFilter.includes(p.brand));
    }
    if (conditionFilter.length > 0) {
        products = products.filter(p => conditionFilter.includes(p.condition));
    }
    if (discountFilter === 'Discounted') {
        products = products.filter(p => p.is_discounted);
    } else if (discountFilter === 'Full Price') {
        products = products.filter(p => !p.is_discounted);
    }

    products = products.filter(p => p.current_price >= priceRange[0] && p.current_price <= priceRange[1]);

    const calculatedMetrics = products.length > 0 ? {
        avgPrice: products.reduce((acc, p) => acc + p.current_price, 0) / products.length,
        medianPrice: [...products].sort((a,b) => a.current_price - b.current_price)[Math.floor(products.length/2)].current_price,
        discountRate: (products.filter(p => p.is_discounted).length / products.length) * 100,
    } : { avgPrice: 0, medianPrice: 0, discountRate: 0 };
    
    return { uniqueBrands: brands, uniqueConditions: conditions, filteredProducts: products, metrics: calculatedMetrics };
  }, [data, brandFilter, conditionFilter, discountFilter, priceRange]);


  if (!data) {
    return (
      <div className="text-center py-20 bg-white rounded-2xl shadow-sm border border-slate-200/50">
        <h2 className="text-2xl font-semibold text-slate-800">No Data to Analyze</h2>
        <p className="mt-2 text-slate-500">Please run an analysis on the 'Overview' tab first.</p>
      </div>
    );
  }
  
  const maxPrice = Math.max(...data.products.map(p => p.current_price));

  return (
    <div className="space-y-8">
        <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200/50">
            <h3 className="text-xl font-bold text-slate-800 mb-4">Advanced Filters</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                 <div className="lg:col-span-2">
                    <label className="block text-sm font-medium text-slate-700 mb-1">Brand (select multiple)</label>
                    <select multiple={true} value={brandFilter} onChange={(e) => setBrandFilter(Array.from(e.target.selectedOptions, option => option.value))} className="w-full p-2 border border-slate-300 rounded-lg h-32">
                        {uniqueBrands.map(brand => <option key={brand} value={brand}>{brand}</option>)}
                    </select>
                </div>
                <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">Condition</label>
                    <select multiple={true} value={conditionFilter} onChange={(e) => setConditionFilter(Array.from(e.target.selectedOptions, option => option.value))} className="w-full p-2 border border-slate-300 rounded-lg h-32">
                        {uniqueConditions.map(cond => <option key={cond} value={cond}>{cond}</option>)}
                    </select>
                </div>
                <div className="space-y-4">
                    <div>
                        <label className="block text-sm font-medium text-slate-700 mb-1">Discount Status</label>
                        <select value={discountFilter} onChange={(e) => setDiscountFilter(e.target.value)} className="w-full p-2 border border-slate-300 rounded-lg">
                            <option>All</option>
                            <option>Discounted</option>
                            <option>Full Price</option>
                        </select>
                    </div>
                    <div>
                        <label className="block text-sm font-medium text-slate-700 mb-1">Price Range</label>
                        <input type="range" min={0} max={maxPrice} value={priceRange[1]} onChange={e => setPriceRange([priceRange[0], Number(e.target.value)])} className="w-full"/>
                        <div className="flex justify-between text-xs">
                            <span>${priceRange[0]}</span>
                            <span>${priceRange[1]}</span>
                        </div>
                    </div>
                </div>
            </div>
        </div>

        {metrics && (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <MiniMetricCard label="Average Price" value={metrics.avgPrice.toLocaleString('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 })} />
                <MiniMetricCard label="Median Price" value={metrics.medianPrice.toLocaleString('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 })} />
                <MiniMetricCard label="Discount Rate" value={`${metrics.discountRate.toFixed(1)}%`} />
            </div>
        )}

        <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200/50">
            <h3 className="text-xl font-bold text-slate-800 mb-4">Filtered Product Data</h3>
            <p className="text-slate-500 mb-4">{filteredProducts.length} of {data.products.length} products shown.</p>
            {filteredProducts.length > 0 ? (
                <ProductTable products={filteredProducts.slice(0, 100)} />
            ) : (
                <p className="text-slate-500 text-center py-8">No products match the selected filters.</p>
            )}
            {filteredProducts.length > 100 && <p className="text-center mt-4 text-sm text-slate-500">Showing first 100 results.</p>}
        </div>
    </div>
  );
};

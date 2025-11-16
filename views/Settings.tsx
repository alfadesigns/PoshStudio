
import React from 'react';
import type { AnalysisData, HistoricalData } from '../types';

interface SettingsProps {
  analysisData: AnalysisData | null;
  historicalData: HistoricalData[];
}

export const Settings: React.FC<SettingsProps> = ({ analysisData, historicalData }) => {

    const handleExport = () => {
        if (!analysisData) return;
        const exportData = {
            current_analysis: analysisData,
            historical_data: historicalData,
            export_timestamp: new Date().toISOString()
        };
        const jsonString = `data:text/json;charset=utf-8,${encodeURIComponent(
            JSON.stringify(exportData, null, 2)
        )}`;
        const link = document.createElement("a");
        link.href = jsonString;
        link.download = `retail_intelligence_hub_export_${new Date().toISOString().slice(0,10)}.json`;
        link.click();
    };

    return (
    <div className="max-w-4xl mx-auto">
        <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200/50 space-y-6">
            <h3 className="text-xl font-bold text-slate-800">Application Settings</h3>
            
            <div className="pt-4 border-t border-slate-200">
                <h4 className="text-lg font-semibold text-slate-700">Data Management</h4>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mt-4 text-center">
                    <div>
                        <p className="text-sm font-medium text-slate-500">Last Analysis</p>
                        <p className="text-lg font-semibold text-slate-800">{analysisData ? analysisData.timestamp.toLocaleTimeString() : 'N/A'}</p>
                    </div>
                    <div>
                        <p className="text-sm font-medium text-slate-500">Products Analyzed</p>
                        <p className="text-lg font-semibold text-slate-800">{analysisData ? analysisData.totalProducts : 0}</p>
                    </div>
                    <div>
                        <p className="text-sm font-medium text-slate-500">Historical Data Points</p>
                        <p className="text-lg font-semibold text-slate-800">{historicalData.length}</p>
                    </div>
                </div>
                 <button
                    onClick={handleExport}
                    disabled={!analysisData}
                    className="mt-6 w-full text-white bg-indigo-600 hover:bg-indigo-700 disabled:bg-indigo-300 font-semibold py-2.5 px-4 rounded-lg shadow-sm transition-colors duration-200"
                >
                    Export All Data (JSON)
                </button>
                 <p className="text-xs text-slate-400 mt-2 text-center">Data is session-based and will be cleared on page refresh.</p>
            </div>
            
            <div className="pt-4 border-t border-slate-200">
                 <h4 className="text-lg font-semibold text-slate-700">About This Application</h4>
                 <p className="text-sm text-slate-600 mt-2">
                    This Retail Intelligence Hub is a demonstration of a modern business intelligence tool. It leverages real-time data and the analytical power of Google's Gemini API to provide deep market insights. The application is built with React, TypeScript, and Tailwind CSS.
                 </p>
            </div>
        </div>
    </div>
  );
};

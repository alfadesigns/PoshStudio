
import React from 'react';
import type { AnalysisData } from '../types';
import { DocumentTextIcon, LightbulbIcon } from '../components/icons/Icons';
import ReactMarkdown from 'react-markdown';

interface AIReportProps {
  analysisData: AnalysisData | null;
  report: string | null;
  isLoading: boolean;
  onGenerateReport: () => void;
}

const LoadingState: React.FC = () => (
    <div className="flex flex-col items-center justify-center p-8 text-center bg-white rounded-2xl shadow-sm border border-slate-200/50">
        <svg className="animate-spin -ml-1 mr-3 h-8 w-8 text-indigo-600" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
        </svg>
        <p className="mt-4 text-slate-600 font-medium">The AI is synthesizing the data into a full report...</p>
        <p className="text-sm text-slate-500">This might take a few moments.</p>
    </div>
);


export const AIReport: React.FC<AIReportProps> = ({ analysisData, report, isLoading, onGenerateReport }) => {

  if (!analysisData) {
    return (
      <div className="text-center py-20 bg-white rounded-2xl shadow-sm border border-slate-200/50">
        <DocumentTextIcon />
        <h2 className="mt-4 text-2xl font-semibold text-slate-800">Generate Your AI Business Report</h2>
        <p className="mt-2 text-slate-500">First, run an analysis on the 'Overview' tab to gather market data.</p>
      </div>
    );
  }

  return (
    <div className="space-y-8">
        {!report && !isLoading && (
             <div className="text-center py-20 bg-white rounded-2xl shadow-sm border border-slate-200/50">
                <LightbulbIcon/>
                <h2 className="mt-4 text-2xl font-semibold text-slate-800">Unlock Deeper Insights</h2>
                <p className="mt-2 max-w-xl mx-auto text-slate-500">
                    Your market data is ready. Let Gemini analyze the complete dataset to create a comprehensive business intelligence report, including an executive summary, competitive analysis, and actionable strategies.
                </p>
                <button
                    onClick={onGenerateReport}
                    className="mt-6 inline-flex items-center justify-center space-x-2 text-white bg-indigo-600 hover:bg-indigo-700 font-semibold py-2.5 px-6 rounded-lg shadow-sm transition-colors duration-200"
                >
                    <LightbulbIcon />
                    <span>Generate AI Report</span>
                </button>
            </div>
        )}
        
        {isLoading && <LoadingState />}

        {report && (
            <div className="bg-white p-8 rounded-2xl shadow-sm border border-slate-200/50">
                <div className="flex justify-between items-center mb-6 border-b border-slate-200 pb-4">
                    <h2 className="text-2xl font-bold text-slate-800">AI-Generated Business Report</h2>
                     <button
                        onClick={onGenerateReport}
                        disabled={isLoading}
                        className="flex items-center justify-center space-x-2 text-sm text-indigo-700 bg-indigo-100 hover:bg-indigo-200 font-semibold py-2 px-4 rounded-lg transition-colors duration-200 disabled:bg-slate-100 disabled:text-slate-400"
                    >
                        <span>{isLoading ? "Regenerating..." : "Regenerate Report"}</span>
                    </button>
                </div>
                <article className="prose prose-slate max-w-none prose-h2:font-bold prose-h3:font-semibold">
                    <ReactMarkdown>{report}</ReactMarkdown>
                </article>
            </div>
        )}
    </div>
  );
};

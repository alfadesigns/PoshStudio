
import React from 'react';

export const Header: React.FC = () => {
  return (
    <header className="py-12 bg-white border-b border-slate-200">
      <div className="max-w-screen-2xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
        <h1 className="text-4xl md:text-5xl font-bold tracking-tight text-slate-900">
          Retail Intelligence Hub
        </h1>
        <p className="mt-4 max-w-3xl mx-auto text-lg text-slate-600">
          AI-Powered Market Analysis, Business Reporting, and Conversational Data Insights.
        </p>
      </div>
    </header>
  );
};
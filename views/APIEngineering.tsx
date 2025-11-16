
import React, { useState } from 'react';
import { testSearchEndpoint } from '../services/poshmarkService';

const DEFAULT_OAUTH_TOKEN = "2344bfde01bd74cf93ae0abe09a2454528ec4d9d7b808aee4867b3ce84bdfe1e";

interface APIEngineeringProps {
  customAuthToken: string;
  setCustomAuthToken: (token: string) => void;
}

export const APIEngineering: React.FC<APIEngineeringProps> = ({ customAuthToken, setCustomAuthToken }) => {
    const [testQuery, setTestQuery] = useState('nike shoes');
    const [jsonResponse, setJsonResponse] = useState<string | null>(null);
    const [isLoading, setIsLoading] = useState(false);

    const handleTestEndpoint = async () => {
        setIsLoading(true);
        setJsonResponse(null);
        const response = await testSearchEndpoint({ query: testQuery, authToken: customAuthToken });
        setJsonResponse(response);
        setIsLoading(false);
    };

    return (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            <div className="space-y-8">
                <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200/50">
                    <h3 className="text-xl font-bold text-slate-800 mb-4">Authentication Token Inspector</h3>
                    <p className="text-sm text-slate-600 mb-2">The application uses a hardcoded OAuth token extracted from the iOS app. For this demo, you can override it for the current session.</p>
                    
                    <div>
                        <label className="block text-sm font-medium text-slate-700">Current Token (Default)</label>
                        <input
                            type="text"
                            readOnly
                            value={DEFAULT_OAUTH_TOKEN}
                            className="mt-1 w-full p-2 border bg-slate-100 border-slate-300 rounded-lg text-xs text-slate-500 cursor-not-allowed"
                        />
                    </div>
                     <div className="mt-4">
                        <label className="block text-sm font-medium text-slate-700">Session Override Token (Optional)</label>
                        <input
                            type="text"
                            value={customAuthToken}
                            onChange={(e) => setCustomAuthToken(e.target.value)}
                            placeholder="Paste a different token here to override"
                            className="mt-1 w-full p-2 border border-slate-300 rounded-lg text-sm focus:ring-indigo-500 focus:border-indigo-500"
                        />
                    </div>
                </div>

                 <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200/50">
                    <h3 className="text-xl font-bold text-slate-800 mb-4">API Endpoint Inspector</h3>
                    <p className="text-sm text-slate-600 mb-4">Test the live `/api/posts` search endpoint directly. This demonstrates the raw data retrieval before it's transformed and visualized.</p>
                    
                     <div>
                        <label className="block text-sm font-medium text-slate-700">Search Query</label>
                         <input
                            type="text"
                            value={testQuery}
                            onChange={(e) => setTestQuery(e.target.value)}
                            className="mt-1 w-full p-2 border border-slate-300 rounded-lg text-sm focus:ring-indigo-500 focus:border-indigo-500"
                        />
                    </div>
                    <button
                        onClick={handleTestEndpoint}
                        disabled={isLoading}
                        className="mt-4 w-full text-white bg-indigo-600 hover:bg-indigo-700 disabled:bg-indigo-300 font-semibold py-2.5 px-4 rounded-lg shadow-sm transition-colors duration-200"
                    >
                        {isLoading ? 'Fetching...' : 'Test Endpoint'}
                    </button>
                </div>
            </div>
             <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200/50 flex flex-col">
                <h3 className="text-xl font-bold text-slate-800 mb-4 flex-shrink-0">Raw JSON Response</h3>
                <div className="flex-grow bg-slate-900 text-slate-200 rounded-lg p-4 overflow-auto text-xs font-mono">
                    <pre>
                        <code>
                            {jsonResponse ? jsonResponse : 'Click "Test Endpoint" to see the live API response.'}
                        </code>
                    </pre>
                </div>
            </div>
        </div>
    );
};

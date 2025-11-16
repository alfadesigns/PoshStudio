
import React, { useState, useCallback, useMemo } from 'react';
import { Header } from './components/Header';
import { TabButton } from './components/TabButton';
import { MarketOverview } from './views/MarketOverview';
import { BrandIntelligence } from './views/BrandIntelligence';
import { DeepAnalysis } from './views/DeepAnalysis';
import { Settings } from './views/Settings';
import { APIEngineering } from './views/APIEngineering';
import { AIReport } from './views/AIReport';
import { AIChat } from './views/AIChat';
import type { AnalysisData, HistoricalData, MarketCategoryKey, ChatMessage, Product } from './types';
import { MARKET_CATEGORIES } from './constants';
import { searchProducts } from './services/poshmarkService';
import { generateMarketInsights, generateBrandInsights, generateFullReport, generateChatResponse } from './services/geminiService';
import { BarChartIcon, MagnifyingGlassIcon, RocketIcon, CogIcon, DocumentTextIcon, ChatBubbleIcon, CodeBracketIcon } from './components/icons/Icons';

type Tab = 'overview' | 'deep-analysis' | 'brand-intelligence' | 'ai-report' | 'ai-chat' | 'api-engineering' | 'settings';

export default function App() {
  const [activeTab, setActiveTab] = useState<Tab>('overview');
  const [isLoading, setIsLoading] = useState(false);
  const [analysisData, setAnalysisData] = useState<AnalysisData | null>(null);
  const [historicalData, setHistoricalData] = useState<HistoricalData[]>([]);
  const [aiInsights, setAiInsights] = useState<string | null>(null);
  const [aiBrandInsights, setAiBrandInsights] = useState<string | null>(null);
  const [aiReport, setAiReport] = useState<string | null>(null);
  const [isReportLoading, setIsReportLoading] = useState(false);
  const [chatHistory, setChatHistory] = useState<ChatMessage[]>([]);
  const [isChatLoading, setIsChatLoading] = useState(false);
  const [chatStatusMessage, setChatStatusMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [customAuthToken, setCustomAuthToken] = useState<string>('');


  const clearAiContent = () => {
    setAiInsights(null);
    setAiBrandInsights(null);
    setAiReport(null);
    setChatHistory([]);
  };

  const handleRunAnalysis = useCallback(async (category: MarketCategoryKey, depth: number) => {
    setIsLoading(true);
    setAnalysisData(null);
    clearAiContent();
    setError(null);
    
    try {
      const allProducts = [];
      const searchTerms = MARKET_CATEGORIES[category].searches;
      for (const term of searchTerms) {
        const products = await searchProducts(term, depth, customAuthToken);
        allProducts.push(...products);
        await new Promise(resolve => setTimeout(resolve, 500));
      }

      if (allProducts.length === 0) {
        throw new Error("No products found for this category. The API might be rate-limiting or the items are out of stock. Please try another category or wait a moment.");
      }

      const currentAnalysis: AnalysisData = {
        products: allProducts,
        category: category,
        searchTerms: searchTerms,
        timestamp: new Date(),
        totalProducts: allProducts.length,
        analysisDepth: depth,
      };

      setAnalysisData(currentAnalysis);

      const insightsPromise = generateMarketInsights(currentAnalysis);

      const newHistoricalEntry: HistoricalData = {
        timestamp: new Date(),
        category,
        avg_price: allProducts.reduce((acc, p) => acc + p.current_price, 0) / allProducts.length,
        total_products: allProducts.length,
        discount_rate: (allProducts.filter(p => p.is_discounted).length / allProducts.length) * 100,
      };
      setHistoricalData(prev => [...prev, newHistoricalEntry]);
      
      const insights = await insightsPromise;
      setAiInsights(insights);

    } catch (err) {
      console.error(err);
      setError(err instanceof Error ? err.message : 'An unknown error occurred during analysis.');
    } finally {
      setIsLoading(false);
    }
  }, [customAuthToken]);
  
  const handleGenerateReport = useCallback(async () => {
      if (!analysisData) return;
      setIsReportLoading(true);
      setAiReport(null);
      const report = await generateFullReport(analysisData, historicalData);
      setAiReport(report);
      setIsReportLoading(false);
  }, [analysisData, historicalData]);
  
  const handleSendMessage = useCallback(async (message: string) => {
    if (!analysisData) return;

    const newHistory: ChatMessage[] = [...chatHistory, { role: 'user', content: message }];
    setChatHistory(newHistory);
    setIsChatLoading(true);
    setChatStatusMessage(null);

    let currentAnalysisData = analysisData;
    let currentHistory = newHistory;
    let needsFinalResponse = true;

    while (needsFinalResponse) {
      const geminiResponse = await generateChatResponse(currentAnalysisData, currentHistory);

      if (geminiResponse.toolCall) {
        const { toolName, args } = geminiResponse.toolCall;
        if (toolName === 'search_for_product') {
          const searchTerm = args.product_name;
          setChatStatusMessage(`Let me look up "${searchTerm}" for you...`);
          
          const newProducts: Product[] = await searchProducts(searchTerm, 30, customAuthToken);
          
          // Merge new products and update analysis data
          const combinedProducts = [...currentAnalysisData.products, ...newProducts];
          const uniqueProducts = Array.from(new Map(combinedProducts.map(p => [p.id, p])).values());
          
          currentAnalysisData = {
              ...currentAnalysisData,
              products: uniqueProducts,
              totalProducts: uniqueProducts.length,
              searchTerms: [...currentAnalysisData.searchTerms, searchTerm]
          };
          setAnalysisData(currentAnalysisData); // Update app state to refresh UI

          const functionResult = `Successfully found ${newProducts.length} new products for "${searchTerm}". The dashboard has been updated with this new data.`;
          currentHistory = [...currentHistory, { role: 'model', content: functionResult }];
          // Loop continues to get a final text response from the model
        }
      } else {
        setChatHistory(prev => [...prev, { role: 'model', content: geminiResponse.text || "I'm sorry, I couldn't process that." }]);
        needsFinalResponse = false;
      }
    }

    setChatStatusMessage(null);
    setIsChatLoading(false);
  }, [analysisData, chatHistory, customAuthToken]);


  const tabContent = useMemo(() => {
    switch (activeTab) {
      case 'overview':
        return <MarketOverview onRunAnalysis={handleRunAnalysis} data={analysisData} historicalData={historicalData} isLoading={isLoading} aiInsights={aiInsights} error={error} />;
      case 'deep-analysis':
        return <DeepAnalysis data={analysisData} />;
      case 'brand-intelligence':
        return <BrandIntelligence data={analysisData} aiBrandInsights={aiBrandInsights} setAiBrandInsights={setAiBrandInsights} />;
      case 'ai-report':
        return <AIReport analysisData={analysisData} report={aiReport} isLoading={isReportLoading} onGenerateReport={handleGenerateReport} />;
      case 'ai-chat':
        return <AIChat analysisData={analysisData} history={chatHistory} isLoading={isChatLoading} onSendMessage={handleSendMessage} statusMessage={chatStatusMessage} />;
      case 'api-engineering':
        return <APIEngineering customAuthToken={customAuthToken} setCustomAuthToken={setCustomAuthToken} />;
      case 'settings':
        return <Settings analysisData={analysisData} historicalData={historicalData} />;
      default:
        return null;
    }
  }, [activeTab, analysisData, historicalData, isLoading, aiInsights, aiBrandInsights, error, handleRunAnalysis, aiReport, isReportLoading, handleGenerateReport, chatHistory, isChatLoading, handleSendMessage, customAuthToken, chatStatusMessage]);

  return (
    <div className="min-h-screen bg-slate-100/50 text-slate-800 flex flex-col">
      <Header />
      <main className="flex-grow max-w-screen-2xl mx-auto px-4 sm:px-6 lg:px-8 py-8 w-full">
        <nav className="flex items-center space-x-1 sm:space-x-2 p-2 bg-white/80 backdrop-blur-sm rounded-full shadow-sm ring-1 ring-slate-200/50 mb-8 max-w-4xl mx-auto">
          <TabButton isActive={activeTab === 'overview'} onClick={() => setActiveTab('overview')}>
            <RocketIcon /> Overview
          </TabButton>
          <TabButton isActive={activeTab === 'deep-analysis'} onClick={() => setActiveTab('deep-analysis')}>
            <MagnifyingGlassIcon /> Deep Dive
          </TabButton>
          <TabButton isActive={activeTab === 'brand-intelligence'} onClick={() => setActiveTab('brand-intelligence')}>
            <BarChartIcon /> Brands
          </TabButton>
          <TabButton isActive={activeTab === 'ai-report'} onClick={() => setActiveTab('ai-report')}>
            <DocumentTextIcon /> AI Report
          </TabButton>
          <TabButton isActive={activeTab === 'ai-chat'} onClick={() => setActiveTab('ai-chat')}>
            <ChatBubbleIcon /> AI Chat
          </TabButton>
           <TabButton isActive={activeTab === 'api-engineering'} onClick={() => setActiveTab('api-engineering')}>
            <CodeBracketIcon /> API
          </TabButton>
          <TabButton isActive={activeTab === 'settings'} onClick={() => setActiveTab('settings')}>
            <CogIcon /> Settings
          </TabButton>
        </nav>
        
        <div className="transition-opacity duration-300">
          {tabContent}
        </div>
      </main>
      <footer className="bg-white border-t border-slate-200 py-4 mt-8">
        <div className="max-w-screen-2xl mx-auto px-4 sm:px-6 lg:px-8 text-center text-sm text-slate-500">
          <p>&copy; {new Date().getFullYear()} Retail Intelligence Hub. Powered by Google Gemini.</p>
        </div>
      </footer>
    </div>
  );
}

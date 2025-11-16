
import React, { useState, useRef, useEffect } from 'react';
import type { AnalysisData, ChatMessage } from '../types';
import { ChatBubbleIcon } from '../components/icons/Icons';
import ReactMarkdown from 'react-markdown';

interface AIChatProps {
  analysisData: AnalysisData | null;
  history: ChatMessage[];
  isLoading: boolean;
  onSendMessage: (message: string) => void;
  statusMessage: string | null;
}

export const AIChat: React.FC<AIChatProps> = ({ analysisData, history, isLoading, onSendMessage, statusMessage }) => {
    const [input, setInput] = useState('');
    const chatEndRef = useRef<null | HTMLDivElement>(null);

    const scrollToBottom = () => {
        chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
    }

    useEffect(scrollToBottom, [history, statusMessage]);

    const handleSend = (e: React.FormEvent) => {
        e.preventDefault();
        if (input.trim() && !isLoading) {
            onSendMessage(input);
            setInput('');
        }
    };

    if (!analysisData) {
        return (
            <div className="text-center py-20 bg-white rounded-2xl shadow-sm border border-slate-200/50">
                <ChatBubbleIcon />
                <h2 className="mt-4 text-2xl font-semibold text-slate-800">Chat with Your Data</h2>
                <p className="mt-2 text-slate-500">First, run an analysis on the 'Overview' tab to start a conversation.</p>
            </div>
        );
    }
    
    return (
        <div className="bg-white rounded-2xl shadow-sm border border-slate-200/50 flex flex-col h-[70vh]">
            <div className="p-4 border-b border-slate-200">
                <h3 className="text-xl font-bold text-slate-800">AI Analyst Chat</h3>
                <p className="text-sm text-slate-500">Ask questions about "{analysisData.category}" or ask me to `look up "new product"`.</p>
            </div>
            <div className="flex-grow p-6 overflow-y-auto space-y-6">
                {history.map((msg, index) => (
                    <div key={index} className={`flex items-start gap-4 ${msg.role === 'user' ? 'justify-end' : ''}`}>
                        {msg.role === 'model' && <div className="w-8 h-8 rounded-full bg-indigo-500 flex-shrink-0" />}
                        <div className={`max-w-xl p-4 rounded-2xl ${msg.role === 'user' ? 'bg-indigo-600 text-white rounded-br-none' : 'bg-slate-100 text-slate-800 rounded-bl-none'}`}>
                            <div className="prose prose-slate prose-sm max-w-none">
                                <ReactMarkdown>{msg.content}</ReactMarkdown>
                            </div>
                        </div>
                    </div>
                ))}
                {statusMessage && (
                    <div className="flex items-start gap-4 justify-center">
                        <div className="max-w-xl p-3 rounded-2xl bg-slate-100 text-slate-600 text-sm italic">
                           {statusMessage}
                        </div>
                    </div>
                )}
                {isLoading && !statusMessage && (
                    <div className="flex items-start gap-4">
                        <div className="w-8 h-8 rounded-full bg-indigo-500 flex-shrink-0" />
                        <div className="max-w-xl p-4 rounded-2xl bg-slate-100 text-slate-800 rounded-bl-none">
                            <div className="flex items-center space-x-2">
                                <div className="w-2 h-2 bg-slate-400 rounded-full animate-pulse [animation-delay:-0.3s]"></div>
                                <div className="w-2 h-2 bg-slate-400 rounded-full animate-pulse [animation-delay:-0.15s]"></div>
                                <div className="w-2 h-2 bg-slate-400 rounded-full animate-pulse"></div>
                            </div>
                        </div>
                    </div>
                )}
                 <div ref={chatEndRef} />
            </div>
            <div className="p-4 border-t border-slate-200">
                <form onSubmit={handleSend} className="flex items-center space-x-4">
                    <input
                        type="text"
                        value={input}
                        onChange={(e) => setInput(e.target.value)}
                        // FIX: Simplified placeholder to prevent potential JSX parsing issues with complex strings.
                        placeholder="Ask about top brands or 'look up a new product'..."
                        className="flex-grow p-3 border border-slate-300 rounded-lg shadow-sm focus:ring-indigo-500 focus:border-indigo-500"
                        disabled={isLoading}
                    />
                    <button type="submit" disabled={isLoading || !input.trim()} className="text-white bg-indigo-600 hover:bg-indigo-700 disabled:bg-indigo-300 font-semibold py-3 px-5 rounded-lg shadow-sm transition-colors duration-200">
                        Send
                    </button>
                </form>
            </div>
        </div>
    );
};

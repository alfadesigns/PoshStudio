
import { GoogleGenAI, FunctionDeclaration, Type } from "@google/genai";
import type { AnalysisData, BrandStats, HistoricalData, ChatMessage } from "../types";

const API_KEY = process.env.API_KEY;
if (!API_KEY) {
  console.warn("API_KEY environment variable not set.");
}

const ai = new GoogleGenAI({ apiKey: API_KEY });
const model = "gemini-2.5-flash";

const searchTool: FunctionDeclaration = {
    name: 'search_for_product',
    description: 'When the user explicitly asks to search or look up a new product, use this tool to search for it on the marketplace.',
    parameters: {
        type: Type.OBJECT,
        properties: {
            product_name: {
                type: Type.STRING,
                description: 'The name of the product or brand to search for, e.g., "Gucci bag" or "Lululemon".'
            }
        },
        required: ['product_name']
    }
};


const formatCurrency = (value: number) => {
    return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', minimumFractionDigits: 0, maximumFractionDigits: 0 }).format(value);
}

const callGemini = async (prompt: string): Promise<string> => {
    try {
        const response = await ai.models.generateContent({ model, contents: prompt });
        return response.text;
    } catch (error) {
        console.error("Error calling Gemini API:", error);
        if (error.message.includes('API key not valid')) {
          return "### Error\nCould not generate AI insights. The provided API key is invalid. Please ensure your `API_KEY` environment variable is set correctly.";
        }
        return "### Error\nAn unexpected error occurred while generating AI insights. Please check the console for more details.";
    }
}

const getAnalysisSummary = (data: AnalysisData) => {
    if (!data || data.products.length === 0) {
        return {
            avg_price: 0, median_price: 0, min_price: 0, max_price: 0,
            discount_rate: 0, avg_discount: 0, topBrands: 'N/A'
        };
    }
    const prices = data.products.map(p => p.current_price);
    const avg_price = prices.reduce((a, b) => a + b, 0) / prices.length;
    const median_price = [...prices].sort((a, b) => a - b)[Math.floor(prices.length / 2)];
    const min_price = Math.min(...prices);
    const max_price = Math.max(...prices);
    const discount_rate = (data.products.filter(p => p.is_discounted).length / data.products.length) * 100;
    
    const discountedProducts = data.products.filter(p => p.is_discounted);
    const avg_discount = discountedProducts.reduce((acc, p) => acc + p.discount_percent, 0) / (discountedProducts.length || 1);

    const brandCounts = data.products.reduce((acc, p) => {
        acc[p.brand] = (acc[p.brand] || 0) + 1;
        return acc;
    }, {} as Record<string, number>);

    const topBrands = Object.entries(brandCounts)
        .sort(([, a], [, b]) => b - a)
        .slice(0, 5)
        .map(([brand, count]) => `${brand} (${count} listings)`)
        .join(', ');

    return {
        avg_price, median_price, min_price, max_price, discount_rate, avg_discount, topBrands
    }
}


export const generateMarketInsights = async (data: AnalysisData): Promise<string> => {
    const summary = getAnalysisSummary(data);

    const prompt = `
      You are a senior business analyst providing a report on an e-commerce marketplace.
      Based on the following real-time market data for the "${data.category}" category, generate a concise, professional executive summary and three actionable strategic recommendations.
      The tone should be insightful, data-driven, and confident.

      **Market Data Snapshot:**
      - **Category:** ${data.category}
      - **Total Products Analyzed:** ${data.totalProducts}
      - **Average Price:** ${formatCurrency(summary.avg_price)}
      - **Price Range:** ${formatCurrency(summary.min_price)} - ${formatCurrency(summary.max_price)}
      - **Discount Rate:** ${summary.discount_rate.toFixed(1)}% of listings are discounted.
      - **Top 5 Brands by Listing Volume:** ${summary.topBrands}

      **Instructions:**
      1.  **### Executive Summary:** Synthesize the key data points into a brief, insightful paragraph.
      2.  **### Strategic Recommendations:** Provide three distinct, numbered, and actionable recommendations based on the data.
      3.  **Formatting:** Use Markdown and bolding for emphasis.
    `;

    return await callGemini(prompt);
};

export const generateBrandInsights = async (brandStats: BrandStats[]): Promise<string> => {
    if (!brandStats || brandStats.length < 2) {
        return "Not enough brand data. Please select at least two brands.";
    }

    const brandDataSummary = brandStats.map(b => 
        `- **${b.brand}**: Avg Price: ${formatCurrency(b.avgPrice)}, Avg Engagement: ${b.avgEngagement.toFixed(0)}, Avg Discount: ${b.avgDiscount.toFixed(1)}%`
    ).join('\n');

    const prompt = `
      You are a head of strategy. Analyze competitive brand positioning based on the provided data.
      
      **Competitive Data:**
      ${brandDataSummary}

      **Instructions:**
      Generate a competitive analysis report with these sections in Markdown:
      1.  **### Brand Positioning Overview:** Identify the premium leader, value leader, and engagement champion.
      2.  **### Pricing & Discount Strategy:** Analyze the different pricing strategies.
      3.  **### Market Opportunity:** Identify potential market gaps or opportunities.
    `;

    return await callGemini(prompt);
};

export const generateFullReport = async (analysisData: AnalysisData, historicalData: HistoricalData[]): Promise<string> => {
    if (!analysisData) return "No data to generate a report.";
    
    const summary = getAnalysisSummary(analysisData);
    
    const topEngagingProducts = [...analysisData.products]
        .sort((a,b) => b.engagement_score - a.engagement_score)
        .slice(0, 3)
        .map(p => `- *${p.title}* by **${p.brand}** (Price: ${formatCurrency(p.current_price)}, Engagement Score: ${p.engagement_score})`)
        .join('\n');

    const prompt = `
        You are a top-tier market analyst AI. Generate a comprehensive business intelligence report.
        **Input Data:**
        - **Category:** ${analysisData.category}
        - **Average Price:** ${formatCurrency(summary.avg_price)}
        - **Discount Rate:** ${summary.discount_rate.toFixed(1)}%
        - **Top Brands by Volume:** ${summary.topBrands}
        - **Top 3 Most Engaging Products:**
        ${topEngagingProducts}

        **Report Structure:**
        1.  **## Executive Summary:** High-level overview.
        2.  **## Detailed Market Analysis:**
            - **### Pricing Environment:** Discuss avg price, range, and market type.
            - **### Competitive Landscape:** Analyze discount rates and brand dominance.
            - **### Consumer Engagement:** Comment on top engaging products.
        3.  **## Strategic Recommendations:** Provide three concrete, numbered, data-driven recommendations.
    `;

    return await callGemini(prompt);
};


export const generateChatResponse = async (
    analysisData: AnalysisData,
    history: ChatMessage[]
): Promise<{ text?: string; toolCall?: { toolName: string; args: any } }> => {
    const summary = getAnalysisSummary(analysisData);

    const systemInstruction = `
        You are an AI market analyst assistant. Your goal is to answer questions based ONLY on the provided data context.
        When the user explicitly asks you to find or look up a new product (e.g., 'look up "red shoes"', 'search for "Nike"'), you MUST use the 'search_for_product' tool with the extracted product name.
        Do not use the tool for general questions. For all other questions, answer directly from the provided data context.
        If you use the tool, do not add any other text to your response.
    `;

    const contents = history.map(msg => ({
        role: msg.role,
        parts: [{ text: msg.content }]
    }));

    // Add data context as the first model message
    contents.unshift({
        role: 'model',
        parts: [{ text: `
            Here is the current data context you are working with:
            - Category: ${analysisData.category}
            - Total Products Analyzed: ${analysisData.totalProducts}
            - Average Price: ${formatCurrency(summary.avg_price)}
            - Median Price: ${formatCurrency(summary.median_price)}
            - Price Range: ${formatCurrency(summary.min_price)} - ${formatCurrency(summary.max_price)}
            - Discount Rate: ${summary.discount_rate.toFixed(1)}% of listings are discounted.
            - Average Discount: ${summary.avg_discount.toFixed(1)}%
            - Top 5 Brands by Volume: ${summary.topBrands}
            - Number of unique brands: ${new Set(analysisData.products.map(p => p.brand)).size}
        `}]
    });


    try {
        const response = await ai.models.generateContent({
            model: model,
            contents: contents,
            config: {
                systemInstruction: systemInstruction,
                tools: [{ functionDeclarations: [searchTool] }],
            }
        });

        const functionCalls = response.functionCalls;
        if (functionCalls && functionCalls.length > 0) {
            const call = functionCalls[0];
            return {
                toolCall: {
                    toolName: call.name,
                    args: call.args
                }
            };
        } else {
            return { text: response.text };
        }
    } catch (error) {
        console.error("Error in generateChatResponse:", error);
        return { text: "Sorry, I encountered an error while processing your request." };
    }
};

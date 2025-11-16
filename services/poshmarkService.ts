
import type { Product, PriceCategory } from '../types';

// --- API Constants from reverse engineering ---
const API_BASE = "https://api.poshmark.com/api";
const DEFAULT_OAUTH_TOKEN = "2344bfde01bd74cf93ae0abe09a2454528ec4d9d7b808aee4867b3ce84bdfe1e";
const AUTH_SESSION_ID = "689535a08102a282ae40019c";
const VISITOR_ID = "68953161f1e0c00683a66759";
const DEVICE_ID = "ios2:bf26e347b4eb6892eed643d679c5e3cb";

const COMMON_PARAMS = {
    'api_version': '0.2',
    'app_version': '9.28',
    'app_type': 'iphone',
    'app_state': 'acv',
    'home_domain': 'us',
    'domain': 'us',
    'format': 'json',
    'gst': 'false',
    'exp': 'all',
    'base_exp': 'all',
    'auth_session_id': AUTH_SESSION_ID,
    'visitor_id': VISITOR_ID,
    'device_id': DEVICE_ID
};

const getHeaders = (authToken?: string) => ({
    'User-Agent': 'Poshmark/9.28 (iPhone13,2; iOS 16.4; Scale/3.00) Alamofire/5.10.2',
    'X-HTTP_AUTHORIZATION': `oauth ${authToken || DEFAULT_OAUTH_TOKEN}`,
});


// --- Data Transformation ---
const getPriceCategory = (price: number): PriceCategory => {
    if (price < 25) return 'Budget';
    if (price < 75) return 'Low-Mid';
    if (price < 200) return 'Mid-Range';
    if (price < 500) return 'Premium';
    return 'Luxury';
};

const safeFloat = (value: any, defaultValue = 0.0): number => {
    if (value === null || value === undefined) return defaultValue;
    if (typeof value === 'number') return value;
    if (typeof value === 'string') {
        const cleaned = value.replace(/[^\d.-]/g, '');
        const num = parseFloat(cleaned);
        return isNaN(num) ? defaultValue : num;
    }
    return defaultValue;
}

const safeInt = (value: any, defaultValue = 0): number => {
    const floatVal = safeFloat(value, defaultValue);
    return Math.round(floatVal);
}


const transformApiProduct = (item: any, searchTerm: string): Product | null => {
    try {
        const current_price = safeFloat(item.price_amount?.val || item.price);
        if (current_price <= 0) return null; // Skip items without a valid price

        const original_price = safeFloat(item.original_price_amount?.val || item.original_price, current_price);
        
        let discount_percent = 0;
        let discount_amount = 0;
        let is_discounted = false;

        if (original_price > current_price) {
            discount_amount = original_price - current_price;
            discount_percent = (discount_amount / original_price) * 100;
            is_discounted = true;
        }

        const likes = safeInt(item.aggregates?.likes || item.like_count);
        const comments = safeInt(item.aggregates?.comments || item.comment_count);
        const shares = safeInt(item.aggregates?.shares || item.share_count);
        const engagement_score = (likes * 1) + (comments * 2) + (shares * 3);
        
        return {
            id: item.id,
            title: item.title,
            brand: item.brand || 'N/A',
            size: item.size_obj?.display || item.size || 'N/A',
            condition: item.condition || 'N/A',
            timestamp: new Date(), // API doesn't provide a creation timestamp for listings in search
            category: item.category || 'N/A',
            department: item.department || 'N/A',
            search_term: searchTerm,
            current_price,
            original_price,
            currency: item.price_amount?.currency_symbol || '$',
            discount_amount,
            discount_percent: parseFloat(discount_percent.toFixed(2)),
            is_discounted,
            likes,
            comments,
            shares,
            engagement_score,
            engagement_rate: engagement_score / current_price,
            seller_username: item.creator_username || 'N/A',
            price_category: getPriceCategory(current_price),
            market_position_score: Math.min(10, (engagement_score / current_price) * 100),
        };
    } catch (error) {
        console.error("Error transforming product data:", item, error);
        return null;
    }
};

// --- API Call Helper ---
const makeApiRequest = async (searchParams: Record<string, string>, authToken?: string) => {
    const proxy = 'https://corsproxy.io/?';
    const targetUrl = new URL(`${API_BASE}/posts`);
    targetUrl.search = new URLSearchParams({ ...COMMON_PARAMS, ...searchParams }).toString();
    
    const finalUrl = `${proxy}${encodeURIComponent(targetUrl.toString())}`;

    const response = await fetch(finalUrl, {
        method: 'GET',
        headers: getHeaders(authToken)
    });

    if (!response.ok) {
        if (response.status === 429) {
             throw new Error('Too many requests. Please wait a moment and try again.');
        }
         console.error(`Poshmark API error: ${response.status} ${response.statusText}`, await response.text());
         throw new Error(`Failed to fetch data from Poshmark API (Status: ${response.status}).`);
    }

    return response;
};


// --- Service Functions ---
export const searchProducts = async (query: string, maxResults: number, authToken?: string): Promise<Product[]> => {
    const searchParams = {
        'request': JSON.stringify({ 'filters': {'inventory_status': ['available']}, 'query': query }),
        'nm': 'sl_all',
        'summarize': 'true',
        'src': 'dir',
        'end_of_search_v2': 'true',
        'suggested_filters_count': '40'
    };
    
    try {
        const response = await makeApiRequest(searchParams, authToken);
        const json = await response.json();
        
        if (!json.data || !Array.isArray(json.data)) {
            console.warn('Poshmark API response did not contain a data array.');
            return [];
        }

        const products = json.data
            .slice(0, maxResults)
            .map((item: any) => transformApiProduct(item, query))
            .filter((p: Product | null): p is Product => p !== null);

        return products;
    } catch (error) {
        console.error('Error in searchProducts:', error);
        if (error.message.toLowerCase().includes('failed to fetch')) {
             throw new Error('A network error occurred. The app uses a CORS proxy, which might be down.');
        }
        throw error;
    }
};

export const testSearchEndpoint = async ({ query, authToken }: { query: string; authToken?: string; }): Promise<string> => {
     const searchParams = {
        'request': JSON.stringify({ 'filters': {'inventory_status': ['available']}, 'query': query }),
        'nm': 'sl_all', 'summarize': 'true', 'src': 'dir', 'end_of_search_v2': 'true', 'suggested_filters_count': '40'
    };
    try {
        const response = await makeApiRequest(searchParams, authToken);
        const rawJson = await response.json();
        return JSON.stringify(rawJson, null, 2);
    } catch (error) {
        console.error('Error in testSearchEndpoint:', error);
        return `Error: ${error.message}`;
    }
};

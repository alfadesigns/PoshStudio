
export type PriceCategory = 'Budget' | 'Low-Mid' | 'Mid-Range' | 'Premium' | 'Luxury';

export interface Product {
  id: string;
  title: string;
  brand: string;
  size: string;
  condition: string;
  timestamp: Date;
  category: string;
  department: string;
  search_term: string;
  current_price: number;
  original_price: number;
  currency: string;
  discount_amount: number;
  discount_percent: number;
  is_discounted: boolean;
  likes: number;
  comments: number;
  shares: number;
  engagement_score: number;
  engagement_rate: number;
  seller_username: string;
  price_category: PriceCategory;
  market_position_score: number;
}

export interface AnalysisData {
  products: Product[];
  category: MarketCategoryKey;
  searchTerms: string[];
  timestamp: Date;
  totalProducts: number;
  analysisDepth: number;
}

export interface HistoricalData {
  timestamp: Date;
  category: MarketCategoryKey;
  avg_price: number;
  total_products: number;
  discount_rate: number;
}

export interface BrandStats {
  brand: string;
  avgPrice: number;
  productCount: number;
  avgEngagement: number;
  avgDiscount: number;
}

export interface MarketCategory {
  searches: string[];
  description: string;
  typical_range: string;
  color: string;
}

export type MarketCategoryKey = keyof typeof import('./constants').MARKET_CATEGORIES;

export interface ChatMessage {
  role: 'user' | 'model';
  content: string;
}
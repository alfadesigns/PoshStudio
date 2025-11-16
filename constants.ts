
import type { MarketCategory } from './types';

export const MARKET_CATEGORIES: Record<string, MarketCategory> = {
  "Luxury Handbags": {
      searches: ["louis vuitton bag", "chanel bag", "gucci handbag", "prada bag"],
      description: "Premium designer handbags and luxury accessories.",
      typical_range: "$200 - $5,000+",
      color: "#8e44ad"
  },
  "Athletic Wear": {
      searches: ["lululemon", "nike athletic", "under armour", "athleta"],
      description: "Premium athletic and activewear brands.",
      typical_range: "$20 - $150",
      color: "#27ae60"
  },
  "Designer Denim": {
      searches: ["designer jeans", "7 for all mankind", "citizens of humanity", "ag jeans"],
      description: "High-end denim and luxury jeans.",
      typical_range: "$50 - $300",
      color: "#3498db"
  },
  "Luxury Shoes": {
      searches: ["louboutin", "jimmy choo", "manolo blahnik", "designer heels"],
      description: "Premium footwear and designer shoes.",
      typical_range: "$100 - $1,500+",
      color: "#e74c3c"
  },
  "Coach Collection": {
      searches: ["coach bag", "coach purse", "coach crossbody", "coach tote"],
      description: "Coach brand analysis across product lines.",
      typical_range: "$50 - $800",
      color: "#f39c12"
  }
};

export const CHART_COLORS = ['#6366f1', '#84cc16', '#f97316', '#3b82f6', '#ec4899', '#14b8a6'];

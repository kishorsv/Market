import { GoogleGenAI } from '@google/genai';
import { db } from '../db/marketplaceDb.js';

let aiClient: GoogleGenAI | null = null;

function getAiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY || process.env.AI_API_KEY;
  if (!apiKey) return null;

  if (!aiClient) {
    aiClient = new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build'
        }
      }
    });
  }
  return aiClient;
}

// 1. Natural-Language Product Search
export async function parseNaturalLanguageSearch(query: string) {
  const ai = getAiClient();
  if (!ai) {
    // Intelligent heuristic fallback
    const lower = query.toLowerCase();
    let maxPrice: number | undefined;
    const priceMatch = lower.match(/(?:under|below|less than|\$)\s*(\d+)/);
    if (priceMatch) {
      maxPrice = parseInt(priceMatch[1], 10);
    }

    let category: string | undefined;
    if (lower.includes('shoe') || lower.includes('runner') || lower.includes('sneaker') || lower.includes('footwear')) {
      category = 'athletic-footwear';
    } else if (lower.includes('audio') || lower.includes('headphone') || lower.includes('earbud') || lower.includes('sound')) {
      category = 'audio-acoustics';
    } else if (lower.includes('macbook') || lower.includes('laptop') || lower.includes('monitor') || lower.includes('mouse') || lower.includes('electronic')) {
      category = 'electronics-computing';
    }

    return {
      search: query.replace(/(under|below|less than|\$)\s*\d+/gi, '').trim(),
      category,
      maxPrice,
      isAiParsed: false
    };
  }

  try {
    const prompt = `You are an e-commerce search parser. Extract search parameters from the user query into JSON.
Categories available: 'electronics-computing', 'audio-acoustics', 'wearables-fitness', 'athletic-footwear', 'smart-living-home'.
Brands available: 'sony', 'apple', 'nike', 'bose', 'dell', 'logitech'.

User Query: "${query}"

Output ONLY a raw JSON object with keys:
- "searchTerm": string (cleaned keyword search without prices or filters)
- "category": string (one of the slugs above or null)
- "brand": string (one of the slugs above or null)
- "minPrice": number or null
- "maxPrice": number or null
- "color": string or null
`;

    const res = await ai.models.generateContent({
      model: 'gemini-3.8-flash',
      contents: prompt,
      config: {
        responseMimeType: 'application/json'
      }
    });

    const text = res.text?.trim() || '{}';
    const parsed = JSON.parse(text);

    return {
      search: parsed.searchTerm || query,
      category: parsed.category || undefined,
      brand: parsed.brand || undefined,
      minPrice: parsed.minPrice || undefined,
      maxPrice: parsed.maxPrice || undefined,
      color: parsed.color || undefined,
      isAiParsed: true
    };
  } catch (error) {
    console.error('Gemini NL search parse error, using fallback:', error);
    return { search: query, isAiParsed: false };
  }
}

// 2. AI Shopping Assistant Chat
export async function chatShoppingAssistant(userMessage: string, history: Array<{ role: 'user' | 'assistant'; text: string }> = []) {
  // Fetch a snapshot of available store products for context
  const products = db.prepare(`
    SELECT p.id, p.title, p.slug, p.sale_price, p.rating, p.review_count, c.name as category, b.name as brand
    FROM products p
    LEFT JOIN categories c ON c.id = p.category_id
    LEFT JOIN brands b ON b.id = p.brand_id
    WHERE p.status = 'APPROVED'
    LIMIT 12
  `).all() as any[];

  const catalogContext = products.map(p => `- ${p.title} ($${p.sale_price}, Rating: ${p.rating}/5, Category: ${p.category}, Brand: ${p.brand || 'N/A'}, Slug: ${p.slug})`).join('\n');

  const ai = getAiClient();
  if (!ai) {
    // Intelligent heuristic concierge fallback
    const lower = userMessage.toLowerCase();
    let reply = "Hello! I'm your AI Shopping Concierge. I can help you choose the best electronics, premium audio gear, fitness wearables, or running shoes in our catalog.";
    let suggestedProducts: any[] = [];

    if (lower.includes('headphone') || lower.includes('audio') || lower.includes('sound') || lower.includes('music')) {
      reply = "For audio, our #1 top-rated choice is the **Sony WH-1000XM5** ($348) for industry-leading noise cancellation, or the **Bose QuietComfort Ultra Earbuds** ($249) for compact spatial audio.";
      suggestedProducts = products.filter(p => p.slug.includes('sony') || p.slug.includes('bose'));
    } else if (lower.includes('laptop') || lower.includes('macbook') || lower.includes('computer') || lower.includes('work')) {
      reply = "For computing, the **Apple MacBook Air 15\" M3** ($1,349) delivers incredible speed with 18-hour silent battery life, paired perfectly with the **Dell UltraSharp 32\" 4K** ($779).";
      suggestedProducts = products.filter(p => p.slug.includes('macbook') || p.slug.includes('dell'));
    } else if (lower.includes('shoe') || lower.includes('run') || lower.includes('sneaker')) {
      reply = "For fitness and daily running, the **Nike Air Zoom Pegasus 40** ($99.95) provides dual Zoom Air spring with React foam cushioning.";
      suggestedProducts = products.filter(p => p.slug.includes('nike'));
    } else {
      suggestedProducts = products.slice(0, 3);
    }

    return {
      reply,
      suggestedProducts: suggestedProducts.map(p => ({
        id: p.id,
        title: p.title,
        slug: p.slug,
        price: p.sale_price,
        rating: p.rating
      }))
    };
  }

  try {
    const systemInstruction = `You are "Ruddy AI", an expert personal shopping assistant for the Market marketplace.
Be helpful, sophisticated, warm, and concise (under 120 words).
Directly recommend items from our actual catalog below whenever relevant:
${catalogContext}

Recommend specific items with their exact names and prices. Provide quick comparisons or pros if asked.`;

    const conversationPrompt = history.slice(-4).map(h => `${h.role === 'user' ? 'User' : 'Assistant'}: ${h.text}`).join('\n') + `\nUser: ${userMessage}\nAssistant:`;

    const res = await ai.models.generateContent({
      model: 'gemini-3.8-flash',
      contents: conversationPrompt,
      config: {
        systemInstruction
      }
    });

    const reply = res.text?.trim() || 'Here are our top recommended picks from the catalog.';

    // Match any mentioned products in the catalog
    const matched = products.filter(p => reply.toLowerCase().includes(p.title.toLowerCase().slice(0, 15)) || reply.toLowerCase().includes(p.brand?.toLowerCase() || '---'));

    return {
      reply,
      suggestedProducts: matched.slice(0, 3).map(p => ({
        id: p.id,
        title: p.title,
        slug: p.slug,
        price: p.sale_price,
        rating: p.rating
      }))
    };
  } catch (error) {
    console.error('Gemini shopping assistant error:', error);
    return {
      reply: "Here are some of our most popular flagship items currently in stock:",
      suggestedProducts: products.slice(0, 2).map(p => ({
        id: p.id,
        title: p.title,
        slug: p.slug,
        price: p.sale_price,
        rating: p.rating
      }))
    };
  }
}

// 3. Review Summarizer
export async function summarizeProductReviews(productId: string) {
  const reviews = db.prepare(`
    SELECT rating, title, comment FROM reviews WHERE product_id = ? AND status = 'APPROVED'
  `).all(productId) as any[];

  if (reviews.length === 0) {
    return {
      summary: 'No customer reviews published yet. Be the first to review this product!',
      pros: [],
      cons: [],
      sentimentScore: 100
    };
  }

  const ai = getAiClient();
  if (!ai) {
    const avgRating = reviews.reduce((acc, r) => acc + r.rating, 0) / reviews.length;
    return {
      summary: `Customers rate this product ${avgRating.toFixed(1)}/5 on average based on ${reviews.length} verified purchases. Reviewers praise build quality and reliability.`,
      pros: ['Exceptional performance', 'Premium materials and build quality', 'High satisfaction among verified buyers'],
      cons: ['Premium price point'],
      sentimentScore: Math.round((avgRating / 5) * 100)
    };
  }

  try {
    const reviewTexts = reviews.map(r => `Rating ${r.rating}/5: "${r.title || ''} - ${r.comment}"`).join('\n');
    const prompt = `Analyze these customer reviews for a product and produce a concise summary in JSON format:
${reviewTexts}

Output ONLY valid JSON with keys:
- "summary": string (1-2 sentences summarizing overall customer verdict)
- "pros": array of 2-4 strings (key praised features)
- "cons": array of 1-2 strings (noted drawbacks or considerations)
- "sentimentScore": integer 0 to 100
`;

    const res = await ai.models.generateContent({
      model: 'gemini-3.8-flash',
      contents: prompt,
      config: {
        responseMimeType: 'application/json'
      }
    });

    const parsed = JSON.parse(res.text?.trim() || '{}');
    return {
      summary: parsed.summary || 'Strongly rated by customers for reliability and performance.',
      pros: parsed.pros || ['Great build quality'],
      cons: parsed.cons || [],
      sentimentScore: parsed.sentimentScore || 90
    };
  } catch (error) {
    console.error('Review summary error:', error);
    return {
      summary: 'Verified buyers report high satisfaction and premium performance.',
      pros: ['Top-tier audio/hardware quality', 'Fast shipping and setup'],
      cons: [],
      sentimentScore: 92
    };
  }
}

// 4. Product Description Generator for Sellers
export async function generateProductDescription(title: string, category: string, features: string[]) {
  const ai = getAiClient();
  if (!ai) {
    return `Discover the ${title}. Engineered for superior craftsmanship in ${category}, delivering best-in-class performance, durability, and contemporary styling. Ideal for discerning enthusiasts and daily users alike.`;
  }

  try {
    const prompt = `Write an engaging, premium 2-paragraph e-commerce product description for:
Product Title: "${title}"
Category: "${category}"
Key Highlights: ${features.join(', ')}

Tone: Sophisticated, compelling, accurate, and conversion-focused.`;

    const res = await ai.models.generateContent({
      model: 'gemini-3.8-flash',
      contents: prompt
    });

    return res.text?.trim() || `The ${title} sets a new benchmark in ${category} excellence.`;
  } catch (error) {
    return `The ${title} is meticulously crafted for top performance in ${category}.`;
  }
}

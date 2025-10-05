const OpenAI = require('openai');
require('dotenv').config();

class OpenAIService {
  constructor() {
    if (!process.env.OPENAI_API_KEY) {
      throw new Error('OpenAI API key is required');
    }

    this.client = new OpenAI({
      apiKey: process.env.OPENAI_API_KEY,
    });

    this.MODEL = 'gpt-3.5-turbo';
    this.MAX_TOKENS = 1000;
    this.TEMPERATURE = 0.7;
  }

  /**
   * Generate AI recommendations based on places and user query
   */
  async generateRecommendations(request) {
    try {
      const { message, places, userLocation, chatHistory = [] } = request;

      // Build context for AI
      const placesContext = this.buildPlacesContext(places);
      const locationContext = this.buildLocationContext(userLocation);
      const historyContext = this.buildHistoryContext(chatHistory);

      // Create the prompt
      const userPrompt = `
Kullanıcı Konumu: ${locationContext}
Kullanıcı Sorusu: "${message}"
${historyContext}

Yakındaki Mekanlar:
${placesContext}

Görevin:
1. Kullanıcının sorusunu analiz et
2. En uygun mekanları öner ve nedenlerini açıkla
3. Samimi ve yardımcı bir ton kullan
4. Her mekan için öne çıkan özelliklerini belirt
5. Eğer hiç uygun mekan yoksa, alternatif önerilerde bulun

Lütfen yanıtını JSON formatında ver:
{
  "response": "Kullanıcıya verilecek genel yanıt",
  "recommendations": [
    {
      "place_id": "mekan_id_buraya",
      "reason": "Bu mekanı neden öneriyorsun",
      "highlight": "En öne çıkan özelliği",
      "priority": 1-10 arası priorite puanı
    }
  ],
  "summary": "Kısa özet",
  "searchSuggestions": ["benzer arama önerileri"]
}`;

      const completion = await this.client.chat.completions.create({
        model: this.MODEL,
        messages: [
          { 
            role: 'system', 
            content: 'Sen yerel mekan önerilerinde uzman, samimi ve yardımcı bir asistansın. Türkçe yanıtlar veriyorsun.' 
          },
          { role: 'user', content: userPrompt }
        ],
        max_tokens: this.MAX_TOKENS,
        temperature: this.TEMPERATURE,
      });

      const responseText = completion.choices[0]?.message?.content;
      if (!responseText) {
        throw new Error('Empty response from OpenAI');
      }

      // Parse JSON response
      const aiResponse = this.parseAIResponse(responseText);
      
      // Validate and enhance recommendations
      const validatedRecommendations = this.validateRecommendations(aiResponse.recommendations, places);
      
      return {
        ...aiResponse,
        recommendations: validatedRecommendations,
      };
    } catch (error) {
      console.error('OpenAI Service error:', error);
      
      // Fallback response
      return this.createFallbackResponse(request);
    }
  }

  /**
   * Analyze image and generate location-based suggestions
   */
  async analyzeImageForPlaces(imageUrl, userMessage, userLocation) {
    try {
      const prompt = `
Kullanıcı şu fotoğrafı paylaştı ve şu mesajı yazdı: "${userMessage}"

Kullanıcı konumu: ${this.buildLocationContext(userLocation)}

Fotoğrafa bakarak:
1. Neyi aradığını anla
2. Bu türde yerler için öneriler ver
3. Konumuna yakın benzer yerleri öner

Samimi ve yardımcı bir dille yanıtla. Türkçe yanıt ver.`;

      const completion = await this.client.chat.completions.create({
        model: 'gpt-4-vision-preview',
        messages: [
          {
            role: 'user',
            content: [
              { type: 'text', text: prompt },
              { 
                type: 'image_url', 
                image_url: { 
                  url: imageUrl,
                  detail: 'low'
                }
              }
            ]
          }
        ],
        max_tokens: 500,
      });

      return completion.choices[0]?.message?.content || 'Fotoğrafı analiz edemedim. Tekrar dener misin?';
    } catch (error) {
      console.error('Image analysis error:', error);
      return 'Fotoğrafı analiz ederken bir sorun yaşadım. Lütfen tekrar deneyin.';
    }
  }

  /**
   * Analyze user intent to determine if clarification is needed or search can proceed
   */
  async analyzeUserIntent(message, chatHistory = [], userLocation) {
    try {
      const historyContext = this.buildHistoryContext(chatHistory);
      const locationContext = userLocation ? this.buildLocationContext(userLocation) : '';
      
      const prompt = `
Sen bir akıllı asistansın. Kullanıcının mesajını analiz et ve ne yapmak istediğini belirle.

Kullanıcı Mesajı: "${message}"
Konum: ${locationContext}
${historyContext}

Kullanıcının isteği AÇIK ve SPESİFİK mi yoksa BELIRSIZ mi?

AÇIK/SPESİFİK örnekler:
- "pizzacı arıyorum"
- "yakında kahveci var mı"
- "restoran öner"
- "market nerede"

BELİRSİZ örnekler:
- "canımız sıkıldı"
- "ne yapalım"
- "bir şeyler yapmak istiyoruz"
- "arkadaşlarla vakit geçirmek istiyorum"

Eğer AÇIK/SPESİFİK ise:
- intent: "SEARCH_READY"
- search_query: arama terimi ver
- response: "Harika! Size uygun yerleri buluyorum..."

Eğer BELİRSİZ ise:
- intent: "CLARIFY_NEEDED" 
- suggested_questions: detay alma soruları
- response: samimi detay alma mesajı

SADECE ŞU JSON FORMATINDA YANIT VER:
{
  "intent": "CLARIFY_NEEDED" veya "SEARCH_READY",
  "response": "kullanıcıya gönderilecek mesaj",
  "confidence": 0.1-1.0 arası güven skoru,
  "suggested_questions": ["soru1", "soru2"] (sadece CLARIFY_NEEDED için),
  "search_query": "arama terimi" (sadece SEARCH_READY için)
}`;

      const completion = await this.client.chat.completions.create({
        model: this.MODEL,
        messages: [
          { role: 'user', content: prompt }
        ],
        max_tokens: 300,
        temperature: 0.3,
      });

      const responseText = completion.choices[0]?.message?.content;
      if (!responseText) {
        throw new Error('Empty response from OpenAI');
      }

      return this.parseIntentResponse(responseText);
    } catch (error) {
      console.error('Intent analysis error:', error);
      // Fallback: assume search ready
      return {
        intent: 'SEARCH_READY',
        response: 'Size uygun yerleri arıyorum...',
        confidence: 0.5,
        search_query: message
      };
    }
  }

  /**
   * Build places context for AI prompt
   */
  buildPlacesContext(places) {
    if (!places || places.length === 0) {
      return 'Yakında uygun mekan bulunamadı.';
    }

    return places.map((place, index) => {
      return `${index + 1}. ${place.name}
   - Tür: ${place.type || 'Bilinmiyor'}
   - Puan: ${place.rating || 'N/A'}/5
   - Mesafe: ${place.distance || 'Bilinmiyor'}
   - Etiketler: ${place.tags ? place.tags.join(', ') : 'Yok'}
   - ${place.isOpen !== undefined ? (place.isOpen ? 'Açık' : 'Kapalı') : 'Durum bilinmiyor'}
   - ID: ${place.id || place.googlePlaceId}`;
    }).join('\n\n');
  }

  /**
   * Build location context
   */
  buildLocationContext(location) {
    if (!location) return 'Konum bilinmiyor';
    
    const parts = [];
    if (location.city) parts.push(location.city);
    if (location.country) parts.push(location.country);
    
    return parts.length > 0 
      ? parts.join(', ')
      : `${location.latitude.toFixed(4)}, ${location.longitude.toFixed(4)}`;
  }

  /**
   * Build chat history context
   */
  buildHistoryContext(history) {
    if (!history || history.length === 0) return '';

    const recentHistory = history.slice(-6); // Last 6 messages
    const context = recentHistory.map(msg => 
      `${msg.type === 'user' ? 'Kullanıcı' : 'Asistan'}: ${msg.content}`
    ).join('\n');

    return `\nÖnceki Konuşma:\n${context}\n`;
  }

  /**
   * Parse AI response from JSON
   */
  parseAIResponse(responseText) {
    try {
      // Clean up the response text
      const cleanText = responseText.replace(/```json\s*|\s*```/g, '').trim();
      const parsed = JSON.parse(cleanText);

      return {
        response: parsed.response || 'Üzgünüm, yanıt oluşturamadım.',
        recommendations: parsed.recommendations || [],
        summary: parsed.summary || '',
        searchSuggestions: parsed.searchSuggestions || [],
      };
    } catch (error) {
      console.error('JSON parse error:', error);
      
      // Fallback: treat as plain text
      return {
        response: responseText,
        recommendations: [],
        summary: responseText.slice(0, 100) + '...',
        searchSuggestions: [],
      };
    }
  }

  /**
   * Parse intent response from ChatGPT
   */
  parseIntentResponse(responseText) {
    try {
      // Clean the response - remove markdown code blocks if any
      const cleanResponse = responseText.replace(/```json\n?|```\n?/g, '').trim();
      const parsed = JSON.parse(cleanResponse);
      
      return {
        intent: parsed.intent === 'CLARIFY_NEEDED' ? 'CLARIFY_NEEDED' : 'SEARCH_READY',
        response: parsed.response || 'Size yardımcı olmaya çalışıyorum...',
        confidence: Math.max(0.1, Math.min(1.0, parsed.confidence || 0.5)),
        suggested_questions: parsed.suggested_questions || [],
        search_query: parsed.search_query || undefined
      };
    } catch (error) {
      console.error('Failed to parse intent response:', error);
      // Fallback
      return {
        intent: 'SEARCH_READY',
        response: 'Size uygun yerleri arıyorum...',
        confidence: 0.5,
        search_query: undefined
      };
    }
  }

  /**
   * Validate and filter recommendations
   */
  validateRecommendations(recommendations, places) {
    if (!recommendations || !places) return [];
    
    const placeIds = new Set(places.map(p => (p.id || p.googlePlaceId).toString()));
    
    return recommendations
      .filter(rec => placeIds.has(rec.place_id))
      .sort((a, b) => (b.priority || 0) - (a.priority || 0))
      .slice(0, 10); // Limit to top 10
  }

  /**
   * Create fallback response when AI fails
   */
  createFallbackResponse(request) {
    const { places, message } = request;
    
    if (!places || places.length === 0) {
      return {
        response: 'Üzgünüm, aradığınız kriterlerde mekan bulamadım. Farklı arama terimleri deneyebilirsiniz.',
        recommendations: [],
        summary: 'Mekan bulunamadı',
        searchSuggestions: ['Yakın restoran', 'Kahveci', 'Alışveriş merkezi'],
      };
    }

    // Simple fallback recommendations
    const topPlaces = places
      .sort((a, b) => (b.rating || 0) - (a.rating || 0))
      .slice(0, 3);

    const recommendations = topPlaces.map((place, index) => ({
      place_id: (place.id || place.googlePlaceId).toString(),
      reason: `${place.rating || 'N/A'}/5 puana sahip popüler bir mekan`,
      highlight: (place.tags && place.tags[0]) || place.type || 'Önerilen mekan',
      priority: 10 - index,
    }));

    return {
      response: `İşte size uygun olabilecek mekanlar:`,
      recommendations,
      summary: `${topPlaces.length} mekan önerisi`,
      searchSuggestions: [],
    };
  }
}

module.exports = new OpenAIService();
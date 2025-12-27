import OpenAI from 'openai'
import { SentimentAnalysis, BusinessRecommendation } from '@/types'

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
})

export class AIAnalysisService {
  /**
   * Analiza el sentimiento de una review individual
   */
  static async analyzeSentiment(reviewText: string, rating: number): Promise<SentimentAnalysis> {
    try {
      const prompt = `Analiza el siguiente comentario de una review de negocio.
Rating: ${rating}/5
Comentario: "${reviewText}"

Por favor, proporciona:
1. Sentimiento general (positive, negative, o neutral)
2. Puntaje de sentimiento de -1 (muy negativo) a 1 (muy positivo)
3. Temas principales mencionados (máximo 5)
4. Palabras clave importantes (máximo 5)

Responde SOLO con un JSON válido en el siguiente formato:
{
  "sentiment": "positive|negative|neutral",
  "score": 0.0,
  "topics": ["tema1", "tema2"],
  "keywords": ["palabra1", "palabra2"]
}`

      const response = await openai.chat.completions.create({
        model: 'gpt-4o-mini',
        messages: [
          {
            role: 'system',
            content: 'Eres un experto en análisis de sentimientos de reviews de negocios. Respondes siempre en formato JSON válido.',
          },
          {
            role: 'user',
            content: prompt,
          },
        ],
        temperature: 0.3,
        response_format: { type: 'json_object' },
      })

      const result = JSON.parse(response.choices[0].message.content || '{}')

      return {
        sentiment: result.sentiment || 'neutral',
        score: result.score || 0,
        topics: result.topics || [],
        keywords: result.keywords || [],
      }
    } catch (error) {
      console.error('Error analyzing sentiment:', error)
      // Fallback basado en rating
      return {
        sentiment: rating >= 4 ? 'positive' : rating <= 2 ? 'negative' : 'neutral',
        score: (rating - 3) / 2,
        topics: [],
        keywords: [],
      }
    }
  }

  /**
   * Genera recomendaciones basadas en el análisis de múltiples reviews
   */
  static async generateRecommendations(
    reviews: Array<{
      rating: number
      text: string | null
      sentiment: string | null
      topics: string[]
    }>,
    businessName: string
  ): Promise<BusinessRecommendation[]> {
    try {
      // Preparar resumen de reviews
      const totalReviews = reviews.length
      const avgRating = reviews.reduce((sum, r) => sum + r.rating, 0) / totalReviews
      const positiveCount = reviews.filter(r => r.sentiment === 'positive').length
      const negativeCount = reviews.filter(r => r.sentiment === 'negative').length

      // Extraer temas más frecuentes
      const topicFrequency: Record<string, number> = {}
      reviews.forEach(review => {
        review.topics.forEach(topic => {
          topicFrequency[topic] = (topicFrequency[topic] || 0) + 1
        })
      })

      const topTopics = Object.entries(topicFrequency)
        .sort(([, a], [, b]) => b - a)
        .slice(0, 10)
        .map(([topic]) => topic)

      // Reviews negativas para análisis
      const negativeReviews = reviews
        .filter(r => r.rating <= 2 && r.text)
        .slice(0, 10)
        .map(r => r.text)
        .join('\n')

      const prompt = `Analiza las siguientes estadísticas de un negocio llamado "${businessName}":

Total de reviews: ${totalReviews}
Rating promedio: ${avgRating.toFixed(1)}/5
Reviews positivas: ${positiveCount}
Reviews negativas: ${negativeCount}
Temas más mencionados: ${topTopics.join(', ')}

Ejemplos de reviews negativas:
${negativeReviews || 'No hay reviews negativas'}

Genera 3-5 recomendaciones accionables para mejorar el negocio. Para cada recomendación, proporciona:
1. Categoría (servicio, producto, ambiente, atención, limpieza, etc.)
2. Prioridad (high, medium, low)
3. Título breve
4. Descripción del problema
5. 2-3 acciones específicas para implementar
6. Impacto esperado

Responde SOLO con un JSON válido en el siguiente formato:
{
  "recommendations": [
    {
      "category": "string",
      "priority": "high|medium|low",
      "title": "string",
      "description": "string",
      "actionItems": ["acción1", "acción2"],
      "impact": "string"
    }
  ]
}`

      const response = await openai.chat.completions.create({
        model: 'gpt-4o',
        messages: [
          {
            role: 'system',
            content: 'Eres un consultor experto en mejora de negocios que analiza reviews de clientes. Proporcionas recomendaciones específicas y accionables. Respondes siempre en formato JSON válido.',
          },
          {
            role: 'user',
            content: prompt,
          },
        ],
        temperature: 0.7,
        response_format: { type: 'json_object' },
      })

      const result = JSON.parse(response.choices[0].message.content || '{"recommendations":[]}')
      return result.recommendations || []
    } catch (error) {
      console.error('Error generating recommendations:', error)
      return []
    }
  }

  /**
   * Genera una respuesta automática a una review
   */
  static async generateReviewResponse(
    reviewText: string,
    rating: number,
    businessName: string,
    sentiment: string
  ): Promise<string> {
    try {
      const prompt = `Genera una respuesta profesional y personalizada a esta review de ${businessName}:

Rating: ${rating}/5
Sentimiento: ${sentiment}
Comentario: "${reviewText}"

La respuesta debe:
- Ser cordial y profesional
- Agradecer al cliente
- Abordar los puntos mencionados específicamente
- Si es negativa: reconocer el problema, disculparse si es apropiado, y ofrecer una solución
- Si es positiva: agradecer genuinamente y reforzar aspectos positivos
- Ser breve (máximo 100 palabras)
- Estar en español
- No usar emojis excesivos

Genera SOLO la respuesta, sin comillas ni formato adicional.`

      const response = await openai.chat.completions.create({
        model: 'gpt-4o',
        messages: [
          {
            role: 'system',
            content: 'Eres un asistente que genera respuestas profesionales a reviews de negocios. Tus respuestas son empáticas, específicas y orientadas a la solución.',
          },
          {
            role: 'user',
            content: prompt,
          },
        ],
        temperature: 0.8,
        max_tokens: 200,
      })

      return response.choices[0].message.content?.trim() || 'Gracias por tu comentario.'
    } catch (error) {
      console.error('Error generating review response:', error)

      // Fallback genérico
      if (rating >= 4) {
        return `¡Gracias por tu excelente review! Nos alegra saber que disfrutaste tu experiencia en ${businessName}. Esperamos verte pronto.`
      } else {
        return `Gracias por tu feedback. Lamentamos que tu experiencia no haya sido la esperada. Tomamos en cuenta tus comentarios para mejorar. Por favor contáctanos directamente para resolver cualquier inquietud.`
      }
    }
  }

  /**
   * Genera insights generales del período
   */
  static async generateInsights(
    totalReviews: number,
    avgRating: number,
    positiveTopics: string[],
    negativeTopics: string[],
    trend: 'up' | 'down' | 'stable'
  ): Promise<string> {
    try {
      const prompt = `Genera insights breves (3-4 puntos) basados en estas estadísticas:

Total reviews: ${totalReviews}
Rating promedio: ${avgRating.toFixed(1)}/5
Tendencia: ${trend === 'up' ? 'mejorando' : trend === 'down' ? 'decreciendo' : 'estable'}
Aspectos positivos más mencionados: ${positiveTopics.join(', ') || 'ninguno'}
Aspectos negativos más mencionados: ${negativeTopics.join(', ') || 'ninguno'}

Proporciona 3-4 insights clave en formato de lista con viñetas. Sé específico y accionable.`

      const response = await openai.chat.completions.create({
        model: 'gpt-4o-mini',
        messages: [
          {
            role: 'system',
            content: 'Eres un analista de datos experto en métricas de satisfacción del cliente.',
          },
          {
            role: 'user',
            content: prompt,
          },
        ],
        temperature: 0.5,
        max_tokens: 300,
      })

      return response.choices[0].message.content?.trim() || ''
    } catch (error) {
      console.error('Error generating insights:', error)
      return 'No hay insights disponibles en este momento.'
    }
  }
}

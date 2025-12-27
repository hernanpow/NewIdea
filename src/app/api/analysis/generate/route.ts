import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { AIAnalysisService } from '@/services/ai-analysis.service'
import { subDays } from 'date-fns'

/**
 * Genera un análisis completo del período especificado
 */
export async function POST(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions)

    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { businessId, days = 30 } = await req.json()

    if (!businessId) {
      return NextResponse.json(
        { error: 'Business ID is required' },
        { status: 400 }
      )
    }

    // Verificar que el negocio pertenezca al usuario
    const business = await prisma.business.findFirst({
      where: {
        id: businessId,
        userId: session.user.id,
      },
    })

    if (!business) {
      return NextResponse.json({ error: 'Business not found' }, { status: 404 })
    }

    // Calcular período
    const periodEnd = new Date()
    const periodStart = subDays(periodEnd, days)

    // Obtener reviews del período
    const reviews = await prisma.review.findMany({
      where: {
        businessId,
        publishedAt: {
          gte: periodStart,
          lte: periodEnd,
        },
      },
      orderBy: {
        publishedAt: 'desc',
      },
    })

    if (reviews.length === 0) {
      return NextResponse.json(
        { error: 'No reviews found for this period' },
        { status: 404 }
      )
    }

    // Calcular estadísticas
    const totalReviews = reviews.length
    const averageRating =
      reviews.reduce((sum, r) => sum + r.rating, 0) / totalReviews

    const positiveCount = reviews.filter(r => r.sentiment === 'positive').length
    const neutralCount = reviews.filter(r => r.sentiment === 'neutral').length
    const negativeCount = reviews.filter(r => r.sentiment === 'negative').length

    // Extraer temas positivos y negativos
    const positiveTopics: string[] = []
    const negativeTopics: string[] = []

    reviews.forEach(review => {
      if (review.sentiment === 'positive') {
        positiveTopics.push(...review.topics)
      } else if (review.sentiment === 'negative') {
        negativeTopics.push(...review.topics)
      }
    })

    // Contar frecuencias
    const topPositiveTopics = [...new Set(positiveTopics)]
      .map(topic => ({
        topic,
        count: positiveTopics.filter(t => t === topic).length,
      }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 5)
      .map(t => t.topic)

    const topNegativeTopics = [...new Set(negativeTopics)]
      .map(topic => ({
        topic,
        count: negativeTopics.filter(t => t === topic).length,
      }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 5)
      .map(t => t.topic)

    // Generar recomendaciones con IA
    const recommendations = await AIAnalysisService.generateRecommendations(
      reviews.map(r => ({
        rating: r.rating,
        text: r.text,
        sentiment: r.sentiment,
        topics: r.topics,
      })),
      business.name
    )

    // Generar insights
    const insights = await AIAnalysisService.generateInsights(
      totalReviews,
      averageRating,
      topPositiveTopics,
      topNegativeTopics,
      averageRating >= 4 ? 'up' : averageRating <= 3 ? 'down' : 'stable'
    )

    // Guardar análisis en la base de datos
    const analysis = await prisma.analysis.create({
      data: {
        businessId,
        periodStart,
        periodEnd,
        totalReviews,
        averageRating,
        positiveCount,
        neutralCount,
        negativeCount,
        topPositiveTopics,
        topNegativeTopics,
        recommendations: JSON.stringify(recommendations),
        insights,
      },
    })

    // Crear notificación
    await prisma.notification.create({
      data: {
        userId: session.user.id,
        businessId,
        type: 'analysis_ready',
        title: 'Análisis completado',
        message: `Se generó un nuevo análisis para ${business.name} con ${totalReviews} reviews`,
      },
    })

    return NextResponse.json({
      success: true,
      analysis: {
        ...analysis,
        recommendations,
      },
    })
  } catch (error: any) {
    console.error('Error generating analysis:', error)
    return NextResponse.json(
      { error: error.message || 'Failed to generate analysis' },
      { status: 500 }
    )
  }
}

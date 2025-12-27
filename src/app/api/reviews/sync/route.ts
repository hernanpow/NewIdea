import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { GoogleBusinessService } from '@/services/google-business.service'
import { AIAnalysisService } from '@/services/ai-analysis.service'

/**
 * Sincroniza las reviews de un negocio específico
 */
export async function POST(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions)

    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { businessId } = await req.json()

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

    if (!business.accessToken) {
      return NextResponse.json(
        { error: 'No access token available' },
        { status: 400 }
      )
    }

    // Crear servicio de Google Business
    const gbService = new GoogleBusinessService(
      business.accessToken,
      business.refreshToken || undefined
    )

    // Obtener reviews desde Google
    const googleReviews = await gbService.getReviews(business.googleLocationId)

    // Procesar y guardar cada review
    let newReviewsCount = 0
    let updatedReviewsCount = 0

    for (const gReview of googleReviews) {
      const rating = GoogleBusinessService.convertRating(gReview.starRating)

      // Analizar sentimiento si hay texto
      let sentiment = null
      let sentimentScore = null
      let topics: string[] = []

      if (gReview.comment) {
        const analysis = await AIAnalysisService.analyzeSentiment(
          gReview.comment,
          rating
        )
        sentiment = analysis.sentiment
        sentimentScore = analysis.score
        topics = analysis.topics
      }

      // Guardar o actualizar la review
      const existingReview = await prisma.review.findUnique({
        where: { googleReviewId: gReview.reviewId },
      })

      if (existingReview) {
        await prisma.review.update({
          where: { googleReviewId: gReview.reviewId },
          data: {
            text: gReview.comment || null,
            hasOwnerResponse: !!gReview.reviewReply,
            ownerResponseText: gReview.reviewReply?.comment || null,
            ownerResponseAt: gReview.reviewReply?.updateTime
              ? new Date(gReview.reviewReply.updateTime)
              : null,
            sentiment,
            sentimentScore,
            topics,
          },
        })
        updatedReviewsCount++
      } else {
        await prisma.review.create({
          data: {
            businessId: business.id,
            googleReviewId: gReview.reviewId,
            authorName: gReview.reviewer.displayName,
            authorPhotoUrl: gReview.reviewer.profilePhotoUrl || null,
            rating,
            text: gReview.comment || null,
            publishedAt: new Date(gReview.createTime),
            hasOwnerResponse: !!gReview.reviewReply,
            ownerResponseText: gReview.reviewReply?.comment || null,
            ownerResponseAt: gReview.reviewReply?.updateTime
              ? new Date(gReview.reviewReply.updateTime)
              : null,
            sentiment,
            sentimentScore,
            topics,
          },
        })
        newReviewsCount++

        // Crear notificación para nueva review
        if (rating <= 2) {
          await prisma.notification.create({
            data: {
              userId: session.user.id,
              businessId: business.id,
              type: 'negative_review',
              title: 'Nueva review negativa',
              message: `${gReview.reviewer.displayName} dejó una review de ${rating} estrellas`,
            },
          })
        } else {
          await prisma.notification.create({
            data: {
              userId: session.user.id,
              businessId: business.id,
              type: 'new_review',
              title: 'Nueva review',
              message: `${gReview.reviewer.displayName} dejó una review de ${rating} estrellas`,
            },
          })
        }
      }
    }

    // Actualizar estadísticas del negocio
    const allReviews = await prisma.review.findMany({
      where: { businessId: business.id },
    })

    const avgRating =
      allReviews.reduce((sum, r) => sum + r.rating, 0) / allReviews.length || 0

    await prisma.business.update({
      where: { id: business.id },
      data: {
        totalReviews: allReviews.length,
        averageRating: avgRating,
        lastSyncedAt: new Date(),
      },
    })

    return NextResponse.json({
      success: true,
      newReviews: newReviewsCount,
      updatedReviews: updatedReviewsCount,
      totalReviews: allReviews.length,
    })
  } catch (error: any) {
    console.error('Error syncing reviews:', error)
    return NextResponse.json(
      { error: error.message || 'Failed to sync reviews' },
      { status: 500 }
    )
  }
}

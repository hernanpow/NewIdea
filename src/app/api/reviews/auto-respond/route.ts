import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { AIAnalysisService } from '@/services/ai-analysis.service'
import { GoogleBusinessService } from '@/services/google-business.service'

/**
 * Genera una respuesta automática para una review
 */
export async function POST(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions)

    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { reviewId, autoSend = false } = await req.json()

    if (!reviewId) {
      return NextResponse.json(
        { error: 'Review ID is required' },
        { status: 400 }
      )
    }

    // Obtener la review
    const review = await prisma.review.findUnique({
      where: { id: reviewId },
      include: {
        business: true,
      },
    })

    if (!review) {
      return NextResponse.json({ error: 'Review not found' }, { status: 404 })
    }

    // Verificar que el negocio pertenezca al usuario
    if (review.business.userId !== session.user.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    // Verificar si ya tiene respuesta del dueño
    if (review.hasOwnerResponse) {
      return NextResponse.json(
        { error: 'Review already has a response' },
        { status: 400 }
      )
    }

    // Generar respuesta con IA
    const generatedResponse = await AIAnalysisService.generateReviewResponse(
      review.text || '',
      review.rating,
      review.business.name,
      review.sentiment || 'neutral'
    )

    // Verificar si ya existe una respuesta automática pendiente
    const existingAutoResponse = await prisma.autoResponse.findUnique({
      where: { reviewId },
    })

    let autoResponse

    if (existingAutoResponse) {
      // Actualizar la existente
      autoResponse = await prisma.autoResponse.update({
        where: { reviewId },
        data: {
          generatedResponse,
        },
      })
    } else {
      // Crear nueva
      autoResponse = await prisma.autoResponse.create({
        data: {
          businessId: review.business.id,
          reviewId,
          generatedResponse,
          isApproved: autoSend,
        },
      })
    }

    // Si autoSend está activado, enviar directamente
    if (autoSend && review.business.accessToken) {
      try {
        const gbService = new GoogleBusinessService(
          review.business.accessToken,
          review.business.refreshToken || undefined
        )

        await gbService.replyToReview(
          review.googleReviewId,
          generatedResponse
        )

        // Actualizar el registro
        await prisma.autoResponse.update({
          where: { id: autoResponse.id },
          data: {
            isSent: true,
            sentAt: new Date(),
          },
        })

        await prisma.review.update({
          where: { id: reviewId },
          data: {
            hasOwnerResponse: true,
            ownerResponseText: generatedResponse,
            ownerResponseAt: new Date(),
          },
        })

        return NextResponse.json({
          success: true,
          autoResponse,
          sent: true,
        })
      } catch (error: any) {
        console.error('Error sending auto response:', error)
        return NextResponse.json({
          success: true,
          autoResponse,
          sent: false,
          error: 'Failed to send response to Google',
        })
      }
    }

    return NextResponse.json({
      success: true,
      autoResponse,
      sent: false,
    })
  } catch (error: any) {
    console.error('Error generating auto response:', error)
    return NextResponse.json(
      { error: error.message || 'Failed to generate auto response' },
      { status: 500 }
    )
  }
}

/**
 * Aprueba y envía una respuesta automática
 */
export async function PATCH(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions)

    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { autoResponseId, approved, customResponse } = await req.json()

    if (!autoResponseId) {
      return NextResponse.json(
        { error: 'Auto response ID is required' },
        { status: 400 }
      )
    }

    // Obtener la respuesta automática
    const autoResponse = await prisma.autoResponse.findUnique({
      where: { id: autoResponseId },
      include: {
        review: true,
        business: true,
      },
    })

    if (!autoResponse) {
      return NextResponse.json(
        { error: 'Auto response not found' },
        { status: 404 }
      )
    }

    // Verificar permisos
    if (autoResponse.business.userId !== session.user.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    if (!approved) {
      // Si no se aprueba, eliminar
      await prisma.autoResponse.delete({
        where: { id: autoResponseId },
      })

      return NextResponse.json({
        success: true,
        approved: false,
      })
    }

    // Si se aprueba, enviar a Google
    const responseText = customResponse || autoResponse.generatedResponse

    if (!autoResponse.business.accessToken) {
      return NextResponse.json(
        { error: 'No access token available' },
        { status: 400 }
      )
    }

    try {
      const gbService = new GoogleBusinessService(
        autoResponse.business.accessToken,
        autoResponse.business.refreshToken || undefined
      )

      await gbService.replyToReview(
        autoResponse.review.googleReviewId,
        responseText
      )

      // Actualizar registros
      await prisma.autoResponse.update({
        where: { id: autoResponseId },
        data: {
          isApproved: true,
          isSent: true,
          sentAt: new Date(),
          generatedResponse: responseText,
        },
      })

      await prisma.review.update({
        where: { id: autoResponse.reviewId },
        data: {
          hasOwnerResponse: true,
          ownerResponseText: responseText,
          ownerResponseAt: new Date(),
        },
      })

      return NextResponse.json({
        success: true,
        approved: true,
        sent: true,
      })
    } catch (error: any) {
      console.error('Error sending approved response:', error)
      return NextResponse.json(
        { error: 'Failed to send response to Google' },
        { status: 500 }
      )
    }
  } catch (error: any) {
    console.error('Error processing auto response approval:', error)
    return NextResponse.json(
      { error: error.message || 'Failed to process approval' },
      { status: 500 }
    )
  }
}

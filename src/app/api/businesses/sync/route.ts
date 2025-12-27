import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { GoogleBusinessService } from '@/services/google-business.service'

/**
 * Sincroniza los negocios desde Google My Business
 */
export async function POST(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions)

    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    // Obtener el access token del usuario
    const account = await prisma.account.findFirst({
      where: {
        userId: session.user.id,
        provider: 'google',
      },
    })

    if (!account?.access_token) {
      return NextResponse.json(
        { error: 'No Google account connected' },
        { status: 400 }
      )
    }

    // Crear servicio de Google Business
    const gbService = new GoogleBusinessService(
      account.access_token,
      account.refresh_token || undefined
    )

    // Obtener ubicaciones
    const locations = await gbService.getLocations()

    // Guardar o actualizar en la base de datos
    const businesses = await Promise.all(
      locations.map(async (location: any) => {
        return prisma.business.upsert({
          where: {
            googleLocationId: location.name,
          },
          update: {
            name: location.title || '',
            address: location.storefrontAddress
              ? `${location.storefrontAddress.addressLines?.join(', ')}, ${location.storefrontAddress.locality}`
              : null,
            phone: location.phoneNumbers?.primaryPhone || null,
            website: location.websiteUri || null,
            category: location.categories?.primaryCategory?.displayName || null,
            googleAccountEmail: session.user.email || null,
            accessToken: account.access_token,
            refreshToken: account.refresh_token,
            lastSyncedAt: new Date(),
          },
          create: {
            userId: session.user.id,
            googleLocationId: location.name,
            name: location.title || '',
            address: location.storefrontAddress
              ? `${location.storefrontAddress.addressLines?.join(', ')}, ${location.storefrontAddress.locality}`
              : null,
            phone: location.phoneNumbers?.primaryPhone || null,
            website: location.websiteUri || null,
            category: location.categories?.primaryCategory?.displayName || null,
            googleAccountEmail: session.user.email || null,
            accessToken: account.access_token,
            refreshToken: account.refresh_token,
            lastSyncedAt: new Date(),
          },
        })
      })
    )

    return NextResponse.json({
      success: true,
      count: businesses.length,
      businesses,
    })
  } catch (error: any) {
    console.error('Error syncing businesses:', error)
    return NextResponse.json(
      { error: error.message || 'Failed to sync businesses' },
      { status: 500 }
    )
  }
}

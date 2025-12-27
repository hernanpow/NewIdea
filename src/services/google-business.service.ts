import { google } from 'googleapis'
import { OAuth2Client } from 'google-auth-library'
import { GoogleReview, GoogleLocation } from '@/types'

export class GoogleBusinessService {
  private oauth2Client: OAuth2Client

  constructor(accessToken: string, refreshToken?: string) {
    this.oauth2Client = new google.auth.OAuth2(
      process.env.GOOGLE_CLIENT_ID,
      process.env.GOOGLE_CLIENT_SECRET,
      process.env.NEXTAUTH_URL + '/api/auth/callback/google'
    )

    this.oauth2Client.setCredentials({
      access_token: accessToken,
      refresh_token: refreshToken,
    })
  }

  /**
   * Obtiene las ubicaciones (negocios) vinculadas a la cuenta
   */
  async getLocations(): Promise<GoogleLocation[]> {
    try {
      const mybusiness = google.mybusinessaccountmanagement({
        version: 'v1',
        auth: this.oauth2Client,
      })

      // Primero obtener las cuentas
      const accountsResponse = await mybusiness.accounts.list()
      const accounts = accountsResponse.data.accounts || []

      if (accounts.length === 0) {
        return []
      }

      // Para cada cuenta, obtener las ubicaciones
      const allLocations: GoogleLocation[] = []

      for (const account of accounts) {
        const mybusinessbusinessinformation = google.mybusinessbusinessinformation({
          version: 'v1',
          auth: this.oauth2Client,
        })

        const locationsResponse = await mybusinessbusinessinformation.accounts.locations.list({
          parent: account.name!,
          readMask: 'name,title,phoneNumbers,websiteUri,categories,storefrontAddress',
        })

        const locations = locationsResponse.data.locations || []
        allLocations.push(...(locations as any))
      }

      return allLocations
    } catch (error) {
      console.error('Error fetching locations:', error)
      throw new Error('Failed to fetch Google Business locations')
    }
  }

  /**
   * Obtiene las reviews de una ubicación específica
   */
  async getReviews(locationName: string): Promise<GoogleReview[]> {
    try {
      const mybusiness = google.mybusinessaccountmanagement({
        version: 'v1',
        auth: this.oauth2Client,
      })

      // Usar la API de reviews
      const response = await mybusiness.accounts.locations.reviews.list({
        parent: locationName,
      })

      return (response.data.reviews || []) as any
    } catch (error) {
      console.error('Error fetching reviews:', error)
      throw new Error('Failed to fetch reviews')
    }
  }

  /**
   * Responde a una review
   */
  async replyToReview(reviewName: string, comment: string): Promise<void> {
    try {
      const mybusiness = google.mybusinessaccountmanagement({
        version: 'v1',
        auth: this.oauth2Client,
      })

      await mybusiness.accounts.locations.reviews.updateReply({
        name: reviewName,
        requestBody: {
          comment,
        },
      })
    } catch (error) {
      console.error('Error replying to review:', error)
      throw new Error('Failed to reply to review')
    }
  }

  /**
   * Elimina una respuesta a una review
   */
  async deleteReviewReply(reviewName: string): Promise<void> {
    try {
      const mybusiness = google.mybusinessaccountmanagement({
        version: 'v1',
        auth: this.oauth2Client,
      })

      await mybusiness.accounts.locations.reviews.deleteReply({
        name: reviewName,
      })
    } catch (error) {
      console.error('Error deleting review reply:', error)
      throw new Error('Failed to delete review reply')
    }
  }

  /**
   * Convierte el rating de string a número
   */
  static convertRating(starRating: string): number {
    const ratingMap: Record<string, number> = {
      ONE: 1,
      TWO: 2,
      THREE: 3,
      FOUR: 4,
      FIVE: 5,
    }
    return ratingMap[starRating] || 0
  }

  /**
   * Refresca el access token usando el refresh token
   */
  async refreshAccessToken(): Promise<{ accessToken: string; expiresAt: Date }> {
    try {
      const { credentials } = await this.oauth2Client.refreshAccessToken()

      return {
        accessToken: credentials.access_token!,
        expiresAt: new Date(credentials.expiry_date!),
      }
    } catch (error) {
      console.error('Error refreshing access token:', error)
      throw new Error('Failed to refresh access token')
    }
  }
}

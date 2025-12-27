// Tipos para Google Business Profile API
export interface GoogleReview {
  reviewId: string
  reviewer: {
    profilePhotoUrl?: string
    displayName: string
  }
  starRating: 'ONE' | 'TWO' | 'THREE' | 'FOUR' | 'FIVE'
  comment?: string
  createTime: string
  updateTime: string
  reviewReply?: {
    comment: string
    updateTime: string
  }
}

export interface GoogleLocation {
  name: string
  locationKey: {
    placeId: string
  }
  title: string
  phoneNumbers?: {
    primaryPhone: string
  }
  websiteUri?: string
  categories: {
    primaryCategory: {
      displayName: string
    }
  }
  address: {
    addressLines: string[]
    locality: string
    administrativeArea: string
    postalCode: string
  }
}

// Tipos para análisis de sentimiento
export interface SentimentAnalysis {
  sentiment: 'positive' | 'negative' | 'neutral'
  score: number // -1 to 1
  topics: string[]
  keywords: string[]
}

// Tipos para recomendaciones
export interface BusinessRecommendation {
  category: string
  priority: 'high' | 'medium' | 'low'
  title: string
  description: string
  actionItems: string[]
  impact: string
}

// Tipos para estadísticas del dashboard
export interface DashboardStats {
  totalReviews: number
  averageRating: number
  ratingTrend: number // porcentaje de cambio
  positivePercentage: number
  negativePercentage: number
  neutralPercentage: number
  responseRate: number
  averageResponseTime: number // en horas
  recentReviews: number // últimos 7 días
}

// Tipos para gráficos
export interface RatingDistribution {
  rating: number
  count: number
  percentage: number
}

export interface ReviewTrend {
  date: string
  count: number
  averageRating: number
}

export interface TopicFrequency {
  topic: string
  count: number
  sentiment: 'positive' | 'negative' | 'mixed'
}

// Tipo para notificaciones
export interface NotificationData {
  type: 'new_review' | 'negative_review' | 'analysis_ready' | 'response_needed'
  title: string
  message: string
  businessId?: string
  reviewId?: string
}

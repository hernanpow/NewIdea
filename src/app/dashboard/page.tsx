"use client"

import { useSession } from "next-auth/react"
import { useRouter } from "next/navigation"
import { useEffect, useState } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Star, TrendingUp, MessageSquare, AlertCircle } from "lucide-react"

interface Business {
  id: string
  name: string
  averageRating: number | null
  totalReviews: number
  lastSyncedAt: Date | null
}

interface DashboardStats {
  totalReviews: number
  averageRating: number
  positivePercentage: number
  negativePercentage: number
  pendingResponses: number
}

export default function Dashboard() {
  const { data: session, status } = useSession()
  const router = useRouter()
  const [businesses, setBusinesses] = useState<Business[]>([])
  const [selectedBusiness, setSelectedBusiness] = useState<string | null>(null)
  const [stats, setStats] = useState<DashboardStats | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [isSyncing, setIsSyncing] = useState(false)

  useEffect(() => {
    if (status === "unauthenticated") {
      router.push("/auth/signin")
    }
  }, [status, router])

  useEffect(() => {
    if (session) {
      loadBusinesses()
    }
  }, [session])

  const loadBusinesses = async () => {
    setIsLoading(true)
    try {
      const response = await fetch("/api/businesses")
      if (response.ok) {
        const data = await response.json()
        setBusinesses(data.businesses || [])
        if (data.businesses?.length > 0) {
          setSelectedBusiness(data.businesses[0].id)
        }
      }
    } catch (error) {
      console.error("Error loading businesses:", error)
    } finally {
      setIsLoading(false)
    }
  }

  const syncBusinesses = async () => {
    setIsSyncing(true)
    try {
      const response = await fetch("/api/businesses/sync", {
        method: "POST",
      })

      if (response.ok) {
        await loadBusinesses()
        alert("Negocios sincronizados exitosamente")
      } else {
        alert("Error al sincronizar negocios")
      }
    } catch (error) {
      console.error("Error syncing businesses:", error)
      alert("Error al sincronizar negocios")
    } finally {
      setIsSyncing(false)
    }
  }

  const syncReviews = async () => {
    if (!selectedBusiness) return

    setIsSyncing(true)
    try {
      const response = await fetch("/api/reviews/sync", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ businessId: selectedBusiness }),
      })

      if (response.ok) {
        const data = await response.json()
        alert(`Sincronizadas ${data.newReviews} reviews nuevas`)
        await loadBusinesses()
      } else {
        alert("Error al sincronizar reviews")
      }
    } catch (error) {
      console.error("Error syncing reviews:", error)
      alert("Error al sincronizar reviews")
    } finally {
      setIsSyncing(false)
    }
  }

  const generateAnalysis = async () => {
    if (!selectedBusiness) return

    setIsSyncing(true)
    try {
      const response = await fetch("/api/analysis/generate", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ businessId: selectedBusiness, days: 30 }),
      })

      if (response.ok) {
        alert("Análisis generado exitosamente")
      } else {
        const error = await response.json()
        alert(error.error || "Error al generar análisis")
      }
    } catch (error) {
      console.error("Error generating analysis:", error)
      alert("Error al generar análisis")
    } finally {
      setIsSyncing(false)
    }
  }

  if (status === "loading" || isLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <div className="text-lg">Cargando...</div>
      </div>
    )
  }

  if (!session) {
    return null
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <nav className="bg-white shadow-sm border-b">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between h-16 items-center">
            <div>
              <h1 className="text-2xl font-bold text-gray-900">
                Review Analysis SaaS
              </h1>
            </div>
            <div className="flex items-center gap-4">
              <span className="text-sm text-gray-600">{session.user?.email}</span>
              <Button
                variant="outline"
                onClick={() => router.push("/api/auth/signout")}
              >
                Cerrar Sesión
              </Button>
            </div>
          </div>
        </div>
      </nav>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {businesses.length === 0 ? (
          <Card>
            <CardHeader>
              <CardTitle>Conecta tu negocio</CardTitle>
              <CardDescription>
                Sincroniza tu cuenta de Google My Business para comenzar
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Button onClick={syncBusinesses} disabled={isSyncing}>
                {isSyncing ? "Sincronizando..." : "Sincronizar Negocios"}
              </Button>
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-6">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-3xl font-bold text-gray-900">Dashboard</h2>
                <p className="text-gray-600 mt-1">
                  Analiza y gestiona las reviews de tu negocio
                </p>
              </div>
              <div className="flex gap-2">
                <Button onClick={syncReviews} disabled={isSyncing}>
                  {isSyncing ? "Sincronizando..." : "Sincronizar Reviews"}
                </Button>
                <Button onClick={generateAnalysis} disabled={isSyncing}>
                  Generar Análisis
                </Button>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">
                    Total Reviews
                  </CardTitle>
                  <MessageSquare className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">
                    {businesses.find(b => b.id === selectedBusiness)?.totalReviews || 0}
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">
                    Rating Promedio
                  </CardTitle>
                  <Star className="h-4 w-4 text-yellow-500" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">
                    {(businesses.find(b => b.id === selectedBusiness)?.averageRating || 0).toFixed(1)}
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">
                    Tendencia
                  </CardTitle>
                  <TrendingUp className="h-4 w-4 text-green-500" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">-</div>
                  <p className="text-xs text-muted-foreground">
                    Sincroniza para ver tendencias
                  </p>
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">
                    Reviews sin Responder
                  </CardTitle>
                  <AlertCircle className="h-4 w-4 text-orange-500" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">-</div>
                  <p className="text-xs text-muted-foreground">
                    Sincroniza para ver pendientes
                  </p>
                </CardContent>
              </Card>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <Card>
                <CardHeader>
                  <CardTitle>Negocios Conectados</CardTitle>
                  <CardDescription>
                    Selecciona un negocio para ver detalles
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="space-y-2">
                    {businesses.map((business) => (
                      <div
                        key={business.id}
                        className={`p-4 rounded-lg border cursor-pointer transition-colors ${
                          selectedBusiness === business.id
                            ? "border-blue-500 bg-blue-50"
                            : "border-gray-200 hover:bg-gray-50"
                        }`}
                        onClick={() => setSelectedBusiness(business.id)}
                      >
                        <div className="flex items-center justify-between">
                          <div>
                            <h3 className="font-semibold">{business.name}</h3>
                            <p className="text-sm text-gray-600">
                              {business.totalReviews} reviews
                            </p>
                          </div>
                          <div className="flex items-center gap-1">
                            <Star className="h-4 w-4 text-yellow-500 fill-yellow-500" />
                            <span className="font-semibold">
                              {(business.averageRating || 0).toFixed(1)}
                            </span>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle>Próximos Pasos</CardTitle>
                  <CardDescription>
                    Comienza a analizar tus reviews
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    <div className="flex items-start gap-3">
                      <div className="flex h-8 w-8 items-center justify-center rounded-full bg-blue-100 text-blue-600 font-semibold">
                        1
                      </div>
                      <div>
                        <h4 className="font-semibold">Sincroniza Reviews</h4>
                        <p className="text-sm text-gray-600">
                          Importa todas las reviews de tu negocio desde Google
                        </p>
                      </div>
                    </div>
                    <div className="flex items-start gap-3">
                      <div className="flex h-8 w-8 items-center justify-center rounded-full bg-blue-100 text-blue-600 font-semibold">
                        2
                      </div>
                      <div>
                        <h4 className="font-semibold">Genera Análisis</h4>
                        <p className="text-sm text-gray-600">
                          Obtén insights y recomendaciones con IA
                        </p>
                      </div>
                    </div>
                    <div className="flex items-start gap-3">
                      <div className="flex h-8 w-8 items-center justify-center rounded-full bg-blue-100 text-blue-600 font-semibold">
                        3
                      </div>
                      <div>
                        <h4 className="font-semibold">Responde Automáticamente</h4>
                        <p className="text-sm text-gray-600">
                          Configura respuestas automáticas a tus clientes
                        </p>
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>
          </div>
        )}
      </main>
    </div>
  )
}

import Link from "next/link"

export default function Home() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center p-24">
      <div className="z-10 w-full max-w-5xl items-center justify-between font-mono text-sm">
        <div className="flex flex-col items-center gap-8">
          <h1 className="text-6xl font-bold text-center bg-gradient-to-r from-blue-600 to-purple-600 text-transparent bg-clip-text">
            Review Analysis SaaS
          </h1>
          <p className="text-xl text-center text-gray-600 max-w-2xl">
            Analiza automáticamente las reviews de tu negocio en Google My Business,
            obtén recomendaciones inteligentes y mejora la satisfacción de tus clientes.
          </p>
          <div className="flex gap-4 mt-8">
            <Link
              href="/dashboard"
              className="px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors font-semibold"
            >
              Ir al Dashboard
            </Link>
            <Link
              href="/api/auth/signin"
              className="px-6 py-3 border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors font-semibold"
            >
              Iniciar Sesión
            </Link>
          </div>
          <div className="mt-16 grid grid-cols-1 md:grid-cols-3 gap-8 w-full">
            <div className="p-6 border border-gray-200 rounded-lg">
              <h3 className="text-xl font-semibold mb-2">📊 Análisis Inteligente</h3>
              <p className="text-gray-600">
                Analiza sentimientos, puntuaciones y tendencias de tus reviews con IA
              </p>
            </div>
            <div className="p-6 border border-gray-200 rounded-lg">
              <h3 className="text-xl font-semibold mb-2">💡 Recomendaciones</h3>
              <p className="text-gray-600">
                Recibe sugerencias personalizadas para mejorar tu negocio
              </p>
            </div>
            <div className="p-6 border border-gray-200 rounded-lg">
              <h3 className="text-xl font-semibold mb-2">🤖 Respuestas Automáticas</h3>
              <p className="text-gray-600">
                Responde automáticamente a reviews con IA contextual
              </p>
            </div>
          </div>
        </div>
      </div>
    </main>
  )
}

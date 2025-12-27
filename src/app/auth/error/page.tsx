"use client"

import Link from "next/link"
import { useSearchParams } from "next/navigation"

export default function AuthError() {
  const searchParams = useSearchParams()
  const error = searchParams.get("error")

  const errorMessages: Record<string, string> = {
    Configuration: "Error de configuración del servidor.",
    AccessDenied: "Acceso denegado. No tienes permisos para acceder.",
    Verification: "El token de verificación ha expirado o ya fue usado.",
    OAuthSignin: "Error al iniciar sesión con Google.",
    OAuthCallback: "Error en el callback de OAuth.",
    OAuthCreateAccount: "No se pudo crear la cuenta.",
    EmailCreateAccount: "No se pudo crear la cuenta con el email.",
    Callback: "Error en el callback de autenticación.",
    OAuthAccountNotLinked: "Esta cuenta ya está vinculada con otro proveedor.",
    EmailSignin: "Error al enviar el email de verificación.",
    CredentialsSignin: "Credenciales incorrectas.",
    SessionRequired: "Debes iniciar sesión para acceder a esta página.",
    default: "Ocurrió un error durante la autenticación.",
  }

  const message = error ? errorMessages[error] || errorMessages.default : errorMessages.default

  return (
    <div className="flex min-h-screen items-center justify-center bg-gray-50">
      <div className="w-full max-w-md space-y-8 rounded-lg bg-white p-10 shadow-lg text-center">
        <div className="flex justify-center">
          <div className="rounded-full bg-red-100 p-3">
            <svg
              className="h-8 w-8 text-red-600"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"
              />
            </svg>
          </div>
        </div>

        <div>
          <h2 className="text-2xl font-bold text-gray-900">
            Error de Autenticación
          </h2>
          <p className="mt-2 text-sm text-gray-600">{message}</p>
        </div>

        <div className="mt-6">
          <Link
            href="/auth/signin"
            className="inline-block w-full rounded-lg bg-blue-600 px-4 py-3 text-sm font-semibold text-white hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2"
          >
            Intentar de nuevo
          </Link>
        </div>

        <div className="mt-4">
          <Link
            href="/"
            className="text-sm text-blue-600 hover:text-blue-500"
          >
            Volver al inicio
          </Link>
        </div>
      </div>
    </div>
  )
}

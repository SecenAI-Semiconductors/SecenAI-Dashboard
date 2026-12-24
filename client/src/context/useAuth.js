/**
 * useAuth.js
 *
 * The auth context object and its consumer hook. Kept separate from
 * AuthContext.jsx so that file only exports a component (Fast Refresh).
 */

import { createContext, useContext } from 'react'

export const AuthContext = createContext(null)

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used inside <AuthProvider>')
  return ctx
}

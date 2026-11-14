import React from 'react'
import { RouterProvider } from '@tanstack/react-router'
import { AuthProvider } from './context/AuthContext'
import { router } from './router'

export default function App(): React.JSX.Element {
  return (
    <AuthProvider>
      <RouterProvider router={router} />
    </AuthProvider>
  )
}

import { Button } from '@heroui/react'

export default function App(): React.JSX.Element {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center p-8">
      <h1 className="text-3xl font-bold mb-4">Class Management</h1>
      <p className="text-default-500 mb-6">Electron + React + HeroUI + Drizzle + SQLite</p>
      <Button color="primary">HeroUI Ready</Button>
    </main>
  )
}

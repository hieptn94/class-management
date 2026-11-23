import React, { createContext, useContext, useState, useEffect } from 'react'
import { Semester } from '../../../../preload'

interface SemesterContextType {
  semesters: Semester[]
  selectedSemesterId: string | 'all'
  selectedSemester: Semester | null
  isLoading: boolean
  setSelectedSemesterId: (id: string | 'all') => void
  loadSemesters: () => Promise<void>
  createSemester: (payload: {
    name: string
    year?: string
    startDate?: string
    endDate?: string
    status?: 'active' | 'upcoming' | 'completed' | 'continuous'
    color?: string
  }) => Promise<{ success: boolean; semester?: Semester; error?: string }>
}

const SemesterContext = createContext<SemesterContextType | undefined>(undefined)

export const SemesterProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [semesters, setSemesters] = useState<Semester[]>([])
  const [selectedSemesterId, setSelectedSemesterId] = useState<string | 'all'>('all')
  const [isLoading, setIsLoading] = useState(true)

  const loadSemesters = async (): Promise<void> => {
    try {
      setIsLoading(true)
      const res = await window.api.semesters.list()
      if (res.success) {
        setSemesters(res.semesters)
        // Auto-select the first active semester if currently on 'all' and active semesters exist
        const activeOne = res.semesters.find((s) => s.status === 'active')
        if (activeOne && selectedSemesterId === 'all' && res.semesters.length > 0) {
          setSelectedSemesterId(activeOne.id)
        }
      }
    } catch (err) {
      console.error('Lỗi khi tải danh sách khóa học:', err)
    } finally {
      setIsLoading(false)
    }
  }

  useEffect(() => {
    loadSemesters()
  }, [])

  const createSemester = async (payload: {
    name: string
    year?: string
    startDate?: string
    endDate?: string
    status?: 'active' | 'upcoming' | 'completed' | 'continuous'
    color?: string
  }): Promise<{ success: boolean; semester?: Semester; error?: string }> => {
    const res = await window.api.semesters.create(payload)
    if (res.success && res.semester) {
      await loadSemesters()
      setSelectedSemesterId(res.semester.id)
    }
    return res
  }

  const selectedSemester =
    selectedSemesterId === 'all'
      ? null
      : semesters.find((s) => s.id === selectedSemesterId) || null

  return (
    <SemesterContext.Provider
      value={{
        semesters,
        selectedSemesterId,
        selectedSemester,
        isLoading,
        setSelectedSemesterId,
        loadSemesters,
        createSemester
      }}
    >
      {children}
    </SemesterContext.Provider>
  )
}

export const useSemester = (): SemesterContextType => {
  const context = useContext(SemesterContext)
  if (!context) {
    throw new Error('useSemester phải được sử dụng bên trong SemesterProvider')
  }
  return context
}

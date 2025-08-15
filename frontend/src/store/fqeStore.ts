import { create } from 'zustand'
import { api } from '../lib/api'
import { isAxiosError } from 'axios'

export type Fqe = {
    index?: number,
    id: number,
    benchmark?: {
        id: number,
        name: string
    },
    availableFQE: {
        name: string
    },
    username: string,
    password: string,
    url: string,
    dockerEngines?: Array<{
        id: number,
        mode: string,
        username: string,
        password: string,
        url: string,
        tls: boolean,
        containerNames: string[]
    }>,
    dockerEngineCount?: number
}

type FqeState = {
    fqes: Fqe[],
    loading: boolean,
    error: string | null,
    fetchFqesByBenchmark: (benchmarkId: number) => Promise<void>,
    getFqeById: (id: number) => Promise<Fqe>,
    createFqe: (benchmarkId: number, fqe: string, username: string, password: string, url: string) => Promise<void>,
    updateFqe: (id: number, username: string, password: string, url: string) => Promise<void>,
    deleteFqe: (id: number) => Promise<void>,
}

export const useFqeStore = create<FqeState>((set, get) => {
    const withIndex = (list: Fqe[]): Fqe[] => {
        return list.map((f, i) => ({ 
            ...f, 
            index: i + 1 
        }))
    }
    
    return {
        fqes: [],
        loading: false,
        error: null,

        fetchFqesByBenchmark: async (benchmarkId: number) => {
            set({ loading: true, error: null })
            try {
                const res = await api.get<Fqe[]>(`/fqe/benchmark/${benchmarkId}`)
                // Clean the data to prevent circular references
                const cleanedData = res.data.map(fqe => ({
                    id: fqe.id,
                    availableFQE: {
                        name: fqe.availableFQE?.name || 'Unknown'
                    },
                    username: fqe.username || '',
                    password: fqe.password || '',
                    url: fqe.url || '',
                    dockerEngines: new Array(fqe.dockerEngineCount || 0).fill(null), // Create array with correct length for count
                    dockerEngineCount: fqe.dockerEngineCount || 0
                }))
                set({
                    fqes: withIndex(cleanedData),
                    loading: false,
                })
            } catch (ex) {
                set({
                    error: isAxiosError(ex) ? ex.message : null,
                    loading: false,
                })
            }
        },

        getFqeById: async (id: number) => {
            set({ loading: true, error: null })
            try {
                const res = await api.get<Fqe>(`/fqe/${id}`)
                set({ loading: false })
                return res.data
            } catch (ex) {
                set({
                    error: isAxiosError(ex) ? ex.message : null,
                    loading: false,
                })
                throw ex
            }
        },

        createFqe: async (benchmarkId: number, fqe: string, username: string, password: string, url: string) => {
            set({ loading: true, error: null })
            try {
                await api.post('/fqe', {
                    benchmarkId,
                    fqe,
                    username,
                    password,
                    url
                })
                // Refetch the list to get the updated data
                await get().fetchFqesByBenchmark(benchmarkId)
            } catch (ex) {
                set({
                    error: isAxiosError(ex) ? ex.message : null,
                    loading: false,
                })
                throw ex
            }
        },

        updateFqe: async (id: number, username: string, password: string, url: string) => {
            set({ loading: true, error: null })
            try {
                await api.put(`/fqe/${id}`, {
                    username,
                    password,
                    url
                })
                // Update the local state
                set((state) => {
                    const updated = state.fqes.map((f) =>
                        f.id === id ? { ...f, username, password, url } : f
                    )
                    return {
                        fqes: withIndex(updated),
                        loading: false,
                    }
                })
            } catch (ex) {
                set({
                    error: isAxiosError(ex) ? ex.message : null,
                    loading: false,
                })
            }
        },

        deleteFqe: async (id: number) => {
            set({ error: null })
            try {
                await api.delete(`/fqe/${id}`)
                set((state) => {
                    const filtered = state.fqes.filter((f) => f.id !== id)
                    return {
                        fqes: withIndex(filtered),
                    }
                })
            } catch (ex) {
                set({
                    error: isAxiosError(ex) ? ex.message : null,
                })
            }
        },
    }
})
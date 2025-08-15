import { create } from 'zustand'
import { api } from '../lib/api'
import { isAxiosError } from 'axios'

export type Benchmark = {
    index?: number,
    id: number,
    name: string,
    description: string,
    repetitions: number,
    query_interval: number,
    created_at: string,
    updated_at: string,
}

type BenchmarkState = {
    benchmarks: Benchmark[],
    loading: boolean,
    error: string | null,
    fetchBenchmarks: () => Promise<void>,
    createBenchmark: (data: { name: string; description: string; repetitions: number; query_interval: number }) => Promise<Benchmark>,
    updateBenchmark: (updated: Benchmark) => Promise<void>,
    deleteBenchmark: (id: number) => Promise<void>,
}

export const useBenchmarkStore = create<BenchmarkState>((set) => {
    // helper to add 1-based index
    const withIndex = (list: Benchmark[]): Benchmark[] =>
        list.map((b, i) => ({ ...b, index: i + 1 }))

    return {
        benchmarks: [],
        loading: false,
        error: null,

        fetchBenchmarks: async () => {
            set({ loading: true, error: null })
            try {
                const res = await api.get<Benchmark[]>('/benchmark/get/all')
                set({
                    benchmarks: withIndex(res.data),
                    loading: false,
                })
            } catch (ex) {
                set({
                    error: isAxiosError(ex) ? ex.message : null,
                    loading: false,
                })
            }
        },

        createBenchmark: async (data) => {
            set({ loading: true, error: null })
            try {
                const res = await api.post<Benchmark>('/benchmark', data)
                const newBenchmark = res.data
                set((state) => ({
                    benchmarks: withIndex([...state.benchmarks, newBenchmark]),
                    loading: false,
                }))
                return newBenchmark
            } catch (ex) {
                set({
                    error: isAxiosError(ex) ? ex.message : null,
                    loading: false,
                })
                throw ex
            }
        },

        updateBenchmark: async (updated) => {
            set({ loading: true, error: null })
            try {
                const { id, name, description, repetitions, query_interval } = updated
                // send update
                await api.put<Benchmark>(`/benchmark/update/${id}`, {
                    name,
                    description,
                    repetitions,
                    query_interval,
                })
                // get fresh object
                const fresh = await api.get<Benchmark>(`/benchmark/get/${id}`)
                // replace in list and re-index
                set((state) => {
                    const replaced = state.benchmarks.map((b) =>
                        b.id === id ? fresh.data : b
                    )
                    return {
                        benchmarks: withIndex(replaced),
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

        deleteBenchmark: async (id) => {
            set({ error: null })
            try {
                await api.delete(`/benchmark/delete/${id}`)
                set((state) => {
                    const filtered = state.benchmarks.filter((b) => b.id !== id)
                    return {
                        benchmarks: withIndex(filtered),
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

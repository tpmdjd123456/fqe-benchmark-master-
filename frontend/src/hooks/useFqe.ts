import { useFqeStore } from "@/store/fqeStore"

export function useFqe() {
    const store = useFqeStore()

    return {
        fqes: store.fqes,
        loading: store.loading,
        error: store.error,
        fetchFqes: store.fetchFqesByBenchmark,
        getFqe: store.getFqeById,
        createFqe: store.createFqe,
        updateFqe: store.updateFqe,
        deleteFqe: store.deleteFqe
    }
}
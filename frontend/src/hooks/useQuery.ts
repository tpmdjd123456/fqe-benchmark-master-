import { useEffect } from "react"
import { useQueryStore } from "@/store/queryStore"

export function useQuery(id: number) {
    const { query, loading, error, fetchQuery, updateQuery, deleteQuery } = useQueryStore()

    useEffect(() => {
        if (id) {
            fetchQuery(id);
        }
    }, [id, fetchQuery])

    return {query, loading, error, updateQuery, deleteQuery}

}

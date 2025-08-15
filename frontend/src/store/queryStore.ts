import { create } from 'zustand'
import { api } from '../lib/api'
import { isAxiosError } from 'axios'

export type Query = {
    id: number,
    queryName: string,
    sql_query: string,
    description: string,
    benchmark: {
        id: number,
        name: string
    },
    created_at: string,
    updated_at: string
}

type QueryState = {
    query: Query,
    loading: boolean,
    error: string | null,
    fetchQuery: (id: number) => Promise<void>,
    updateQuery: (updated: Query) => Promise<void>,
    deleteQuery: (id: number) => Promise<void>,
}
    
export const useQueryStore = create<QueryState>((set) => {
    
    return {
        query: {
            id: 0,
            queryName: '',
            sql_query: '',
            description: '',
            benchmark: {
                id: 0,
                name: ''
            },
            created_at: '',
            updated_at: ''
        },
        loading: false,
        error: null,
        fetchQuery: async (id: number) => {
            set({ loading: true, error: null })
            try {
                const res = await api.get<Query>('/query/get/' + id)
                set({
                    query: res.data,
                    loading: false,
                })
            } catch (ex) {
                set({
                    error: isAxiosError(ex) ? ex.message : null,
                    loading: false,
                })
            }
        },
        updateQuery: async (updated) => {
            set({ loading: true, error: null })
            try {
                const { id, queryName, sql_query, description } = updated
                // send update
                await api.put<Query>(`/query/update/${id}`, {
                    queryName,
                    sqlQuery: sql_query,
                    description,
                    benchmarkId: updated.benchmark.id
                })
                // get fresh object
                const fresh = await api.get<Query>(`/query/get/${id}`)
                // replace in list and re-index
                set({    
                    query: fresh.data,
                    loading: false,
                })
            } catch (ex) {
                set({
                    error: isAxiosError(ex) ? ex.message : null,
                    loading: false,
                })
            }
        },
        deleteQuery: async (id) => {
            set({ error: null })
            try {
                await api.delete(`/query/delete/${id}`)
                set({ 
                    query: {
                        id: 0,
                        queryName: '',
                        sql_query: '',
                        description: '',
                        benchmark: {
                            id: 0,
                            name: ''
                        },
                        created_at: '',
                        updated_at: ''
                    },
                    loading: false 
                })
            } catch (ex) {
                set({
                    error: isAxiosError(ex) ? ex.message : null,
                    loading: false,
                })
            }
        },
    }
})
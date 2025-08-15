import { create } from 'zustand'
import { api } from '../lib/api'
import { isAxiosError } from 'axios'

export type DockerEngine = {
    index?: number,
    id: number,
    nodeName: string,
    mode: string,
    username: string,
    password: string,
    url: string,
    tls: boolean,
    containerNames: string[],
}

export type DockerEngineState = {
    dockerEngines: DockerEngine[],
    loading: boolean,
    error: string | null,
    fetchDockerEngines: () => Promise<void>,
    updateDockerEngine: (updated: DockerEngine) => Promise<void>,
    deleteDockerEngine: (id: number) => Promise<void>,
}

export const useDockerEngineStore = create<DockerEngineState>((set) => {
    const withIndex = (list: DockerEngine[]): DockerEngine[] =>
        list.map((b, i) => ({ ...b, index: i + 1 }))
    
    return {
        dockerEngines: [],
        loading: false,
        error: null,
        fetchDockerEngines: async () => {
            set({ loading: true, error: null })
            try {
                const res = await api.get<DockerEngine[]>('/dockerengine/get/all')
                set({
                    dockerEngines: withIndex(res.data),
                    loading: false,
                })
            } catch (ex) {
                set({
                    error: isAxiosError(ex) ? ex.message : null,
                    loading: false,
                })
            }
        },
        updateDockerEngine: async (updated) => {
            set({ loading: true, error: null })
            try {
                const { id, nodeName, mode, username, password, url, tls, containerNames } = updated
                // send update
                await api.put<DockerEngine>(`/dockerengine/update/${id}`, {
                    nodeName,
                    mode,
                    username,
                    password,
                    url,
                    tls,
                    containerNames,
                })
                // get fresh object
                const fresh = await api.get<DockerEngine>(`/dockerengine/get/${id}`)
                // replace in list and re-index
                set((state) => {
                    const replaced = state.dockerEngines.map((b) =>
                        b.id === id ? fresh.data : b
                    )
                    return {
                        dockerEngines: withIndex(replaced),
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
        deleteDockerEngine: async (id) => {
            set({ error: null })
            try {
                await api.delete(`/dockerengine/delete/${id}`)
                set((state) => {
                    const filtered = state.dockerEngines.filter((b) => b.id !== id)
                    return {
                        dockerEngines: withIndex(filtered),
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

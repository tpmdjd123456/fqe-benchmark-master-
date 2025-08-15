import { useEffect } from "react"
import { useDockerEngineStore } from "@/store/dockerEngineStore"

export function useDockerEngine() {
    const { dockerEngines, loading, error, fetchDockerEngines, updateDockerEngine, deleteDockerEngine } = useDockerEngineStore()

    useEffect(() => {
        fetchDockerEngines();
    }, [fetchDockerEngines])

    return {dockerEngines, loading, error, updateDockerEngine, deleteDockerEngine}

}

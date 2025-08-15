import { useEffect } from "react"
import { useBenchmarkStore } from "@/store/benchmarkStore"

export function useBenchmarks() {
    const { benchmarks, loading, error, fetchBenchmarks, updateBenchmark, deleteBenchmark } = useBenchmarkStore()

    //Everytime the component gets rerendered, also fetch everything again. Should only happen on website refresh for Benchmarks!
    useEffect(() => {
        fetchBenchmarks();
    }, [fetchBenchmarks])

    return {benchmarks, loading, error, updateBenchmark, deleteBenchmark}

}
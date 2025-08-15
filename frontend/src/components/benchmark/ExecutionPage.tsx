import React, { useEffect } from 'react';
import { useParams } from '@tanstack/react-router';
import { useFqe } from '@/hooks/useFqe';
import ExecutionCard from './ExecutionCard';
import BenchmarkNavigation from './BenchmarkNavigation';

const ExecutionPage: React.FC = () => {
    const { benchmarkId } = useParams({ from: '/benchmarks/$benchmarkId' });
    const { fqes, loading, error, fetchFqes } = useFqe();
    
    const id = Number(benchmarkId);

    useEffect(() => {
        fetchFqes(id);
    }, [id, fetchFqes]);

    return (
        <div className="space-y-4">
            <BenchmarkNavigation />
            
            {loading && (
                <div>Loading FQE configurations...</div>
            )}

            {error && (
                <div className="text-red-500">Error: {error}</div>
            )}

            {!loading && !error && fqes.length === 0 && (
                <div className="text-center py-8">
                    <h2 className="text-xl font-semibold mb-2">No FQE Configurations Found</h2>
                    <p className="text-muted-foreground">
                        Please configure at least one FQE setup to run benchmarks.
                    </p>
                </div>
            )}

            {!loading && !error && fqes.length > 0 && (
                <>
                    <div className="mb-6">
                        <h1 className="text-2xl font-bold">Benchmark Execution</h1>
                        <p className="text-muted-foreground">
                            Execute benchmark on different FQE configurations. Each card represents a configured FQE.
                        </p>
                    </div>
                    
                    <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-4">
                        {fqes.map(fqe => (
                            <ExecutionCard 
                                key={fqe.id} 
                                benchmarkId={id}
                                fqe={fqe} 
                            />
                        ))}
                    </div>
                </>
            )}
        </div>
    );
};

export default ExecutionPage;
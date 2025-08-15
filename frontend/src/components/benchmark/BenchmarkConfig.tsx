import React, { useState, useEffect, useCallback } from "react";
import { api } from "@/lib/api";
import { toast } from "sonner";
import { useParams } from "@tanstack/react-router";
import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from "@/components/ui/card";
import {
    Accordion,
    AccordionContent,
    AccordionItem,
    AccordionTrigger,
} from "@/components/ui/accordion";
import type { Query } from "@/store/queryStore";
import type { Fqe } from "@/store/fqeStore";
import type { BenchmarkConfigProps, AvailableFQE } from "./shared/types";
import { Button } from "@/components/ui/button";
import { Trash2 } from "lucide-react";
import EditQueryDialog from './queries/EditQueryDialog';

// Import extracted components
import { 
    CreateQueryDialog, 
    BulkUploadQueryDialog, 
    QueryDetails 
} from './queries';
import { 
    SimpleCreateFqeDialog, 
    FqeDisplayCard, 
    FqeViewAllDialog 
} from './fqe';
import BenchmarkNavigation from './BenchmarkNavigation';

const BenchmarkConfig: React.FC<BenchmarkConfigProps> = ({ id: propId }) => {
    const params = useParams({ strict: false });
    const id = propId || (params as any)?.benchmarkId;
    const [fqes, setFqes] = useState<Fqe[]>([]);
    const [fqeLoading, setFqeLoading] = useState(false);
    const [queries, setQueries] = useState<Query[]>([]);
    const [queriesLoading, setQueriesLoading] = useState(false);
    const [availableFQEs, setAvailableFQEs] = useState<AvailableFQE[]>([]);

    // Fetch FQEs, queries, and available FQEs for this benchmark
    useEffect(() => {
        // Fetch FQEs directly
        const fetchFqes = async () => {
            setFqeLoading(true);
            try {
                const res = await api.get<Fqe[]>(`/fqe/benchmark/${id}`);
                setFqes(res.data || []);
            } catch (error) {
                console.error('Failed to fetch FQEs:', error);
                toast.error('Failed to fetch FQEs');
            } finally {
                setFqeLoading(false);
            }
        };
        
        // Fetch queries for this benchmark
        const fetchQueries = async () => {
            setQueriesLoading(true);
            try {
                const res = await api.get<Query[]>('/query/get/all');
                // Filter queries that belong to this benchmark
                const benchmarkQueries = res.data.filter(q => q.benchmark.id === id);
                setQueries(benchmarkQueries);
            } catch (error) {
                console.error('Failed to fetch queries:', error);
            } finally {
                setQueriesLoading(false);
            }
        };
        
        // Fetch available FQEs for the dropdown
        const fetchAvailableFQEs = async () => {
            try {
                const res = await api.get<AvailableFQE[]>('/availablefqe/get/all');
                setAvailableFQEs(res.data);
            } catch (error) {
                console.error('Failed to fetch available FQEs:', error);
            }
        };
        
        fetchFqes();
        fetchQueries();
        fetchAvailableFQEs();
    }, [id]);

    const refreshQueries = useCallback(async () => {
        setQueriesLoading(true);
        try {
            const res = await api.get<Query[]>('/query/get/all');
            const benchmarkQueries = res.data.filter(q => q.benchmark.id === id);
            setQueries(benchmarkQueries);
        } catch (error) {
            console.error('Failed to fetch queries:', error);
            toast.error('Failed to refresh queries');
        } finally {
            setQueriesLoading(false);
        }
    }, [id]);

    const refreshFqes = useCallback(async () => {
        setFqeLoading(true);
        try {
            const res = await api.get<Fqe[]>(`/fqe/benchmark/${id}`);
            setFqes(res.data || []);
        } catch (error) {
            console.error('Failed to fetch FQEs:', error);
            toast.error('Failed to fetch FQEs');
        } finally {
            setFqeLoading(false);
        }
    }, [id]);

    const handleDeleteFqe = useCallback(async (fqeId: number) => {
        if (!confirm('Are you sure you want to delete this FQE setup?')) return;
        
        try {
            await api.delete(`/fqe/${fqeId}`);
            // Remove from local state
            setFqes(prev => prev.filter(f => f.id !== fqeId));
            toast.success('FQE setup deleted successfully');
        } catch (error) {
            console.error('Failed to delete FQE:', error);
            toast.error('Failed to delete FQE setup');
        }
    }, []);

    const handleDeleteQuery = useCallback(async (queryId: number) => {
        try {
            await api.delete(`/query/delete/${queryId}`);
            setQueries(prev => prev.filter(q => q.id !== queryId));
            toast.success('Query deleted successfully');
        } catch (error) {
            console.error('Failed to delete query:', error);
            toast.error('Failed to delete query');
        }
    }, []);

    return (
        <div className="space-y-6">
            <BenchmarkNavigation />
            {/* FQE Section */}
            <Card>
                <CardHeader>
                    <div className="flex justify-between items-start">
                        <div>
                            <CardTitle>Federated Query Engines (FQEs)</CardTitle>
                            <CardDescription>
                                Configure FQE connections for benchmark execution.
                            </CardDescription>
                        </div>
                        <div className="flex gap-2">
                                {fqes.length > 0 && <FqeViewAllDialog fqes={fqes} />}
                                <SimpleCreateFqeDialog 
                                    benchmarkId={id}
                                    availableFQEs={availableFQEs}
                                    onSuccess={refreshFqes}
                                />
                        </div>
                    </div>
                </CardHeader>
                <CardContent>
                    <div className="space-y-4">
                        {fqeLoading ? (
                            <div className="text-center py-8">Loading FQEs...</div>
                        ) : fqes.length === 0 ? (
                            <div className="text-center py-8 text-muted-foreground">
                                <p>No FQE setups configured yet.</p>
                                <p className="text-sm">Add your first FQE to start benchmarking.</p>
                            </div>
                        ) : (
                            <div className="space-y-3">
                                {fqes.slice(0, 3).map(fqe => (
                                    <FqeDisplayCard
                                        key={fqe.id}
                                        fqe={fqe}
                                        onDelete={handleDeleteFqe}
                                        availableFQEs={availableFQEs}
                                        onEdit={refreshFqes}
                                    />
                                ))}
                                
                                {fqes.length > 3 && (
                                    <div className="text-center pt-2">
                                        <p className="text-sm text-muted-foreground">
                                            ... and {fqes.length - 3} more FQEs
                                        </p>
                                    </div>
                                )}
                            </div>
                        )}
                    </div>
                </CardContent>
            </Card>

            {/* Queries Section */}
            <Card>
                <CardHeader>
                    <div className="flex justify-between items-start">
                        <div>
                            <CardTitle>Queries</CardTitle>
                            <CardDescription>
                                Manage SQL queries for this benchmark.
                            </CardDescription>
                        </div>
                        <div className="flex gap-2">
                                <BulkUploadQueryDialog 
                                    benchmarkId={id}
                                    onSuccess={refreshQueries}
                                />
                                <CreateQueryDialog 
                                    benchmarkId={id}
                                    onSuccess={refreshQueries}
                                />
                        </div>
                    </div>
                </CardHeader>
                <CardContent>
                    <div className="space-y-4">
                        {queriesLoading ? (
                            <div className="text-center py-8">Loading queries...</div>
                        ) : queries.length === 0 ? (
                            <div className="text-center py-8 text-muted-foreground">
                                <p>No queries configured yet.</p>
                                <p className="text-sm">Add your first query to get started.</p>
                            </div>
                        ) : (
                            <div className="max-h-96 overflow-y-auto pr-2 pb-4">
                                <Accordion type="single" collapsible className="w-full space-y-3">
                                    {queries.map((query, index) => (
                                        <AccordionItem key={query.id} value={`query-${query.id}`} className="border rounded-lg shadow-sm bg-card">
                                            <div className="relative">
                                                <AccordionTrigger className="text-left hover:no-underline px-4 py-3 w-full">
                                                    <div className="flex flex-col text-left pr-24">
                                                        <span className="font-medium">{query.queryName}</span>
                                                        <span className="text-xs text-muted-foreground">
                                                            Created: {new Date(query.created_at).toLocaleDateString('en-GB')}
                                                        </span>
                                                    </div>
                                                </AccordionTrigger>
                                                <div className="absolute right-4 top-1/2 transform -translate-y-1/2 flex gap-2 z-10">
                                                    <EditQueryDialog 
                                                        query={query}
                                                        onSuccess={refreshQueries}
                                                    />
                                                    <Button 
                                                        variant="outline" 
                                                        size="sm"
                                                        onClick={() => handleDeleteQuery(query.id)}
                                                        className="text-destructive hover:text-destructive border-destructive/20 hover:bg-destructive/10"
                                                    >
                                                        <Trash2 className="w-4 h-4 mr-2" />
                                                        Delete
                                                    </Button>
                                                </div>
                                            </div>
                                            <AccordionContent className="px-4 pb-4">
                                                <QueryDetails
                                                    query={query}
                                                />
                                            </AccordionContent>
                                        </AccordionItem>
                                    ))}
                                </Accordion>
                            </div>
                        )}
                    </div>
                </CardContent>
            </Card>
        </div>
    );
};

export default BenchmarkConfig;
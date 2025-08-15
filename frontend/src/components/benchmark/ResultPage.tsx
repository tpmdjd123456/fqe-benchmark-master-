import React, { useState, useEffect } from 'react';
import { useParams } from '@tanstack/react-router';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid } from 'recharts';
import { ChartContainer, ChartTooltip, ChartTooltipContent, ChartLegend, ChartLegendContent, type ChartConfig } from '@/components/ui/chart';
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from "@/components/ui/table";
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { api } from '@/lib/api';
import { isAxiosError } from 'axios';
import * as XLSX from 'xlsx';
import { Download } from 'lucide-react';
import BenchmarkNavigation from './BenchmarkNavigation';

// Define the type for a single result entry
interface BenchmarkResult {
    availableFQEName: string;
    queryId: number;
    averageExecutionTime: number;
    averageSentData: number;
    averageReceivedData: number;
    averageAvgCpu: number;
    averageAvgMem: number;
}

// Define the type for grouped results
interface GroupedResults {
    [key: string]: BenchmarkResult[];
}

// Define the type for ranking data
interface RankingResult {
    availableFQEName: string;
    averageExecutionTimeRank: number;
    averageSentIO: number;
    averageReceived: number;
    averageAvgCpu: number;
    averageAvgMem: number;
}

// Define the type for failed results
interface FailedResult {
    queryId: number;
    availableFQEName: string;
    failedCount: number;
    successCount: number;
}

// Define the type for the units object
interface Units {
    executionTime: string;
    memory: string;
    sentIo: string;
    receivedIo: string;
}

// Pagination constants
const QUERIES_PER_PAGE = 10;

// Pagination helper functions
const getTotalQueries = (results: GroupedResults): number => {
    const allQueryIds = new Set<number>();
    Object.values(results).forEach(fqeResults => {
        fqeResults.forEach(result => allQueryIds.add(result.queryId));
    });
    return allQueryIds.size;
};

const getTotalPages = (results: GroupedResults): number => {
    return Math.ceil(getTotalQueries(results) / QUERIES_PER_PAGE);
};

const getCurrentPageStart = (currentPage: number): number => {
    return currentPage * QUERIES_PER_PAGE;
};

const getCurrentPageEnd = (currentPage: number): number => {
    return (currentPage + 1) * QUERIES_PER_PAGE;
};

const getPaginatedChartData = (results: GroupedResults, currentPage: number, queries: Query[]) => {
    // Get all unique query IDs and sort them
    const allQueryIds = new Set<number>();
    Object.values(results).forEach(fqeResults => {
        fqeResults.forEach(result => allQueryIds.add(result.queryId));
    });
    
    const sortedQueryIds = Array.from(allQueryIds).sort((a, b) => a - b);
    
    // Get the queries for the current page
    const startIndex = getCurrentPageStart(currentPage);
    const endIndex = getCurrentPageEnd(currentPage);
    const pageQueryIds = sortedQueryIds.slice(startIndex, endIndex);
    
    // Create data structure for the chart
    return pageQueryIds.map(queryId => {
        const query = queries.find(q => q.id === queryId);
        const queryName = query ? query.queryName : `Query ${queryId}`;
        const dataPoint: any = { queryName, queryId };
        
        // Add execution time for each FQE for this query
        Object.entries(results).forEach(([fqeName, fqeResults]) => {
            const queryResult = fqeResults.find(result => result.queryId === queryId);
            dataPoint[fqeName] = queryResult ? queryResult.averageExecutionTime : 0;
        });
        
        return dataPoint;
    });
};

// Helper function to get consistent colors for FQEs
const getFQEColor = (index: number): string => {
    const colors = [
        'hsl(217, 91%, 60%)', // Vibrant Blue
        'hsl(142, 76%, 36%)', // Forest Green  
        'hsl(32, 95%, 44%)',  // Orange
        'hsl(0, 72%, 51%)',   // Red
        'hsl(262, 83%, 58%)', // Purple
        'hsl(186, 100%, 56%)', // Cyan
        'hsl(54, 96%, 53%)',  // Yellow
        'hsl(339, 82%, 52%)', // Pink
        'hsl(160, 51%, 49%)', // Teal
        'hsl(290, 70%, 58%)', // Magenta
    ];
    return colors[index % colors.length];
};

// Function to download all metrics as Excel
const downloadExcelReport = (
    results: GroupedResults, 
    ranking: RankingResult[], 
    failed: FailedResult[], 
    units: Units,
    benchmarkId: string
) => {
    // Create a new workbook
    const workbook = XLSX.utils.book_new();

    // Sheet 1: Detailed Results
    const detailedData: any[] = [];
    Object.entries(results).forEach(([fqeName, fqeResults]) => {
        fqeResults.forEach(result => {
            detailedData.push({
                'FQE Name': result.availableFQEName,
                'Query ID': result.queryId,
                [`Avg Execution Time (${units.executionTime})`]: result.averageExecutionTime.toFixed(4),
                [`Avg Sent Data (${units.sentIo})`]: result.averageSentData.toFixed(4),
                [`Avg Received Data (${units.receivedIo})`]: result.averageReceivedData.toFixed(4),
                'Avg CPU (%)': result.averageAvgCpu.toFixed(2),
                [`Avg Memory (${units.memory})`]: result.averageAvgMem.toFixed(2)
            });
        });
    });
    
    const detailedSheet = XLSX.utils.json_to_sheet(detailedData);
    XLSX.utils.book_append_sheet(workbook, detailedSheet, 'Detailed Results');

    // Sheet 2: FQE Ranking
    if (ranking.length > 0) {
        const rankingData = ranking
            .sort((a, b) => a.averageExecutionTimeRank - b.averageExecutionTimeRank)
            .map((rank, index) => ({
                'Rank': index + 1,
                'FQE Name': rank.availableFQEName,
                [`Avg Execution Time (${units.executionTime})`]: rank.averageExecutionTimeRank.toFixed(4),
                [`Avg Sent Data (${units.sentIo})`]: rank.averageSentIO.toFixed(4),
                [`Avg Received Data (${units.receivedIo})`]: rank.averageReceived.toFixed(4),
                'Avg CPU (%)': rank.averageAvgCpu.toFixed(2),
                [`Avg Memory (${units.memory})`]: rank.averageAvgMem.toFixed(2)
            }));
        
        const rankingSheet = XLSX.utils.json_to_sheet(rankingData);
        XLSX.utils.book_append_sheet(workbook, rankingSheet, 'FQE Ranking');
    }

    // Sheet 3: Failed Queries
    if (failed.length > 0 && failed.some(f => f.failedCount > 0)) {
        const failedData = failed
            .filter(f => f.failedCount > 0)
            .map(failedResult => {
                const total = failedResult.failedCount + failedResult.successCount;
                const successRate = total > 0 ? (failedResult.successCount / total * 100) : 0;
                return {
                    'Query ID': failedResult.queryId,
                    'FQE Name': failedResult.availableFQEName,
                    'Failed Count': failedResult.failedCount,
                    'Success Count': failedResult.successCount,
                    'Success Rate (%)': successRate.toFixed(1)
                };
            });
        
        const failedSheet = XLSX.utils.json_to_sheet(failedData);
        XLSX.utils.book_append_sheet(workbook, failedSheet, 'Failed Queries');
    }

    // Sheet 4: Summary Statistics
    const summaryData: any[] = [];
    Object.entries(results).forEach(([fqeName, fqeResults]) => {
        const totalQueries = fqeResults.length;
        const avgExecutionTime = fqeResults.reduce((sum, r) => sum + r.averageExecutionTime, 0) / totalQueries;
        const avgSentData = fqeResults.reduce((sum, r) => sum + r.averageSentData, 0) / totalQueries;
        const avgReceivedData = fqeResults.reduce((sum, r) => sum + r.averageReceivedData, 0) / totalQueries;
        const avgCpu = fqeResults.reduce((sum, r) => sum + r.averageAvgCpu, 0) / totalQueries;
        const avgMemory = fqeResults.reduce((sum, r) => sum + r.averageAvgMem, 0) / totalQueries;
        
        summaryData.push({
            'FQE Name': fqeName,
            'Total Queries': totalQueries,
            [`Avg Execution Time (${units.executionTime})`]: avgExecutionTime.toFixed(4),
            [`Avg Sent Data (${units.sentIo})`]: avgSentData.toFixed(4),
            [`Avg Received Data (${units.receivedIo})`]: avgReceivedData.toFixed(4),
            'Avg CPU (%)': avgCpu.toFixed(2),
            [`Avg Memory (${units.memory})`]: avgMemory.toFixed(2)
        });
    });
    
    const summarySheet = XLSX.utils.json_to_sheet(summaryData);
    XLSX.utils.book_append_sheet(workbook, summarySheet, 'Summary Statistics');

    // Generate filename with timestamp
    const timestamp = new Date().toISOString().slice(0, 19).replace(/:/g, '-');
    const filename = `benchmark-${benchmarkId}-results-${timestamp}.xlsx`;

    // Save the file
    XLSX.writeFile(workbook, filename);
};

// Query interface for mapping IDs to names
interface Query {
    id: number;
    queryName: string;
}

const ResultPage: React.FC = () => {
    const { benchmarkId } = useParams({ from: '/benchmarks/$benchmarkId' });
    const [results, setResults] = useState<GroupedResults>({});
    const [ranking, setRanking] = useState<RankingResult[]>([]);
    const [failed, setFailed] = useState<FailedResult[]>([]);
    const [units, setUnits] = useState<Units | null>(null);
    const [queries, setQueries] = useState<Query[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [currentPage, setCurrentPage] = useState(0);

    useEffect(() => {
        const fetchQueries = async () => {
            try {
                const response = await api.get<Query[]>('/query/get/all');
                const benchmarkQueries = response.data.filter((q: any) => q.benchmark?.id === benchmarkId);
                setQueries(benchmarkQueries);
            } catch (err) {
                console.error('Failed to fetch queries:', err);
            }
        };

        const fetchResults = async () => {
            try {
                setLoading(true);
                const response = await api.get(`/result/getByBenchmarkParsed/${benchmarkId}`);
                const responseData = response.data;

                const data: BenchmarkResult[] = responseData.results;
                const rankingData: RankingResult[] = responseData.ranking || [];
                const failedData: FailedResult[] = responseData.failed || [];
                const unitsData: Units = responseData.units;

                if (!Array.isArray(data)) {
                    throw new Error('Data format is incorrect, expected an array in the `results` property.');
                }

                const grouped = data.reduce((acc, result) => {
                    const key = result.availableFQEName;
                    if (!acc[key]) {
                        acc[key] = [];
                    }
                    acc[key].push(result);
                    return acc;
                }, {} as GroupedResults);

                setResults(grouped);
                setRanking(rankingData);
                setFailed(failedData);
                setUnits(unitsData);
                setCurrentPage(0); // Reset to first page when new data loads
                setError(null);
            } catch (err) {
                if (isAxiosError(err)) {
                    console.error('API error fetching results:', err.response?.data || err.message);
                    setError(err.response?.data?.message || err.message || 'Failed to fetch results');
                } else {
                    console.error('Error fetching or processing results:', err);
                    setError('An unexpected error occurred while fetching results');
                }
            } finally {
                setLoading(false);
            }
        };

        fetchQueries();
        fetchResults();
    }, [benchmarkId]);

    return (
        <div className="max-w-7xl mx-auto space-y-4">
            <BenchmarkNavigation />
            
            {loading && (
                <div>Loading results...</div>
            )}

            {error && (
                <div className="text-center py-8">
                    <h2 className="text-xl font-semibold mb-2 text-red-600">Error Loading Results</h2>
                    <p className="text-muted-foreground">{error}</p>
                </div>
            )}

            {!loading && !error && (Object.keys(results).length === 0 || !units) && (
                <div className="text-center py-8 space-y-4">
                    <h2 className="text-xl font-semibold mb-2">No Results Found</h2>
                    <p className="text-muted-foreground">
                        No benchmark results found for this benchmark. 
                    </p>
                    <div className="text-sm text-muted-foreground space-y-2">
                        <p>To generate results:</p>
                        <ol className="list-decimal list-inside space-y-1">
                            <li>Go to the "Execution" tab</li>
                            <li>Start a benchmark execution on one or more FQEs</li>
                            <li>Wait for the execution to complete</li>
                            <li>Return here to view the results</li>
                        </ol>
                    </div>
                </div>
            )}

            {!loading && !error && Object.keys(results).length > 0 && units && queries.length > 0 && (
                <>
                    <div className="mb-6 flex items-center justify-between">
                        <div>
                            <h1 className="text-2xl font-bold">Benchmark Results</h1>
                            <p className="text-muted-foreground">
                                Performance metrics and analysis for benchmark executions
                            </p>
                        </div>
                        <Button
                            onClick={() => downloadExcelReport(results, ranking, failed, units, benchmarkId)}
                            variant="outline"
                            className="flex items-center gap-2"
                        >
                            <Download className="w-4 h-4" />
                            Download Excel Report
                        </Button>
                    </div>
                    
                    {/* Overall Ranking */}
                    {ranking.length > 0 && (
                        <Card>
                            <CardHeader>
                                <CardTitle>FQE Performance Ranking</CardTitle>
                            </CardHeader>
                            <CardContent>
                                <div className="border rounded-md">
                                    <Table>
                                        <TableHeader>
                                            <TableRow>
                                                <TableHead>FQE Name</TableHead>
                                                <TableHead>Avg. Exec Time ({units.executionTime})</TableHead>
                                                <TableHead>Avg. Sent ({units.sentIo})</TableHead>
                                                <TableHead>Avg. Received ({units.receivedIo})</TableHead>
                                                <TableHead>Avg. CPU (%)</TableHead>
                                                <TableHead>Avg. Memory ({units.memory})</TableHead>
                                            </TableRow>
                                        </TableHeader>
                                        <TableBody>
                                            {ranking
                                                .sort((a, b) => a.averageExecutionTimeRank - b.averageExecutionTimeRank)
                                                .map((rank, index) => (
                                                <TableRow key={rank.availableFQEName} className={index === 0 ? 'bg-green-50' : ''}>
                                                    <TableCell className="font-medium">
                                                        {rank.availableFQEName}
                                                        {index === 0 && <span className="ml-2 text-xs text-green-600">🏆 Fastest</span>}
                                                    </TableCell>
                                                    <TableCell>{rank.averageExecutionTimeRank.toFixed(4)}</TableCell>
                                                    <TableCell>{rank.averageSentIO.toFixed(4)}</TableCell>
                                                    <TableCell>{rank.averageReceived.toFixed(4)}</TableCell>
                                                    <TableCell>{rank.averageAvgCpu.toFixed(2)}</TableCell>
                                                    <TableCell>{rank.averageAvgMem.toFixed(2)}</TableCell>
                                                </TableRow>
                                            ))}
                                        </TableBody>
                                    </Table>
                                </div>
                            </CardContent>
                        </Card>
                    )}

                    {/* Combined Performance Chart */}
                    {Object.keys(results).length > 0 && (
                        <Card>
                            <CardHeader>
                                <CardTitle>Combined FQE Performance</CardTitle>
                            </CardHeader>
                            <CardContent>
                                <div className="space-y-4">
                                    {/* Pagination Controls */}
                                    {getTotalPages(results) > 1 && (
                                        <div className="flex items-center justify-between">
                                            <div className="text-sm text-muted-foreground">
                                                Showing queries {getCurrentPageStart(currentPage) + 1}-{Math.min(getCurrentPageEnd(currentPage), getTotalQueries(results))} of {getTotalQueries(results)}
                                            </div>
                                            <div className="flex items-center space-x-2">
                                                <Button
                                                    variant="outline"
                                                    size="sm"
                                                    onClick={() => setCurrentPage(prev => Math.max(0, prev - 1))}
                                                    disabled={currentPage === 0}
                                                >
                                                    Previous
                                                </Button>
                                                <span className="text-sm">
                                                    Page {currentPage + 1} of {getTotalPages(results)}
                                                </span>
                                                <Button
                                                    variant="outline"
                                                    size="sm"
                                                    onClick={() => setCurrentPage(prev => Math.min(getTotalPages(results) - 1, prev + 1))}
                                                    disabled={currentPage >= getTotalPages(results) - 1}
                                                >
                                                    Next
                                                </Button>
                                            </div>
                                        </div>
                                    )}
                                    
                                    {/* Bar Chart */}
                                    <div className="w-full min-w-[600px] overflow-x-auto">
                                        <ChartContainer
                                            config={Object.keys(results).reduce((config, fqeName, index) => {
                                                // Use the original FQE name as the key for proper legend mapping
                                                config[fqeName] = {
                                                    label: fqeName,
                                                    color: getFQEColor(index)
                                                };
                                                return config;
                                            }, {} as ChartConfig)}
                                            className="h-[400px] sm:h-[500px] w-full"
                                        >
                                            <BarChart 
                                                data={getPaginatedChartData(results, currentPage, queries)} 
                                                margin={{ top: 20, right: 30, left: 20, bottom: 5 }}
                                                barCategoryGap="20%"
                                            >
                                                <CartesianGrid strokeDasharray="3 3" />
                                                <XAxis 
                                                    dataKey="queryId"
                                                    interval={0}
                                                    angle={-45}
                                                    textAnchor="end"
                                                    height={60}
                                                />
                                                <YAxis 
                                                    label={{ 
                                                        value: `Time (${units.executionTime})`, 
                                                        angle: -90, 
                                                        position: 'insideLeft' 
                                                    }}
                                                    width={60}
                                                />
                                                <ChartTooltip 
                                                    content={<ChartTooltipContent labelFormatter={(label: any, payload: any[]) => {
                                                        if (payload && payload.length > 0) {
                                                            const dataPoint = payload[0].payload;
                                                            return dataPoint.queryName || `Query ${label}`;
                                                        }
                                                        return `Query ${label}`;
                                                    }} />}
                                                    formatter={(value: number) => [
                                                        `${value.toFixed(4)} ${units.executionTime}`
                                                    ]}
                                                />
                                                <ChartLegend 
                                                    content={<ChartLegendContent />}
                                                    wrapperStyle={{ paddingTop: '20px' }}
                                                />
                                                {Object.keys(results).map((fqeName, index) => (
                                                    <Bar 
                                                        key={fqeName}
                                                        dataKey={fqeName}
                                                        fill={getFQEColor(index)}
                                                        name={fqeName}
                                                        radius={[2, 2, 0, 0]}
                                                        maxBarSize={80}
                                                    />
                                                ))}
                                            </BarChart>
                                        </ChartContainer>
                                    </div>
                                </div>
                            </CardContent>
                        </Card>
                    )}

                    {/* Query Execution Summary */}
                    {failed.length > 0 && (
                        <Card>
                            <CardHeader>
                                <CardTitle>Query Execution Summary</CardTitle>
                            </CardHeader>
                            <CardContent>
                                {failed.some(f => f.failedCount > 0) ? (
                                    <div className="border rounded-md">
                                        <Table>
                                            <TableHeader>
                                                <TableRow>
                                                    <TableHead>Query ID</TableHead>
                                                    <TableHead>FQE Name</TableHead>
                                                    <TableHead>Success Count</TableHead>
                                                    <TableHead>Failed Count</TableHead>
                                                    <TableHead>Success Rate</TableHead>
                                                    <TableHead>Failure Rate</TableHead>
                                                </TableRow>
                                            </TableHeader>
                                            <TableBody>
                                                {failed
                                                    .filter(failedResult => {
                                                        // Get all results for this query to check if any FQE failed
                                                        const queryId = failedResult.queryId;
                                                        const queryResults = failed.filter(f => f.queryId === queryId);
                                                        return queryResults.some(f => f.failedCount > 0);
                                                    })
                                                    .map((failedResult) => {
                                                    const total = failedResult.failedCount + failedResult.successCount;
                                                    const successRate = total > 0 ? (failedResult.successCount / total * 100) : 0;
                                                    const failureRate = total > 0 ? (failedResult.failedCount / total * 100) : 0;
                                                    return (
                                                        <TableRow key={`${failedResult.queryId}-${failedResult.availableFQEName}`}>
                                                            <TableCell className="font-medium">Query {failedResult.queryId}</TableCell>
                                                            <TableCell>{failedResult.availableFQEName}</TableCell>
                                                            <TableCell className="text-green-600">{failedResult.successCount}</TableCell>
                                                            <TableCell className="text-red-600">{failedResult.failedCount}</TableCell>
                                                            <TableCell>
                                                                <span className={successRate > 80 ? 'text-green-600' : successRate > 50 ? 'text-yellow-600' : 'text-red-600'}>
                                                                    {successRate.toFixed(1)}%
                                                                </span>
                                                            </TableCell>
                                                            <TableCell>
                                                                <span className={failureRate === 0 ? 'text-green-600' : failureRate < 20 ? 'text-yellow-600' : 'text-red-600'}>
                                                                    {failureRate.toFixed(1)}%
                                                                </span>
                                                            </TableCell>
                                                        </TableRow>
                                                    );
                                                })}
                                            </TableBody>
                                        </Table>
                                    </div>
                                ) : (
                                    <div className="text-center py-8 text-green-600">
                                        <h3 className="text-lg font-semibold mb-2">✅ All Queries Executed Successfully</h3>
                                        <p className="text-muted-foreground">
                                            No queries have failed during execution across all FQEs.
                                        </p>
                                    </div>
                                )}
                            </CardContent>
                        </Card>
                    )}
                </>
            )}
        </div>
    );
};

export default ResultPage;

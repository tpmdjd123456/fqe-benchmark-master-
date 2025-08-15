import React from 'react';
import { useParams } from '@tanstack/react-router';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Download, BarChart3, TrendingUp, Clock, CheckCircle, XCircle } from 'lucide-react';

const BenchmarkResultsPage: React.FC = () => {
    const { benchmarkId } = useParams({ from: '/benchmarks/$benchmarkId/results' });

    return (
        <div className="space-y-6">
            {/* Header */}
            <div className="flex items-center justify-between">
                <div>
                    <h2 className="text-2xl font-bold">Benchmark Results</h2>
                    <p className="text-muted-foreground">
                        Results and analytics for benchmark ID: {benchmarkId}
                    </p>
                </div>
                <div className="flex gap-2">
                    <Button variant="outline">
                        <Download className="w-4 h-4 mr-2" />
                        Export Results
                    </Button>
                    <Button variant="outline">
                        <BarChart3 className="w-4 h-4 mr-2" />
                        Generate Report
                    </Button>
                </div>
            </div>

            {/* Execution Summary */}
            <Card>
                <CardHeader>
                    <CardTitle>Execution Summary</CardTitle>
                    <CardDescription>
                        Overall performance metrics from the last execution
                    </CardDescription>
                </CardHeader>
                <CardContent>
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                        <div className="text-center">
                            <div className="flex items-center justify-center gap-2 mb-2">
                                <CheckCircle className="w-5 h-5 text-green-600" />
                                <Badge variant="secondary">Completed</Badge>
                            </div>
                            <p className="text-sm text-muted-foreground">Status</p>
                        </div>
                        <div className="text-center">
                            <p className="text-2xl font-bold">22</p>
                            <p className="text-sm text-muted-foreground">Total Queries</p>
                        </div>
                        <div className="text-center">
                            <p className="text-2xl font-bold text-green-600">20</p>
                            <p className="text-sm text-muted-foreground">Successful</p>
                        </div>
                        <div className="text-center">
                            <p className="text-2xl font-bold text-red-600">2</p>
                            <p className="text-sm text-muted-foreground">Failed</p>
                        </div>
                    </div>
                </CardContent>
            </Card>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {/* Performance Metrics */}
                <Card>
                    <CardHeader>
                        <CardTitle className="flex items-center gap-2">
                            <Clock className="w-5 h-5" />
                            Performance Metrics
                        </CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-4">
                        <div className="grid grid-cols-2 gap-4">
                            <div>
                                <p className="text-sm text-muted-foreground">Average Execution Time</p>
                                <p className="text-lg font-semibold">2.4s</p>
                            </div>
                            <div>
                                <p className="text-sm text-muted-foreground">Total Execution Time</p>
                                <p className="text-lg font-semibold">52.8s</p>
                            </div>
                        </div>
                        <div>
                            <div className="flex justify-between text-sm mb-2">
                                <span>Success Rate</span>
                                <span>90.9%</span>
                            </div>
                            <Progress value={90.9} />
                        </div>
                        <div className="grid grid-cols-2 gap-4">
                            <div>
                                <p className="text-sm text-muted-foreground">Min Time</p>
                                <p className="text-lg font-semibold">0.8s</p>
                            </div>
                            <div>
                                <p className="text-sm text-muted-foreground">Max Time</p>
                                <p className="text-lg font-semibold">12.3s</p>
                            </div>
                        </div>
                    </CardContent>
                </Card>

                {/* FQE Comparison */}
                <Card>
                    <CardHeader>
                        <CardTitle className="flex items-center gap-2">
                            <TrendingUp className="w-5 h-5" />
                            FQE Performance Comparison
                        </CardTitle>
                    </CardHeader>
                    <CardContent>
                        <div className="space-y-4">
                            {[
                                { name: 'Apache Spark', avgTime: '2.1s', success: '95%', queries: 22 },
                                { name: 'Trino', avgTime: '1.8s', success: '100%', queries: 22 },
                                { name: 'Presto', avgTime: '2.9s', success: '86%', queries: 22 },
                            ].map((fqe, index) => (
                                <div key={index} className="space-y-2">
                                    <div className="flex justify-between items-center">
                                        <span className="font-medium">{fqe.name}</span>
                                        <span className="text-sm text-muted-foreground">
                                            {fqe.queries} queries
                                        </span>
                                    </div>
                                    <div className="grid grid-cols-2 gap-4 text-sm">
                                        <div>
                                            <span className="text-muted-foreground">Avg Time: </span>
                                            <span>{fqe.avgTime}</span>
                                        </div>
                                        <div>
                                            <span className="text-muted-foreground">Success: </span>
                                            <span>{fqe.success}</span>
                                        </div>
                                    </div>
                                    {index < 2 && <div className="border-t pt-2" />}
                                </div>
                            ))}
                        </div>
                    </CardContent>
                </Card>
            </div>

            {/* Query Results Table */}
            <Card>
                <CardHeader>
                    <CardTitle>Query Results Breakdown</CardTitle>
                    <CardDescription>
                        Detailed results for each query in the benchmark
                    </CardDescription>
                </CardHeader>
                <CardContent>
                    <div className="overflow-x-auto">
                        <table className="w-full text-sm">
                            <thead>
                                <tr className="border-b">
                                    <th className="text-left p-2">Query</th>
                                    <th className="text-left p-2">FQE</th>
                                    <th className="text-left p-2">Status</th>
                                    <th className="text-left p-2">Execution Time</th>
                                    <th className="text-left p-2">CPU Usage</th>
                                    <th className="text-left p-2">Memory</th>
                                </tr>
                            </thead>
                            <tbody>
                                {[
                                    { query: 'TPC-H Q1', fqe: 'Trino', status: 'Success', time: '1.2s', cpu: '45%', memory: '2.1GB' },
                                    { query: 'TPC-H Q2', fqe: 'Trino', status: 'Success', time: '0.8s', cpu: '32%', memory: '1.8GB' },
                                    { query: 'TPC-H Q3', fqe: 'Spark', status: 'Success', time: '3.4s', cpu: '68%', memory: '3.2GB' },
                                    { query: 'TPC-H Q4', fqe: 'Spark', status: 'Failed', time: '--', cpu: '--', memory: '--' },
                                    { query: 'TPC-H Q5', fqe: 'Presto', status: 'Success', time: '2.1s', cpu: '51%', memory: '2.7GB' },
                                ].map((result, index) => (
                                    <tr key={index} className="border-b">
                                        <td className="p-2 font-medium">{result.query}</td>
                                        <td className="p-2">{result.fqe}</td>
                                        <td className="p-2">
                                            <div className="flex items-center gap-1">
                                                {result.status === 'Success' ? (
                                                    <CheckCircle className="w-4 h-4 text-green-600" />
                                                ) : (
                                                    <XCircle className="w-4 h-4 text-red-600" />
                                                )}
                                                <span className={result.status === 'Success' ? 'text-green-600' : 'text-red-600'}>
                                                    {result.status}
                                                </span>
                                            </div>
                                        </td>
                                        <td className="p-2">{result.time}</td>
                                        <td className="p-2">{result.cpu}</td>
                                        <td className="p-2">{result.memory}</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </CardContent>
            </Card>
        </div>
    );
};

export default BenchmarkResultsPage;
import React from 'react';
import { useParams } from '@tanstack/react-router';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Play, Pause, Square, Activity, Clock, Database } from 'lucide-react';

const BenchmarkExecutionPage: React.FC = () => {
    const { benchmarkId } = useParams({ from: '/benchmarks/$benchmarkId/execution' });

    return (
        <div className="space-y-6">
            {/* Header */}
            <div className="flex items-center justify-between">
                <div>
                    <h2 className="text-2xl font-bold">Benchmark Execution</h2>
                    <p className="text-muted-foreground">
                        Execute and monitor benchmark ID: {benchmarkId}
                    </p>
                </div>
                <div className="flex gap-2">
                    <Button size="lg">
                        <Play className="w-4 h-4 mr-2" />
                        Start Execution
                    </Button>
                    <Button variant="secondary" size="lg" disabled>
                        <Pause className="w-4 h-4 mr-2" />
                        Pause
                    </Button>
                    <Button variant="destructive" size="lg" disabled>
                        <Square className="w-4 h-4 mr-2" />
                        Stop
                    </Button>
                </div>
            </div>

            {/* Execution Status */}
            <Card>
                <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                        <Activity className="w-5 h-5" />
                        Execution Status
                    </CardTitle>
                </CardHeader>
                <CardContent>
                    <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                        <div className="text-center">
                            <Badge variant="secondary" className="mb-2">
                                Ready
                            </Badge>
                            <p className="text-sm text-muted-foreground">Status</p>
                        </div>
                        <div className="text-center">
                            <p className="text-2xl font-bold">0/10</p>
                            <p className="text-sm text-muted-foreground">Queries Completed</p>
                        </div>
                        <div className="text-center">
                            <p className="text-2xl font-bold">0%</p>
                            <p className="text-sm text-muted-foreground">Progress</p>
                        </div>
                        <div className="text-center">
                            <p className="text-2xl font-bold">--:--</p>
                            <p className="text-sm text-muted-foreground">Elapsed Time</p>
                        </div>
                    </div>
                </CardContent>
            </Card>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {/* Live Logs */}
                <Card>
                    <CardHeader>
                        <CardTitle>Live Execution Logs</CardTitle>
                        <CardDescription>
                            Real-time logs from benchmark execution
                        </CardDescription>
                    </CardHeader>
                    <CardContent>
                        <div className="bg-slate-900 text-green-400 p-4 rounded-lg h-96 overflow-y-auto font-mono text-sm">
                            <div className="text-slate-400">
                                [INFO] Benchmark execution ready
                            </div>
                            <div className="text-slate-400">
                                [INFO] Waiting for execution to start...
                            </div>
                        </div>
                    </CardContent>
                </Card>

                {/* Current Query */}
                <Card>
                    <CardHeader>
                        <CardTitle className="flex items-center gap-2">
                            <Database className="w-5 h-5" />
                            Current Query
                        </CardTitle>
                    </CardHeader>
                    <CardContent>
                        <div className="space-y-4">
                            <div>
                                <p className="font-semibold">Query: TPC-H Query 1</p>
                                <p className="text-sm text-muted-foreground">
                                    Pricing Summary Report Query
                                </p>
                            </div>
                            <div className="bg-slate-100 dark:bg-slate-800 p-3 rounded-lg">
                                <code className="text-sm">
                                    No query currently executing
                                </code>
                            </div>
                            <div className="grid grid-cols-2 gap-4 text-sm">
                                <div>
                                    <span className="text-muted-foreground">FQE:</span>
                                    <span className="ml-2 font-medium">--</span>
                                </div>
                                <div>
                                    <span className="text-muted-foreground">Duration:</span>
                                    <span className="ml-2 font-medium">--</span>
                                </div>
                            </div>
                        </div>
                    </CardContent>
                </Card>
            </div>

            {/* Performance Metrics */}
            <Card>
                <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                        <Clock className="w-5 h-5" />
                        Performance Metrics
                    </CardTitle>
                </CardHeader>
                <CardContent>
                    <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-6 gap-4">
                        <div className="text-center">
                            <p className="text-lg font-bold">0ms</p>
                            <p className="text-xs text-muted-foreground">Avg Response</p>
                        </div>
                        <div className="text-center">
                            <p className="text-lg font-bold">0ms</p>
                            <p className="text-xs text-muted-foreground">Min Response</p>
                        </div>
                        <div className="text-center">
                            <p className="text-lg font-bold">0ms</p>
                            <p className="text-xs text-muted-foreground">Max Response</p>
                        </div>
                        <div className="text-center">
                            <p className="text-lg font-bold">0%</p>
                            <p className="text-xs text-muted-foreground">CPU Usage</p>
                        </div>
                        <div className="text-center">
                            <p className="text-lg font-bold">0MB</p>
                            <p className="text-xs text-muted-foreground">Memory Usage</p>
                        </div>
                        <div className="text-center">
                            <p className="text-lg font-bold">0</p>
                            <p className="text-xs text-muted-foreground">Errors</p>
                        </div>
                    </div>
                </CardContent>
            </Card>
        </div>
    );
};

export default BenchmarkExecutionPage;
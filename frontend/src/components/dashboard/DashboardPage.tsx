import React, { useEffect, useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { Progress } from '@/components/ui/progress';
import { 
    Activity, 
    BarChart3, 
    Clock, 
    Database, 
    TrendingUp, 
    AlertCircle,
    CheckCircle,
    XCircle,
    Play
} from 'lucide-react';
import { api } from '@/lib/api';

interface DashboardSummary {
    totalBenchmarks: number;
    totalQueries: number;
    totalExecutions: number;
    totalFqes: number;
    recentActivity: ActivityItem[];
    performanceStats: PerformanceStats;
    fqeComparison: FqePerformanceComparison[];
}

interface ActivityItem {
    timestamp: string;
    type: string;
    description: string;
    fqeName?: string;
    benchmarkId?: number;
}

interface PerformanceStats {
    avgExecutionTimeMs: number;
    totalExecutionTimeMs: number;
    successRate: number;
    queriesPerHour: number;
}

interface FqePerformanceComparison {
    fqeName: string;
    avgExecutionTime: number;
    totalQueries: number;
    successRate: number;
}

interface SystemHealth {
    status: string;
    avgExecutionTimeMs: number;
    failureRate: number;
    activeBenchmarks: number;
    lastUpdated: string;
}

const DashboardPage: React.FC = () => {
    const [summary, setSummary] = useState<DashboardSummary | null>(null);
    const [systemHealth, setSystemHealth] = useState<SystemHealth | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        loadDashboardData();
    }, []);

    const loadDashboardData = async () => {
        try {
            setLoading(true);
            setError(null);
            
            const [summaryResponse, healthResponse] = await Promise.all([
                api.get('/dashboard/summary'),
                api.get('/dashboard/system-health')
            ]);
            
            setSummary(summaryResponse.data);
            setSystemHealth(healthResponse.data);
        } catch (err: any) {
            console.error('Failed to load dashboard data:', err);
            setError(err.response?.data?.message || 'Failed to load dashboard data');
        } finally {
            setLoading(false);
        }
    };

    const formatExecutionTime = (timeMs: number) => {
        if (timeMs < 1000) return `${Math.round(timeMs)}ms`;
        if (timeMs < 60000) return `${(timeMs / 1000).toFixed(1)}s`;
        return `${(timeMs / 60000).toFixed(1)}m`;
    };

    const formatTimestamp = (timestamp: string) => {
        const date = new Date(timestamp);
        return date.toLocaleString('en-GB', {
            day: '2-digit',
            month: '2-digit',
            year: 'numeric',
            hour: '2-digit',
            minute: '2-digit',
            second: '2-digit',
            hour12: false
        });
    };

    const getStatusColor = (status: string) => {
        switch (status) {
            case 'HEALTHY': return 'text-green-600 bg-green-100';
            case 'WARNING': return 'text-yellow-600 bg-yellow-100';
            case 'CRITICAL': return 'text-red-600 bg-red-100';
            default: return 'text-gray-600 bg-gray-100';
        }
    };

    const getStatusIcon = (status: string) => {
        switch (status) {
            case 'HEALTHY': return <CheckCircle className="w-4 h-4" />;
            case 'WARNING': return <AlertCircle className="w-4 h-4" />;
            case 'CRITICAL': return <XCircle className="w-4 h-4" />;
            default: return <AlertCircle className="w-4 h-4" />;
        }
    };

    if (loading) {
        return (
            <div className="flex items-center justify-center h-64">
                <div className="text-center">
                    <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-gray-900 mx-auto mb-4"></div>
                    <p>Loading dashboard...</p>
                </div>
            </div>
        );
    }

    if (error) {
        return (
            <div className="text-center py-8">
                <div className="text-red-500 mb-4">
                    <XCircle className="w-12 h-12 mx-auto mb-2" />
                    <p className="text-lg font-semibold">Dashboard Error</p>
                    <p className="text-sm">{error}</p>
                </div>
                <button
                    onClick={loadDashboardData}
                    className="px-4 py-2 bg-blue-500 text-white rounded hover:bg-blue-600"
                >
                    Retry
                </button>
            </div>
        );
    }

    if (!summary || !systemHealth) return null;

    return (
        <div className="max-w-7xl mx-auto space-y-4">
            {/* Header */}
            <div className="mb-4">
                <h1 className="text-2xl font-bold">Dashboard</h1>
                <p className="text-muted-foreground">
                    FQE Benchmark System Overview
                </p>
            </div>

            {/* Main Dashboard Grid */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
                
                {/* Summary Cards - Top Row */}
                <div className="lg:col-span-8 grid grid-cols-2 md:grid-cols-4 gap-3">
                    <Card className="p-3">
                        <div className="flex items-center justify-between space-y-0">
                            <div>
                                <p className="text-sm font-medium text-muted-foreground">Total Benchmarks</p>
                                <p className="text-2xl font-bold">{summary.totalBenchmarks}</p>
                            </div>
                            <BarChart3 className="h-4 w-4 text-muted-foreground" />
                        </div>
                    </Card>

                    <Card className="p-3">
                        <div className="flex items-center justify-between space-y-0">
                            <div>
                                <p className="text-sm font-medium text-muted-foreground">Total Queries</p>
                                <p className="text-2xl font-bold">{summary.totalQueries}</p>
                            </div>
                            <Database className="h-4 w-4 text-muted-foreground" />
                        </div>
                    </Card>

                    <Card className="p-3">
                        <div className="flex items-center justify-between space-y-0">
                            <div>
                                <p className="text-sm font-medium text-muted-foreground">Total Executions</p>
                                <p className="text-2xl font-bold">{summary.totalExecutions}</p>
                            </div>
                            <Play className="h-4 w-4 text-muted-foreground" />
                        </div>
                    </Card>

                    <Card className="p-3">
                        <div className="flex items-center justify-between space-y-0">
                            <div>
                                <p className="text-sm font-medium text-muted-foreground">FQE Configurations</p>
                                <p className="text-2xl font-bold">{summary.totalFqes}</p>
                            </div>
                            <TrendingUp className="h-4 w-4 text-muted-foreground" />
                        </div>
                    </Card>
                </div>

                {/* System Health - Top Right */}
                <Card className="lg:col-span-4 p-4">
                    <div className="flex items-center gap-2 mb-3">
                        {getStatusIcon(systemHealth.status)}
                        <h3 className="font-semibold">System Health</h3>
                        <Badge className={getStatusColor(systemHealth.status)}>
                            {systemHealth.status}
                        </Badge>
                    </div>
                    <div className="space-y-2 text-sm">
                        <div className="flex justify-between">
                            <span className="text-muted-foreground">Failure Rate</span>
                            <span className="font-medium">{(systemHealth.failureRate * 100).toFixed(1)}%</span>
                        </div>
                        <div className="flex justify-between">
                            <span className="text-muted-foreground">Active Benchmarks</span>
                            <span className="font-medium">{systemHealth.activeBenchmarks}</span>
                        </div>
                        <div className="text-sm text-muted-foreground mt-2">
                            Updated: {formatTimestamp(systemHealth.lastUpdated)}
                        </div>
                    </div>
                </Card>

                {/* Performance Overview */}
                <Card className="lg:col-span-4 p-4">
                    <div className="flex items-center gap-2 mb-3">
                        <Clock className="w-4 h-4" />
                        <h3 className="font-semibold">Performance Overview</h3>
                    </div>
                    <div className="space-y-3">
                        <div className="grid grid-cols-2 gap-4">
                            <div>
                                <p className="text-sm text-muted-foreground">Average Execution Time</p>
                                <p className="text-lg font-semibold">
                                    {formatExecutionTime(summary.performanceStats.avgExecutionTimeMs)}
                                </p>
                            </div>
                            <div>
                                <p className="text-sm text-muted-foreground">Queries Per Hour</p>
                                <p className="text-lg font-semibold">
                                    {Math.round(summary.performanceStats.queriesPerHour)}
                                </p>
                            </div>
                        </div>
                        <div>
                            <div className="flex justify-between text-sm mb-2">
                                <span className="text-muted-foreground">Success Rate</span>
                                <span>{(summary.performanceStats.successRate * 100).toFixed(1)}%</span>
                            </div>
                            <Progress value={summary.performanceStats.successRate * 100} className="h-2" />
                        </div>
                    </div>
                </Card>

                {/* FQE Comparison */}
                <Card className="lg:col-span-4 p-4">
                    <h3 className="font-semibold mb-3">FQE Performance Comparison</h3>
                    <div className="space-y-2">
                        {summary.fqeComparison.slice(0, 3).map((fqe, index) => (
                            <div key={index} className="space-y-2">
                                <div className="flex justify-between items-center">
                                    <span className="font-medium">{fqe.fqeName}</span>
                                    <span className="text-sm text-muted-foreground">
                                        {fqe.totalQueries} queries
                                    </span>
                                </div>
                                <div className="grid grid-cols-2 gap-4 text-sm">
                                    <div>
                                        <span className="text-muted-foreground">Avg Time: </span>
                                        <span>{formatExecutionTime(fqe.avgExecutionTime)}</span>
                                    </div>
                                    <div>
                                        <span className="text-muted-foreground">Success: </span>
                                        <span>{(fqe.successRate * 100).toFixed(1)}%</span>
                                    </div>
                                </div>
                                {index < Math.min(summary.fqeComparison.length - 1, 2) && <Separator className="mt-2" />}
                            </div>
                        ))}
                    </div>
                </Card>

                {/* Recent Activity */}
                <Card className="lg:col-span-4 p-4">
                    <div className="flex items-center gap-2 mb-3">
                        <Activity className="w-4 h-4" />
                        <h3 className="font-semibold">Recent Activity</h3>
                    </div>
                    <div className="space-y-2">
                        {summary.recentActivity.length === 0 ? (
                            <p className="text-muted-foreground text-center py-4">
                                No recent activity
                            </p>
                        ) : (
                            summary.recentActivity.slice(0, 3).map((activity, index) => (
                                <div key={index}>
                                    <div className="flex justify-between items-start">
                                        <div className="flex-1">
                                            <p className="text-sm">{activity.description}</p>
                                            {activity.fqeName && (
                                                <p className="text-xs text-muted-foreground">
                                                    FQE: {activity.fqeName}
                                                </p>
                                            )}
                                        </div>
                                        <div className="text-xs text-muted-foreground">
                                            {formatTimestamp(activity.timestamp)}
                                        </div>
                                    </div>
                                    {index < Math.min(summary.recentActivity.length - 1, 2) && <Separator className="mt-2" />}
                                </div>
                            ))
                        )}
                    </div>
                </Card>
            </div>
        </div>
    );
};

export default DashboardPage;
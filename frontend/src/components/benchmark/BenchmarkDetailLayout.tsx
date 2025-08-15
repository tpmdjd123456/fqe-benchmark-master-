import React from 'react';
import { Link, Outlet, useParams, useLocation } from '@tanstack/react-router';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Settings, Play, BarChart3, GitBranch } from 'lucide-react';

const BenchmarkDetailLayout: React.FC = () => {
    const { benchmarkId } = useParams({ from: '/benchmarks/$benchmarkId' });
    const location = useLocation();
    
    const tabs = [
        {
            id: 'configuration',
            label: 'Configuration',
            icon: Settings,
            path: `/benchmarks/${benchmarkId}/configuration`
        },
        {
            id: 'execution',
            label: 'Execution',
            icon: Play,
            path: `/benchmarks/${benchmarkId}/execution`
        },
        {
            id: 'results',
            label: 'Results',
            icon: BarChart3,
            path: `/benchmarks/${benchmarkId}/results`
        },
        {
            id: 'query-plans',
            label: 'Query Plans',
            icon: GitBranch,
            path: `/benchmarks/${benchmarkId}/query-plans`
        }
    ];

    const isActiveTab = (path: string) => {
        return location.pathname === path || 
               (location.pathname === `/benchmarks/${benchmarkId}` && path.endsWith('/configuration'));
    };

    return (
        <div className="space-y-6">
            {/* Tab Navigation */}
            <Card>
                <CardContent className="p-4">
                    <div className="flex space-x-1">
                        {tabs.map((tab) => {
                            const Icon = tab.icon;
                            const active = isActiveTab(tab.path);
                            
                            return (
                                <Button
                                    key={tab.id}
                                    asChild
                                    variant={active ? "default" : "ghost"}
                                    className="flex items-center gap-2"
                                >
                                    <Link to={tab.path}>
                                        <Icon className="w-4 h-4" />
                                        {tab.label}
                                    </Link>
                                </Button>
                            );
                        })}
                    </div>
                </CardContent>
            </Card>

            {/* Tab Content */}
            <div>
                <Outlet />
            </div>
        </div>
    );
};

export default BenchmarkDetailLayout;
import React from 'react';
import { Link, useParams, useLocation } from '@tanstack/react-router';
import { Button } from '@/components/ui/button';
import { Settings, Play, BarChart3, GitBranch } from 'lucide-react';

const BenchmarkNavigation: React.FC = () => {
    const { benchmarkId } = useParams({ strict: false });
    const location = useLocation();
    
    const tabs = [
        {
            id: 'configuration',
            label: 'Configuration',
            icon: Settings,
            path: `/benchmarks/${benchmarkId}`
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
        return location.pathname === path;
    };

    if (!benchmarkId) return null;

    return (
        <div className="flex space-x-1 mb-6">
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
    );
};

export default BenchmarkNavigation;
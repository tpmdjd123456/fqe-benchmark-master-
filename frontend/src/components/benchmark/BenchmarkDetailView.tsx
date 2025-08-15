import React, { useState } from 'react';
import { useParams } from '@tanstack/react-router';
import BenchmarkConfig from './BenchmarkConfig';
import ExecutionPage from './ExecutionPage';
import ResultPage from './ResultPage';
import BenchmarkQueryPlan from './BenchmarkQueryPlan';
import { Button } from '@/components/ui/button';

type View = 'config' | 'execution' | 'results' | 'queryplans';

const BenchmarkDetailView: React.FC = () => {
    const { benchmarkId } = useParams({ from: '/benchmarks/$benchmarkId' });
    const [currentView, setCurrentView] = useState<View>('config');

    const id = Number(benchmarkId);

    const renderView = () => {
        switch (currentView) {
            case 'config':
                return <BenchmarkConfig id={id} />;
            case 'execution':
                return <ExecutionPage />;
            case 'results':
                return <ResultPage />;
            case 'queryplans':
                return <BenchmarkQueryPlan benchmarkId={id} />;
            default:
                return <BenchmarkConfig id={id} />;
        }
    };

    return (
        <div className="p-4">
            <div className="flex space-x-2 mb-4">
                <Button
                    variant={currentView === 'config' ? 'default' : 'outline'}
                    onClick={() => setCurrentView('config')}
                >
                    Configuration
                </Button>
                <Button
                    variant={currentView === 'execution' ? 'default' : 'outline'}
                    onClick={() => setCurrentView('execution')}
                >
                    Execution
                </Button>
                <Button
                    variant={currentView === 'results' ? 'default' : 'outline'}
                    onClick={() => setCurrentView('results')}
                >
                    Results
                </Button>
                <Button
                    variant={currentView === 'queryplans' ? 'default' : 'outline'}
                    onClick={() => setCurrentView('queryplans')}
                >
                    Query Plans
                </Button>
            </div>
            <div>
                {renderView()}
            </div>
        </div>
    );
};

export default BenchmarkDetailView;

import React, { useState } from 'react';
import { useParams } from '@tanstack/react-router';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { Download, Search, Filter, GitBranch, Database, Zap } from 'lucide-react';

const BenchmarkQueryPlansPage: React.FC = () => {
    const { benchmarkId } = useParams({ from: '/benchmarks/$benchmarkId/query-plans' });
    const [selectedQuery, setSelectedQuery] = useState('tpch-q1');

    const queryPlans = {
        'tpch-q1': {
            name: 'TPC-H Query 1',
            fqe: 'Trino',
            status: 'Success',
            executionTime: '1.2s',
            plan: `Fragment 0 [SINGLE]
    Output layout: [l_returnflag, l_linestatus, sum_qty, sum_base_price, sum_disc_price, sum_charge, avg_qty, avg_price, avg_disc, count_order]
    Output partitioning: SINGLE []
    Stage Execution Strategy: UNGROUPED_EXECUTION
    - Project[projectLocality = LOCAL]
            - Aggregate(FINAL)[l_returnflag, l_linestatus]
                    Layout: [l_returnflag:varchar(1), l_linestatus:varchar(1), sum_4:double, sum_5:double, sum_6:double, sum_7:double, sum_8:bigint, sum_9:double, sum_10:double, count_11:bigint]
                    Estimates: {rows: ? (?), cpu: ?, memory: 0.00, network: ?}
                    sum_qty := sum_4
                    sum_base_price := sum_5  
                    sum_disc_price := sum_6
                    sum_charge := sum_7
                    count_order := count_11
                    avg_qty := sum_8 / count_11
                    avg_price := sum_9 / count_11
                    avg_disc := sum_10 / count_11`,
            statistics: {
                totalCost: '1,234.56',
                rows: '6,001,215',
                fragments: '3',
                operators: '8'
            }
        },
        'tpch-q3': {
            name: 'TPC-H Query 3',
            fqe: 'Apache Spark',
            status: 'Success',
            executionTime: '3.4s',
            plan: `== Physical Plan ==
*(4) Sort [revenue#89 DESC NULLS LAST], true, 0
+- Exchange rangepartitioning(revenue#89 DESC NULLS LAST, 200), ENSURE_REQUIREMENTS, [id=#45]
   +- *(3) HashAggregate(keys=[l_orderkey#15L, o_orderdate#25, o_shippriority#28], functions=[sum(CheckOverflow((promote_precision(cast(l_extendedprice#18 as decimal(13,2))) * promote_precision(CheckOverflow((1.00 - promote_precision(cast(l_discount#19 as decimal(13,2)))), DecimalType(13,2), true))), DecimalType(26,4), true))])
      +- Exchange hashpartitioning(l_orderkey#15L, o_orderdate#25, o_shippriority#28, 200), ENSURE_REQUIREMENTS, [id=#41]
         +- *(2) HashAggregate(keys=[l_orderkey#15L, o_orderdate#25, o_shippriority#28], functions=[partial_sum(CheckOverflow((promote_precision(cast(l_extendedprice#18 as decimal(13,2))) * promote_precision(CheckOverflow((1.00 - promote_precision(cast(l_discount#19 as decimal(13,2)))), DecimalType(13,2), true))), DecimalType(26,4), true))])
            +- *(2) Project [l_orderkey#15L, l_extendedprice#18, l_discount#19, o_orderdate#25, o_shippriority#28]
               +- *(2) BroadcastHashJoin [l_orderkey#15L], [o_orderkey#22L], Inner, BuildRight`,
            statistics: {
                totalCost: '2,456.78',
                rows: '1,500,000',
                fragments: '4',
                operators: '12'
            }
        }
    };

    const queries = Object.keys(queryPlans);
    const currentPlan = queryPlans[selectedQuery as keyof typeof queryPlans];

    return (
        <div className="space-y-6">
            {/* Header */}
            <div className="flex items-center justify-between">
                <div>
                    <h2 className="text-2xl font-bold">Query Plans</h2>
                    <p className="text-muted-foreground">
                        Execution plans and optimization details for benchmark ID: {benchmarkId}
                    </p>
                </div>
                <div className="flex gap-2">
                    <Button variant="outline">
                        <Download className="w-4 h-4 mr-2" />
                        Export Plans
                    </Button>
                    <Button variant="outline">
                        <Search className="w-4 h-4 mr-2" />
                        Search Plans
                    </Button>
                    <Button variant="outline">
                        <Filter className="w-4 h-4 mr-2" />
                        Filter
                    </Button>
                </div>
            </div>

            {/* Query Plan Summary */}
            <Card>
                <CardHeader>
                    <CardTitle>Query Plan Summary</CardTitle>
                    <CardDescription>
                        Overview of query execution plans by FQE
                    </CardDescription>
                </CardHeader>
                <CardContent>
                    <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                        <div className="text-center">
                            <p className="text-2xl font-bold">22</p>
                            <p className="text-sm text-muted-foreground">Total Plans</p>
                        </div>
                        <div className="text-center">
                            <p className="text-2xl font-bold">3</p>
                            <p className="text-sm text-muted-foreground">FQEs Analyzed</p>
                        </div>
                        <div className="text-center">
                            <p className="text-2xl font-bold">2.3s</p>
                            <p className="text-sm text-muted-foreground">Avg Plan Time</p>
                        </div>
                        <div className="text-center">
                            <p className="text-2xl font-bold">91%</p>
                            <p className="text-sm text-muted-foreground">Optimized Plans</p>
                        </div>
                    </div>
                </CardContent>
            </Card>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                {/* Query List */}
                <Card>
                    <CardHeader>
                        <CardTitle className="flex items-center gap-2">
                            <Database className="w-5 h-5" />
                            Available Queries
                        </CardTitle>
                    </CardHeader>
                    <CardContent>
                        <div className="space-y-2">
                            {queries.map((queryId) => {
                                const plan = queryPlans[queryId as keyof typeof queryPlans];
                                return (
                                    <button
                                        key={queryId}
                                        onClick={() => setSelectedQuery(queryId)}
                                        className={`w-full text-left p-3 rounded-lg border transition-colors ${
                                            selectedQuery === queryId 
                                                ? 'border-primary bg-primary/5' 
                                                : 'border-border hover:border-primary/50'
                                        }`}
                                    >
                                        <div className="flex items-center justify-between mb-1">
                                            <p className="font-medium">{plan.name}</p>
                                            <Badge variant="secondary" className="text-xs">
                                                {plan.fqe}
                                            </Badge>
                                        </div>
                                        <div className="flex items-center gap-4 text-xs text-muted-foreground">
                                            <span>{plan.executionTime}</span>
                                            <span className={plan.status === 'Success' ? 'text-green-600' : 'text-red-600'}>
                                                {plan.status}
                                            </span>
                                        </div>
                                    </button>
                                );
                            })}
                        </div>
                    </CardContent>
                </Card>

                {/* Query Plan Details */}
                <Card className="lg:col-span-2">
                    <CardHeader>
                        <CardTitle className="flex items-center gap-2">
                            <GitBranch className="w-5 h-5" />
                            {currentPlan.name} - Execution Plan
                        </CardTitle>
                        <CardDescription>
                            {currentPlan.fqe} • {currentPlan.executionTime} • {currentPlan.status}
                        </CardDescription>
                    </CardHeader>
                    <CardContent>
                        <div className="space-y-4">
                            {/* Simple tab buttons */}
                            <div className="flex border-b">
                                <button className="px-4 py-2 border-b-2 border-primary text-primary font-medium">
                                    Execution Plan
                                </button>
                                <button className="px-4 py-2 text-muted-foreground hover:text-foreground">
                                    Statistics
                                </button>
                                <button className="px-4 py-2 text-muted-foreground hover:text-foreground">
                                    Optimizations
                                </button>
                            </div>
                            
                            {/* Execution Plan Content */}
                            <div className="h-96 overflow-y-auto border rounded-lg">
                                <pre className="p-4 text-sm font-mono whitespace-pre-wrap">
                                    {currentPlan.plan}
                                </pre>
                            </div>
                            
                            {/* Statistics Grid */}
                            <div className="grid grid-cols-2 gap-4 mt-6">
                                <Card>
                                    <CardContent className="pt-4">
                                        <div className="text-center">
                                            <p className="text-lg font-bold">{currentPlan.statistics.totalCost}</p>
                                            <p className="text-sm text-muted-foreground">Total Cost</p>
                                        </div>
                                    </CardContent>
                                </Card>
                                <Card>
                                    <CardContent className="pt-4">
                                        <div className="text-center">
                                            <p className="text-lg font-bold">{currentPlan.statistics.rows}</p>
                                            <p className="text-sm text-muted-foreground">Estimated Rows</p>
                                        </div>
                                    </CardContent>
                                </Card>
                                <Card>
                                    <CardContent className="pt-4">
                                        <div className="text-center">
                                            <p className="text-lg font-bold">{currentPlan.statistics.fragments}</p>
                                            <p className="text-sm text-muted-foreground">Fragments</p>
                                        </div>
                                    </CardContent>
                                </Card>
                                <Card>
                                    <CardContent className="pt-4">
                                        <div className="text-center">
                                            <p className="text-lg font-bold">{currentPlan.statistics.operators}</p>
                                            <p className="text-sm text-muted-foreground">Operators</p>
                                        </div>
                                    </CardContent>
                                </Card>
                            </div>
                        </div>
                    </CardContent>
                </Card>
            </div>
        </div>
    );
};

export default BenchmarkQueryPlansPage;
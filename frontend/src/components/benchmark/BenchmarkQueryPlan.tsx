
import React, { useState, useEffect } from 'react';
import { useParams } from '@tanstack/react-router';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Download, FileText } from 'lucide-react';
import { api } from '@/lib/api';
import { isAxiosError } from 'axios';
import Tree from 'react-d3-tree';
import BenchmarkNavigation from './BenchmarkNavigation';

// Types for query plan data
interface QueryPlan {
    id: number;
    description: string;
    created_at: string;
    rawQueryPlan: string;
    nodes: NodeEntity | NodeEntity[];
    fqe?: {
        id: number;
        availableFQE: {
            name: string;
        };
    };
    query?: {
        id: number;
        queryName: string;
    };
}

interface NodeEntity {
    id: number;
    keyword: string;
    description: string;
    parent?: NodeEntity;
    children?: NodeEntity[];
}

// D3 Tree node structure
interface D3TreeNode {
    name: string;
    __description?: string; // Custom property for tooltip, not rendered by react-d3-tree
    children?: D3TreeNode[];
}

interface Query {
    id: number;
    queryName: string;
    sql_query: string;
    description: string;
    benchmark?: { id: number };
}

interface BenchmarkQueryPlanProps {
    benchmarkId?: number;
}

// Convert NodeEntity to D3 Tree structure
const convertToD3TreeNode = (node: NodeEntity): D3TreeNode => {
    return {
        name: node.keyword || 'Unknown',
        // Store description in a custom property that won't be rendered as attributes
        __description: node.description || '',
        children: node.children?.map(child => convertToD3TreeNode(child))
    };
};

// Utility function to build tree structure from flat node list
const buildTreeStructure = (nodes: NodeEntity[]): NodeEntity[] => {
    const nodeMap = new Map<number, NodeEntity>();
    const rootNodes: NodeEntity[] = [];

    // First pass: create map of all nodes
    nodes.forEach(node => {
        nodeMap.set(node.id, { ...node, children: [] });
    });

    // Second pass: build parent-child relationships
    nodes.forEach(node => {
        const currentNode = nodeMap.get(node.id);
        if (currentNode) {
            if (node.parent) {
                const parentNode = nodeMap.get(node.parent.id);
                if (parentNode) {
                    parentNode.children = parentNode.children || [];
                    parentNode.children.push(currentNode);
                } else {
                    rootNodes.push(currentNode);
                }
            } else {
                rootNodes.push(currentNode);
            }
        }
    });

    return rootNodes;
};

// Download query plan as text file
const downloadQueryPlan = (queryPlan: QueryPlan, queryName: string) => {
    const content = `Query Plan for: ${queryName}\n` +
                   `FQE: ${queryPlan.fqe?.availableFQE.name || 'Unknown'}\n` +
                   `Generated: ${new Date(queryPlan.created_at).toLocaleString('en-GB')}\n` +
                   `\n--- Raw Query Plan ---\n\n` +
                   queryPlan.rawQueryPlan;
    
    const blob = new Blob([content], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `query-plan-${queryName}-${queryPlan.fqe?.availableFQE.name || 'unknown'}.txt`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
};

// Query Plan Tree Component using D3
const QueryPlanTreeVisualization: React.FC<{ 
    queryPlan: QueryPlan; 
    queryName: string; 
}> = ({ queryPlan, queryName }) => {
    const [treeData, setTreeData] = useState<D3TreeNode | null>(null);
    const [translate, setTranslate] = useState({ x: 400, y: 50 });
    const [zoom, setZoom] = useState(1);
    const [tooltip, setTooltip] = useState<{
        visible: boolean;
        x: number;
        y: number;
        content: string;
    }>({ visible: false, x: 0, y: 0, content: '' });

    // Calculate tree dimensions to fit all nodes
    const calculateTreeDimensions = (node: D3TreeNode, level = 0): { maxDepth: number; nodeCount: number } => {
        let maxDepth = level;
        let nodeCount = 1;
        
        if (node.children) {
            for (const child of node.children) {
                const childDimensions = calculateTreeDimensions(child, level + 1);
                maxDepth = Math.max(maxDepth, childDimensions.maxDepth);
                nodeCount += childDimensions.nodeCount;
            }
        }
        
        return { maxDepth, nodeCount };
    };

    useEffect(() => {
        if (!queryPlan.nodes) return;

        let rootNode: NodeEntity;
        
        if (Array.isArray(queryPlan.nodes)) {
            const rootNodes = buildTreeStructure(queryPlan.nodes);
            if (rootNodes.length > 0) {
                rootNode = rootNodes[0]; // Take first root node
            } else {
                return;
            }
        } else {
            rootNode = queryPlan.nodes;
        }

        const d3TreeData = convertToD3TreeNode(rootNode);
        
        // Calculate optimal zoom and positioning
        const { maxDepth, nodeCount } = calculateTreeDimensions(d3TreeData);
        const containerWidth = 800; // Approximate container width
        const containerHeight = 500; // Container height
        
        // Calculate required space
        const treeWidth = Math.max(nodeCount * 50, 200); // Minimum spacing between nodes
        const treeHeight = maxDepth * 100 + 100; // Vertical spacing
        
        // Calculate zoom to fit content
        const zoomX = containerWidth / treeWidth;
        const zoomY = containerHeight / treeHeight;
        const optimalZoom = Math.min(zoomX, zoomY, 1); // Don't zoom in beyond 100%
        
        // Center the tree
        const translateX = containerWidth / 2;
        const translateY = 50; // Small top margin
        
        setZoom(optimalZoom);
        setTranslate({ x: translateX, y: translateY });
        setTreeData(d3TreeData);
    }, [queryPlan.nodes]);

    if (!treeData) {
        return (
            <div className="text-center py-8 text-muted-foreground">
                <FileText className="w-12 h-12 mx-auto mb-2 opacity-50" />
                <p>No tree structure available</p>
            </div>
        );
    }

    return (
        <div className="border rounded-lg bg-white">
            <div className="p-4 border-b flex justify-between items-center">
                <div>
                    <h4 className="font-medium">
                        {queryPlan.fqe?.availableFQE.name || 'Unknown FQE'} - Query Plan
                    </h4>
                    <p className="text-sm text-muted-foreground">
                        Generated: {new Date(queryPlan.created_at).toLocaleDateString('en-GB')}
                    </p>
                </div>
                <Button
                    variant="outline"
                    size="sm"
                    onClick={() => downloadQueryPlan(queryPlan, queryName)}
                >
                    <Download className="w-4 h-4 mr-2" />
                    Download
                </Button>
            </div>
            <div style={{ width: '100%', height: '500px', position: 'relative' }}>
                <Tree
                    data={treeData}
                    orientation="vertical"
                    translate={translate}
                    zoom={zoom}
                    nodeSize={{ x: 200, y: 100 }}
                    separation={{ siblings: 1, nonSiblings: 2 }}
                    pathFunc="diagonal"
                    zoomable={true}
                    draggable={true}
                    textLayout={{
                        textAnchor: "middle",
                        x: 0,
                        y: 0,
                        transform: undefined
                    }}
                    styles={{
                        nodes: {
                            node: {
                                circle: {
                                    fill: '#3b82f6',
                                    stroke: '#1e40af',
                                    strokeWidth: 2,
                                    r: 20
                                },
                                name: {
                                    stroke: 'none',
                                    fill: 'white',
                                    fontSize: '11px',
                                    fontWeight: 'bold',
                                    fontFamily: 'Arial, sans-serif'
                                }
                            }
                        },
                        links: {
                            stroke: '#999',
                            strokeWidth: 2,
                            fill: 'none'
                        }
                    }}
                    onNodeMouseOver={(nodeData, event) => {
                        if (nodeData.data.__description) {
                            setTooltip({
                                visible: true,
                                x: event.clientX + 10,
                                y: event.clientY - 10,
                                content: String(nodeData.data.__description)
                            });
                        }
                    }}
                    onNodeMouseOut={() => {
                        setTooltip({ visible: false, x: 0, y: 0, content: '' });
                    }}
                />
                
                {/* Tooltip */}
                {tooltip.visible && (
                    <div
                        style={{
                            position: 'fixed',
                            left: tooltip.x,
                            top: tooltip.y,
                            backgroundColor: '#1f2937',
                            color: 'white',
                            padding: '8px 12px',
                            borderRadius: '6px',
                            fontSize: '12px',
                            maxWidth: '300px',
                            wordWrap: 'break-word',
                            boxShadow: '0 4px 6px rgba(0, 0, 0, 0.1)',
                            zIndex: 1000,
                            pointerEvents: 'none'
                        }}
                    >
                        {tooltip.content}
                    </div>
                )}
            </div>
        </div>
    );
};

// Group query plans by FQE
const QueryPlansByFQE: React.FC<{ 
    queryPlans: QueryPlan[]; 
    queryName: string; 
}> = ({ queryPlans, queryName }) => {

    // Group plans by FQE
    const plansByFQE = queryPlans.reduce((acc, plan) => {
        const fqeName = plan.fqe?.availableFQE?.name || 'Unknown';
        if (!acc[fqeName]) {
            acc[fqeName] = [];
        }
        acc[fqeName].push(plan);
        return acc;
    }, {} as Record<string, QueryPlan[]>);

    return (
        <div className="space-y-6">
            {Object.entries(plansByFQE).map(([fqeName, plans]) => (
                <div key={fqeName} className="space-y-4">
                    <h3 className="text-lg font-semibold border-b pb-2">
                        {fqeName} Query Plans
                    </h3>
                    {plans.map((plan, index) => (
                        <QueryPlanTreeVisualization
                            key={`${plan.id}-${index}`}
                            queryPlan={plan}
                            queryName={queryName}
                        />
                    ))}
                </div>
            ))}
        </div>
    );
};

export default function BenchmarkQueryPlan({ benchmarkId: propBenchmarkId }: BenchmarkQueryPlanProps = {}) {
    const params = useParams({ strict: false });
    const benchmarkId = propBenchmarkId || (params as any)?.benchmarkId;
    const [queries, setQueries] = useState<Query[]>([]);
    const [selectedQueryId, setSelectedQueryId] = useState<number | null>(null);
    const [queryPlans, setQueryPlans] = useState<QueryPlan[]>([]);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [hasAnyQueryPlans, setHasAnyQueryPlans] = useState<boolean>(false);

    // Fetch queries for this benchmark and check if any query plans exist
    useEffect(() => {
        const fetchQueries = async () => {
            try {
                const response = await api.get<Query[]>('/query/get/all');
                const benchmarkQueries = response.data.filter(q => q.benchmark?.id === benchmarkId);
                setQueries(benchmarkQueries);
            } catch (err) {
                console.error('Failed to fetch queries:', err);
                setError('Failed to load queries');
            }
        };

        const checkForAnyQueryPlans = async () => {
            try {
                const response = await api.get<QueryPlan[]>(`/queryplan/all/${benchmarkId}`);
                setHasAnyQueryPlans(response.data.length > 0);
            } catch (err) {
                // If 404 or other error, assume no query plans exist
                setHasAnyQueryPlans(false);
            }
        };

        fetchQueries();
        checkForAnyQueryPlans();
    }, [benchmarkId]);

    // Fetch query plans when a query is selected
    useEffect(() => {
        if (!selectedQueryId) {
            setQueryPlans([]);
            return;
        }

        const fetchQueryPlans = async () => {
            setLoading(true);
            setError(null);
            try {
                const response = await api.get<QueryPlan[]>(`/queryplan/all/${benchmarkId}`);
                
                // Filter plans for the selected query
                const plans = response.data.filter(plan => 
                    plan.query?.id === selectedQueryId || 
                    plan.description.includes(`Query ID: ${selectedQueryId}`)
                );
                
                setQueryPlans(plans);
            } catch (err) {
                console.error('Failed to fetch query plans:', err);
                if (isAxiosError(err) && err.response?.status === 404) {
                    setQueryPlans([]);
                    setError('No query plans found for this query');
                } else {
                    setError('Failed to load query plans');
                }
            } finally {
                setLoading(false);
            }
        };

        fetchQueryPlans();
    }, [selectedQueryId, benchmarkId]);

    return (
        <div className="space-y-6">
            <BenchmarkNavigation />

            {!hasAnyQueryPlans && (
                <div className="text-center py-8 space-y-4">
                    <h2 className="text-xl font-semibold mb-2">No Query Plans Available</h2>
                    <p className="text-muted-foreground">
                        There are no query plans for this benchmark yet.
                    </p>
                    <div className="text-sm text-muted-foreground space-y-2">
                        <p>To generate query plans:</p>
                        <ol className="list-decimal list-inside space-y-1">
                            <li>Go to the "Execution" tab</li>
                            <li>Start a benchmark execution on one or more FQEs</li>
                            <li>Wait for the execution to complete</li>
                            <li>Return here to view the query plans</li>
                        </ol>
                    </div>
                </div>
            )}

            {selectedQueryId && queryPlans.length === 0 && !loading && !error && (
                <div className="text-center py-8 space-y-4">
                    <h2 className="text-xl font-semibold mb-2">No Query Plans Available</h2>
                    <p className="text-muted-foreground">
                        There are no query plans for this query yet.
                    </p>
                    <div className="text-sm text-muted-foreground space-y-2">
                        <p>To generate query plans:</p>
                        <ol className="list-decimal list-inside space-y-1">
                            <li>Go to the "Execution" tab</li>
                            <li>Run a benchmark with this query</li>
                            <li>Wait for the execution to complete</li>
                            <li>Return here to view the query plans</li>
                        </ol>
                    </div>
                </div>
            )}

            {queries.length > 0 && hasAnyQueryPlans && (
                <>
                    <div className="mb-6">
                        <h1 className="text-2xl font-bold">Query Plan Comparison</h1>
                        <p className="text-muted-foreground">
                            View and compare execution plans for benchmark queries
                        </p>
                    </div>

                    {/* Query Selection */}
                    <Card>
                        <CardHeader>
                            <CardTitle>Select Query</CardTitle>
                        </CardHeader>
                        <CardContent>
                            <div className="space-y-4">
                                <Select
                                    value={selectedQueryId?.toString() || ""}
                                    onValueChange={(value) => setSelectedQueryId(Number(value))}
                                >
                                    <SelectTrigger className="w-full">
                                        <SelectValue placeholder="Choose a query to view its execution plan" />
                                    </SelectTrigger>
                                    <SelectContent>
                                        {queries.map((query) => (
                                            <SelectItem key={query.id} value={query.id.toString()}>
                                                {query.queryName}
                                            </SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>

                                {selectedQueryId && (
                                    <div className="text-sm text-muted-foreground">
                                        <p><strong>Description:</strong> {queries.find(q => q.id === selectedQueryId)?.description || 'No description'}</p>
                                    </div>
                                )}
                            </div>
                        </CardContent>
                    </Card>

                    {/* Query Plan Display */}
                    {selectedQueryId && queryPlans.length > 0 && (
                        <Card>
                            <CardHeader>
                                <CardTitle>Query Plan Trees by FQE</CardTitle>
                            </CardHeader>
                            <CardContent>
                                {loading ? (
                                    <div className="text-center py-8">
                                        <p>Loading query plans...</p>
                                    </div>
                                ) : error ? (
                                    <div className="text-center py-8 text-red-600">
                                        <p>{error}</p>
                                    </div>
                                ) : (
                                    <QueryPlansByFQE 
                                        queryPlans={queryPlans} 
                                        queryName={queries.find(q => q.id === selectedQueryId)?.queryName || 'Unknown Query'}
                                    />
                                )}
                            </CardContent>
                        </Card>
                    )}
                </>
            )}
        </div>
    );
}
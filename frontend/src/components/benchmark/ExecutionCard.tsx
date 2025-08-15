import React, { useState, useEffect, useRef } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Play, Square, Eye } from 'lucide-react';
import { api } from '@/lib/api';
import type { Fqe } from '@/store/fqeStore';

interface ExecutionCardProps {
    benchmarkId: number;
    fqe: Fqe;
}

const ExecutionCard: React.FC<ExecutionCardProps> = ({ benchmarkId, fqe }) => {
    const [isRunning, setIsRunning] = useState(false);
    const [progress, setProgress] = useState(0);
    const [logs, setLogs] = useState<string[]>([]);
    const [logsKey, setLogsKey] = useState(0); // Force re-renders
    const [subprocessId, setSubprocessId] = useState<string | null>(null);
    const [error, setError] = useState<string | null>(null);
    const logContainerRef = useRef<HTMLDivElement>(null);
    const progressEventSourceRef = useRef<EventSource | null>(null);
    const logEventSourceRef = useRef<EventSource | null>(null);
    const logsBufferRef = useRef<string[]>([]);


    // Auto-scroll logs to bottom
    useEffect(() => {
        if (logContainerRef.current) {
            logContainerRef.current.scrollTop = logContainerRef.current.scrollHeight;
        }
    }, [logs]);

    // Check for existing running benchmark on mount and when FQE changes
    useEffect(() => {
        const initializeComponent = async () => {
            // Close existing event sources to prevent leaks
            if (progressEventSourceRef.current) {
                progressEventSourceRef.current.close();
                progressEventSourceRef.current = null;
            }
            if (logEventSourceRef.current) {
                logEventSourceRef.current.close();
                logEventSourceRef.current = null;
            }
            
            // Always reset to clean state first - like a page refresh
            setIsRunning(false);
            setProgress(0);
            setLogs([]);
            setLogsKey(0);
            setSubprocessId(null);
            setError(null);
            logsBufferRef.current = [];
            
            // Always check for existing benchmarks, regardless of localStorage
            await checkExistingBenchmark();
        };
        
        initializeComponent();
    }, [benchmarkId, fqe.id]);

    // Clean up event sources on unmount (but don't stop the benchmark)
    useEffect(() => {
        return () => {
            // Close event sources to prevent memory leaks
            if (progressEventSourceRef.current) {
                progressEventSourceRef.current.close();
            }
            if (logEventSourceRef.current) {
                logEventSourceRef.current.close();
            }
            // Note: We don't call stopBenchmark() here to allow benchmarks to continue
            // when the user navigates away from the execution page
        };
    }, []);


    const checkExistingBenchmark = async () => {
        try {
            // First, check if there's any subprocess for this benchmark
            const response = await api.get(`/availble_streams/${benchmarkId}`);
            const existingSubprocessId = response.data;
            
            // Check if the response is a subprocess ID (not an error message)
            if (existingSubprocessId && !existingSubprocessId.startsWith('No subprocess found')) {
                // Get subprocess status to check if it actually exists and is running
                try {
                    const statusResponse = await api.get(`/subprocess/${existingSubprocessId}/status`);
                    
                    if (statusResponse.data.exists) {
                        // Check if it belongs to our FQE
                        const belongsToUs = await checkIfSubprocessBelongsToThisFqe(existingSubprocessId);
                        
                        if (belongsToUs) {
                            setSubprocessId(existingSubprocessId);
                            
                            // Set state based on backend status
                            const currentProgress = statusResponse.data.progress || 0;
                            setProgress(currentProgress);
                            
                            // Only set running if progress is less than 100%
                            if (currentProgress < 100) {
                                setIsRunning(true);
                                // Connect to streams to get live updates
                                connectToExistingStreams(existingSubprocessId);
                            } else {
                                setIsRunning(false);
                                // Clean up completed benchmark
                                localStorage.removeItem(`subprocess_${existingSubprocessId}`);
                            }
                        }
                    } else {
                        // Clean up stale localStorage entries
                        localStorage.removeItem(`subprocess_${existingSubprocessId}`);
                    }
                } catch (statusErr) {
                    // Subprocess might be dead, clean up
                    localStorage.removeItem(`subprocess_${existingSubprocessId}`);
                }
            }
        } catch (err) {
            // No existing benchmark running, this is normal
        }
    };

    const checkIfSubprocessBelongsToThisFqe = async (subprocessId: string): Promise<boolean> => {
        // Check localStorage first
        const storedKey = `subprocess_${subprocessId}`;
        const storedFqeId = localStorage.getItem(storedKey);
        
        // If we have a stored FQE ID and it matches this FQE, it's definitely ours
        if (storedFqeId === fqe.id.toString()) {
            return true;
        }
        
        // If no stored info, assume it could be ours and store the association
        if (!storedFqeId) {
            localStorage.setItem(storedKey, fqe.id.toString());
            return true;
        }
        
        return false;
    };

    const initializeStateFromBackend = async (subprocessId: string) => {
        try {
            const response = await api.get(`/subprocess/${subprocessId}/status`);
            if (response.data.exists) {
                setProgress(response.data.progress || 0);
                // Don't reset logs here - let the stream populate them immediately
            }
        } catch (err) {
            console.error('Failed to get subprocess status:', err);
        }
    };

    const connectToExistingStreams = (id: string) => {
        // Make sure we close any existing connections first
        if (progressEventSourceRef.current) {
            progressEventSourceRef.current.close();
            progressEventSourceRef.current = null;
        }
        if (logEventSourceRef.current) {
            logEventSourceRef.current.close();
            logEventSourceRef.current = null;
        }
        
        // Setup progress stream
        const progressEventSource = new EventSource(`/api/stream/${id}/status`);
        progressEventSourceRef.current = progressEventSource;
        
        progressEventSource.onmessage = (event) => {
            const progressValue = parseFloat(event.data);
            setProgress(progressValue);
            
            if (progressValue >= 100) {
                setIsRunning(false);
                progressEventSource.close();
                progressEventSourceRef.current = null;
                if (logEventSourceRef.current) {
                    logEventSourceRef.current.close();
                    logEventSourceRef.current = null;
                }
                localStorage.removeItem(`subprocess_${id}`);
            }
        };

        progressEventSource.onerror = () => {
            progressEventSource.close();
            progressEventSourceRef.current = null;
        };

        // Setup log stream
        const logEventSource = new EventSource(`/api/stream/${id}`);
        logEventSourceRef.current = logEventSource;
        
        logEventSource.onmessage = (event) => {
            const logData = event.data;
            
            // Filter out control messages that contain progress updates
            if (!logData.includes('<Ctrl>') && !logData.includes('</Ctrl>')) {
                // Add to buffer
                logsBufferRef.current.push(logData);
                
                // Update state with current buffer
                const newLogs = [...logsBufferRef.current];
                setLogs(newLogs);
                setLogsKey(k => k + 1);
            }
        };

        logEventSource.onerror = () => {
            // Don't close immediately, let it try to reconnect
            setTimeout(() => {
                if (logEventSource.readyState === EventSource.CLOSED) {
                    logEventSourceRef.current = null;
                }
            }, 1000);
        };
    };

    const startBenchmark = async () => {
        try {
            setError(null);
            setIsRunning(true);
            setProgress(0);
            setLogs([]);

            // Start the benchmark
            const response = await api.post(`/start-benchmark/${benchmarkId}/fqe/${fqe.id}`);
            const id = response.data;
            setSubprocessId(id);

            // Store FQE ID in localStorage to track which FQE started this subprocess
            localStorage.setItem(`subprocess_${id}`, fqe.id.toString());

            // Connect to streams for the new benchmark
            connectToExistingStreams(id);

        } catch (err: any) {
            setError(err.response?.data?.message || 'Failed to start benchmark');
            setIsRunning(false);
        }
    };

    const stopBenchmark = async () => {
        if (!subprocessId) return;

        try {
            await api.delete(`/kill-subprocess/${subprocessId}`);
        } catch (err) {
            console.error('Failed to stop benchmark:', err);
        } finally {
            // Clean up localStorage entry to prevent cross-contamination
            localStorage.removeItem(`subprocess_${subprocessId}`);
            
            // Clean up event sources
            if (progressEventSourceRef.current) {
                progressEventSourceRef.current.close();
                progressEventSourceRef.current = null;
            }
            if (logEventSourceRef.current) {
                logEventSourceRef.current.close();
                logEventSourceRef.current = null;
            }
            
            setIsRunning(false);
            setSubprocessId(null);
            setProgress(0);
        }
    };

    return (
        <Card className="w-full">
            <CardHeader>
                <CardTitle className="flex items-center justify-between">
                    <span className="truncate">{fqe.availableFQE.name}</span>
                    <span className={`px-2 py-1 rounded text-xs font-medium ${
                        isRunning 
                            ? 'bg-green-100 text-green-800 border border-green-200' 
                            : 'bg-gray-100 text-gray-600 border border-gray-200'
                    }`}>
                        {isRunning ? "Running" : "Ready"}
                    </span>
                </CardTitle>
                <div className="text-sm text-muted-foreground space-y-1">
                    <p><strong>URL:</strong> {fqe.url}</p>
                    <p><strong>User:</strong> {fqe.username}</p>
                    <p><strong>Docker Engines:</strong> {fqe.dockerEngineCount || 0}</p>
                </div>
            </CardHeader>
            <CardContent className="space-y-4">
                {error && (
                    <div className="text-red-500 text-sm border border-red-200 rounded p-2 bg-red-50">
                        {error}
                    </div>
                )}
                
                {isRunning && (
                    <div className="space-y-2">
                        <div className="flex justify-between text-sm">
                            <span>Progress</span>
                            <span>{progress.toFixed(1)}%</span>
                        </div>
                        <Progress value={progress} className="w-full" />
                    </div>
                )}

                <div className="flex gap-2">
                    <Button
                        onClick={startBenchmark}
                        disabled={isRunning}
                        size="sm"
                        className="flex-1"
                    >
                        <Play className="w-4 h-4 mr-2" />
                        Start
                    </Button>
                    
                    {isRunning && (
                        <Button
                            onClick={stopBenchmark}
                            variant="destructive"
                            size="sm"
                            className="flex-1"
                        >
                            <Square className="w-4 h-4 mr-2" />
                            Stop
                        </Button>
                    )}

                    <Dialog>
                        <DialogTrigger asChild>
                            <Button variant="outline" size="sm" disabled={logs.length === 0}>
                                <Eye className="w-4 h-4 mr-2" />
                                Logs
                            </Button>
                        </DialogTrigger>
                            <DialogContent className="sm:max-w-[80vw] sm:max-h-[80vh]">
                                <DialogHeader>
                                    <DialogTitle>Execution Logs</DialogTitle>
                                    <DialogDescription>
                                        Real-time logs for {fqe.availableFQE.name}
                                    </DialogDescription>
                                </DialogHeader>
                                <div 
                                    key={`logs-${logsKey}`}
                                    ref={logContainerRef}
                                    className="max-h-[60vh] overflow-auto bg-black text-green-400 font-mono text-sm p-4 rounded border"
                                >
                                    {logs.map((log, index) => (
                                        <div key={`log-${logsKey}-${index}`} className="whitespace-pre-wrap mb-1">
                                            {log}
                                        </div>
                                    ))}
                                    {logs.length === 0 && (
                                        <div className="text-gray-500">No logs yet...</div>
                                    )}
                                </div>
                            </DialogContent>
                        </Dialog>
                </div>
            </CardContent>
        </Card>
    );
};

export default ExecutionCard;
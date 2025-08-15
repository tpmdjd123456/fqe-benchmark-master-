import React, { useState, useEffect, useCallback } from "react";
import { useTheme } from "@/components/theme-provider";
import { api } from "@/lib/api";
import { isAxiosError } from 'axios';
import { Plus, Edit, Trash2, Server, Settings, Upload, Wand2 } from "lucide-react";
import { toast } from "sonner";

import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogHeader,
    DialogTitle,
    DialogTrigger,
} from "@/components/ui/dialog"
import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from "@/components/ui/card";
import {
    Accordion,
    AccordionContent,
    AccordionItem,
    AccordionTrigger,
} from "@/components/ui/accordion";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import type { Query } from "@/store/queryStore";
import type { Fqe } from "@/store/fqeStore";
import CodeMirror from '@uiw/react-codemirror';
import { sql } from '@codemirror/lang-sql';
import { format } from 'sql-formatter';
import { githubLight, githubDark } from '@uiw/codemirror-theme-github';

type BenchmarkConfigProps = {
    id: number;
};

// Available FQE type
interface AvailableFQE {
    name: string;
    description?: string;
}

// Docker Engine type
interface DockerEngine {
    id: number;
    nodeName: string;
    mode: string;
    username: string;
    password: string;
    url: string;
    tls: boolean;
    containerNames: string[];
}

const BenchmarkConfig: React.FC<BenchmarkConfigProps> = ({ id }) => {
    const [fqes, setFqes] = useState<Fqe[]>([]);
    const [fqeLoading, setFqeLoading] = useState(false);
    const [queries, setQueries] = useState<Query[]>([]);
    const [queriesLoading, setQueriesLoading] = useState(false);
    const [availableFQEs, setAvailableFQEs] = useState<AvailableFQE[]>([]);

    // Fetch FQEs, queries, and available FQEs for this benchmark
    useEffect(() => {
        // Fetch FQEs directly
        const fetchFqes = async () => {
            setFqeLoading(true);
            try {
                const res = await api.get<Fqe[]>(`/fqe/benchmark/${id}`);
                setFqes(res.data || []);
            } catch (error) {
                console.error('Failed to fetch FQEs:', error);
                toast.error('Failed to fetch FQEs');
            } finally {
                setFqeLoading(false);
            }
        };
        
        // Fetch queries for this benchmark
        const fetchQueries = async () => {
            setQueriesLoading(true);
            try {
                const res = await api.get<Query[]>('/query/get/all');
                // Filter queries that belong to this benchmark
                const benchmarkQueries = res.data.filter(q => q.benchmark.id === id);
                setQueries(benchmarkQueries);
            } catch (error) {
                console.error('Failed to fetch queries:', error);
            } finally {
                setQueriesLoading(false);
            }
        };
        
        // Fetch available FQEs for the dropdown
        const fetchAvailableFQEs = async () => {
            try {
                const res = await api.get<AvailableFQE[]>('/availablefqe/get/all');
                setAvailableFQEs(res.data);
            } catch (error) {
                console.error('Failed to fetch available FQEs:', error);
            }
        };
        
        fetchFqes();
        fetchQueries();
        fetchAvailableFQEs();
    }, [id]);

    const refreshQueries = useCallback(async () => {
        setQueriesLoading(true);
        try {
            const res = await api.get<Query[]>('/query/get/all');
            const benchmarkQueries = res.data.filter(q => q.benchmark.id === id);
            setQueries(benchmarkQueries);
        } catch (error) {
            console.error('Failed to fetch queries:', error);
            toast.error('Failed to refresh queries');
        } finally {
            setQueriesLoading(false);
        }
    }, [id]);

    const refreshFqes = useCallback(async () => {
        setFqeLoading(true);
        try {
            const res = await api.get<Fqe[]>(`/fqe/benchmark/${id}`);
            setFqes(res.data || []);
        } catch (error) {
            console.error('Failed to fetch FQEs:', error);
            toast.error('Failed to fetch FQEs');
        } finally {
            setFqeLoading(false);
        }
    }, [id]);

    const handleDeleteFqe = useCallback(async (fqeId: number) => {
        if (!confirm('Are you sure you want to delete this FQE setup?')) return;
        
        try {
            await api.delete(`/fqe/${fqeId}`);
            // Remove from local state
            setFqes(prev => prev.filter(f => f.id !== fqeId));
            toast.success('FQE setup deleted successfully');
        } catch (error) {
            console.error('Failed to delete FQE:', error);
            toast.error('Failed to delete FQE setup');
        }
    }, []);

    const handleDeleteQuery = useCallback(async (queryId: number) => {
        if (!confirm('Are you sure you want to delete this query?')) return;
        
        try {
            await api.delete(`/query/delete/${queryId}`);
            await refreshQueries();
            toast.success('Query deleted successfully');
        } catch (error) {
            console.error('Failed to delete query:', error);
            toast.error('Failed to delete query');
        }
    }, [refreshQueries]);

    if (fqeLoading || queriesLoading) {
        return <div>Loading benchmark data...</div>;
    }


    return (
        <div className="space-y-6">
            <div className="mb-6">
                <h1 className="text-2xl font-bold">Benchmark Configuration</h1>
                <p className="text-muted-foreground">
                    Configure FQE setups and queries for this benchmark
                </p>
            </div>

            <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
                {/* FQE Setups Card */}
                <Card>
                    <CardHeader>
                        <div className="flex items-center justify-between">
                            <div>
                                <CardTitle>FQE Setups</CardTitle>
                                <CardDescription>Federated Query Engines configured for this benchmark</CardDescription>
                            </div>
                            <SimpleCreateFqeDialog 
                                benchmarkId={id} 
                                availableFQEs={availableFQEs}
                                onSuccess={refreshFqes}
                            />
                        </div>
                    </CardHeader>
                    <CardContent>
                        {fqes.length === 0 ? (
                            <div className="text-center py-8 text-muted-foreground">
                                <p>No FQE setups configured yet.</p>
                                <p className="text-sm">Click the + button to add your first FQE setup.</p>
                            </div>
                        ) : (
                            <div className="space-y-4">
                                <div className="flex items-center justify-between">
                                    <p className="text-sm text-muted-foreground">
                                        {fqes.length} FQE setup{fqes.length !== 1 ? 's' : ''} configured
                                    </p>
                                    <FqeViewAllDialog fqes={fqes} />
                                </div>
                                <div className="grid gap-3">
                                    {fqes.slice(0, 3).map(fqe => (
                                        <FqeDisplayCard 
                                            key={fqe.id} 
                                            fqe={fqe} 
                                            onDelete={handleDeleteFqe}
                                            availableFQEs={availableFQEs}
                                            onEdit={refreshFqes}
                                        />
                                    ))}
                                    {fqes.length > 3 && (
                                        <div className="text-center py-2 text-sm text-muted-foreground">
                                            And {fqes.length - 3} more...
                                        </div>
                                    )}
                                </div>
                            </div>
                        )}
                    </CardContent>
                </Card>

                {/* Queries Card */}
                <Card>
                    <CardHeader>
                        <div className="flex items-center justify-between">
                            <div>
                                <CardTitle>Queries</CardTitle>
                                <CardDescription>SQL queries associated with this benchmark</CardDescription>
                            </div>
                            <div className="flex gap-2">
                                <BulkUploadQueryDialog 
                                    benchmarkId={id}
                                    onSuccess={refreshQueries}
                                />
                                <CreateQueryDialog 
                                    benchmarkId={id}
                                    onSuccess={refreshQueries}
                                />
                            </div>
                        </div>
                    </CardHeader>
                    <CardContent>
                        {queries.length === 0 ? (
                            <div className="text-center py-8 text-muted-foreground">
                                <p>No queries configured yet.</p>
                                <p className="text-sm">Click the + button to add your first query.</p>
                            </div>
                        ) : (
                            <div className="max-h-96 overflow-y-auto pr-2">
                                <Accordion type="single" collapsible className="w-full">
                                    {queries.map(query => (
                                        <AccordionItem key={query.id} value={`item-${query.id}`}>
                                            <AccordionTrigger>{query.queryName}</AccordionTrigger>
                                            <AccordionContent>
                                                <QueryDetails 
                                                    query={query} 
                                                    onDelete={() => handleDeleteQuery(query.id)}
                                                    onEdit={refreshQueries}
                                                />
                                            </AccordionContent>
                                        </AccordionItem>
                                    ))}
                                </Accordion>
                            </div>
                        )}
                    </CardContent>
                </Card>
            </div>
        </div>
    );
};


// Create Query Dialog Component
const CreateQueryDialog: React.FC<{
    benchmarkId: number;
    onSuccess: () => void;
}> = ({ benchmarkId, onSuccess }) => {
    const [open, setOpen] = useState(false);
    const [loading, setLoading] = useState(false);
    const [formData, setFormData] = useState({
        queryName: '',
        sqlQuery: '',
        description: ''
    });
    const { theme } = useTheme();

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!formData.queryName || !formData.sqlQuery) {
            toast.error('Please fill in query name and SQL query');
            return;
        }

        setLoading(true);
        try {
            await api.post('/query/create', {
                queryName: formData.queryName,
                sqlQuery: formData.sqlQuery,
                description: formData.description,
                benchmarkId
            });
            
            setFormData({ queryName: '', sqlQuery: '', description: '' });
            setOpen(false);
            onSuccess();
            toast.success('Query created successfully');
        } catch (error) {
            console.error('Failed to create query:', error);
            toast.error(isAxiosError(error) ? error.response?.data?.message || error.message : 'Failed to create query');
        } finally {
            setLoading(false);
        }
    };

    const handleFormatQuery = () => {
        if (!formData.sqlQuery.trim()) {
            toast.error('No SQL query to format');
            return;
        }

        try {
            const formatted = format(formData.sqlQuery, { language: 'postgresql' });
            setFormData(prev => ({ ...prev, sqlQuery: formatted }));
            toast.success('SQL query formatted successfully');
        } catch (error: any) {
            console.error('Failed to format SQL query:', error);
            toast.error('Failed to format SQL query: ' + error.message);
        }
    };

    return (
        <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
                <Button size="sm">
                    <Plus className="w-4 h-4 mr-2" />
                    Add Query
                </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-[80vw] sm:max-h-[90vh] flex flex-col">
                <DialogHeader>
                    <DialogTitle>Create Query</DialogTitle>
                    <DialogDescription>
                        Add a new SQL query for this benchmark.
                    </DialogDescription>
                </DialogHeader>
                <form onSubmit={handleSubmit} className="flex flex-col flex-1 min-h-0">
                    <div className="flex-1 overflow-y-auto space-y-4 pr-2">
                    <div className="space-y-2">
                        <Label htmlFor="queryName">Query Name</Label>
                        <Input
                            id="queryName"
                            value={formData.queryName}
                            onChange={(e) => setFormData(prev => ({ ...prev, queryName: e.target.value }))}
                            placeholder="Enter query name"
                        />
                    </div>
                    
                    <div className="space-y-2">
                        <Label htmlFor="description">Description (Optional)</Label>
                        <Textarea
                            id="description"
                            value={formData.description}
                            onChange={(e) => setFormData(prev => ({ ...prev, description: e.target.value }))}
                            placeholder="Enter query description"
                            rows={3}
                        />
                    </div>
                    <div className="space-y-2">
                        <div className="flex justify-between items-center">
                            <Label htmlFor="sqlQuery">SQL Query</Label>
                            <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                onClick={handleFormatQuery}
                            >
                                <Wand2 className="w-4 h-4 mr-2" />
                                Format
                            </Button>
                        </div>
                        <div className="border rounded-md overflow-hidden">
                            <CodeMirror
                                value={formData.sqlQuery}
                                height="300px"
                                extensions={[sql()]}
                                onChange={(value) => setFormData(prev => ({ ...prev, sqlQuery: value }))}
                                theme={theme === 'dark' ? githubDark : githubLight}
                                placeholder="Enter your SQL query here..."
                                basicSetup={{
                                    lineNumbers: true,
                                    foldGutter: true,
                                    autocompletion: true,
                                    searchKeymap: true,
                                    history: true,
                                    highlightActiveLine: true,
                                    highlightActiveLineGutter: true,
                                }}
                            />
                        </div>
                    </div>
                    </div>
                    <div className="flex justify-end gap-2 pt-4 border-t">
                        <Button type="button" variant="outline" onClick={() => setOpen(false)}>
                            Cancel
                        </Button>
                        <Button type="submit" disabled={loading}>
                            {loading ? 'Creating...' : 'Create Query'}
                        </Button>
                    </div>
                </form>
            </DialogContent>
        </Dialog>
    );
};

// Bulk Upload Query Dialog Component
const BulkUploadQueryDialog: React.FC<{
    benchmarkId: number;
    onSuccess: () => void;
}> = ({ benchmarkId, onSuccess }) => {
    const [open, setOpen] = useState(false);
    const [loading, setLoading] = useState(false);
    const [dragActive, setDragActive] = useState(false);
    const [selectedFiles, setSelectedFiles] = useState<FileList | null>(null);
    const [uploadResults, setUploadResults] = useState<{
        success: string[];
        failed: Array<{filename: string, error: string}>;
    } | null>(null);

    const handleDrag = (e: React.DragEvent) => {
        e.preventDefault();
        e.stopPropagation();
        if (e.type === "dragenter" || e.type === "dragover") {
            setDragActive(true);
        } else if (e.type === "dragleave") {
            setDragActive(false);
        }
    };

    const handleDrop = (e: React.DragEvent) => {
        e.preventDefault();
        e.stopPropagation();
        setDragActive(false);
        
        if (e.dataTransfer.files) {
            setSelectedFiles(e.dataTransfer.files);
        }
    };

    const handleFileInput = (e: React.ChangeEvent<HTMLInputElement>) => {
        if (e.target.files) {
            setSelectedFiles(e.target.files);
        }
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!selectedFiles || selectedFiles.length === 0) {
            toast.error('Please select at least one file');
            return;
        }

        setLoading(true);
        const results = { success: [], failed: [] };

        try {
            // Process each file
            for (let i = 0; i < selectedFiles.length; i++) {
                const file = selectedFiles[i];
                try {
                    const content = await file.text();
                    const queryName = file.name.replace(/\.(sql|txt)$/i, '');
                    
                    await api.post('/query/create', {
                        queryName,
                        sqlQuery: content,
                        description: '',
                        benchmarkId
                    });
                    
                    results.success.push(file.name);
                } catch (error: any) {
                    results.failed.push({
                        filename: file.name,
                        error: error.response?.data?.message || error.message || 'Unknown error'
                    });
                }
            }

            setUploadResults(results);
            
            if (results.success.length > 0) {
                onSuccess();
                toast.success(`Successfully uploaded ${results.success.length} queries`);
            }
            
            if (results.failed.length > 0) {
                toast.error(`Failed to upload ${results.failed.length} queries`);
            }
            
        } catch (error) {
            toast.error('Failed to process files');
        } finally {
            setLoading(false);
        }
    };

    const resetDialog = () => {
        setSelectedFiles(null);
        setUploadResults(null);
        setDragActive(false);
    };

    const handleOpenChange = (newOpen: boolean) => {
        setOpen(newOpen);
        if (!newOpen) {
            resetDialog();
        }
    };

    return (
        <Dialog open={open} onOpenChange={handleOpenChange}>
            <DialogTrigger asChild>
                <Button size="sm" variant="outline">
                    <Upload className="w-4 h-4 mr-2" />
                    Bulk Upload
                </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-[600px]">
                <DialogHeader>
                    <DialogTitle>Bulk Upload Queries</DialogTitle>
                    <DialogDescription>
                        Upload multiple SQL files at once. File names will be used as query names.
                    </DialogDescription>
                </DialogHeader>
                
                {!uploadResults ? (
                    <form onSubmit={handleSubmit} className="space-y-4">
                        {/* File Drop Zone */}
                        <div className="space-y-2">
                            <Label>Select SQL Files</Label>
                            <div
                                className={`border-2 border-dashed rounded-lg p-8 text-center transition-colors cursor-pointer ${
                                    dragActive 
                                        ? 'border-primary bg-primary/5' 
                                        : 'border-gray-300 hover:border-gray-400'
                                }`}
                                onDragEnter={handleDrag}
                                onDragLeave={handleDrag}
                                onDragOver={handleDrag}
                                onDrop={handleDrop}
                                onClick={() => document.getElementById('bulk-file-upload')?.click()}
                            >
                                <div className="space-y-3">
                                    <Upload className="w-12 h-12 mx-auto text-muted-foreground" />
                                    <div className="text-lg font-medium">
                                        Drop SQL files here, or click to browse
                                    </div>
                                    <div className="text-sm text-muted-foreground">
                                        Select multiple .sql or .txt files
                                    </div>
                                    <div className="text-xs text-muted-foreground">
                                        File names will be used as query names, content as SQL queries
                                    </div>
                                </div>
                            </div>
                            <input
                                id="bulk-file-upload"
                                type="file"
                                accept=".sql,.txt"
                                multiple
                                onChange={handleFileInput}
                                className="hidden"
                            />
                        </div>

                        {/* Selected Files Preview */}
                        {selectedFiles && selectedFiles.length > 0 && (
                            <div className="space-y-2">
                                <Label>Selected Files ({selectedFiles.length})</Label>
                                <div className="max-h-32 overflow-y-auto border rounded-md p-2 space-y-1">
                                    {Array.from(selectedFiles).map((file, index) => (
                                        <div key={index} className="text-sm py-1 px-2 bg-gray-50 rounded text-gray-700">
                                            {file.name} ({(file.size / 1024).toFixed(1)} KB)
                                        </div>
                                    ))}
                                </div>
                            </div>
                        )}

                        {/* Submit Button */}
                        <div className="flex justify-end gap-2">
                            <Button type="button" variant="outline" onClick={() => setOpen(false)}>
                                Cancel
                            </Button>
                            <Button 
                                type="submit" 
                                disabled={loading || !selectedFiles || selectedFiles.length === 0}
                            >
                                {loading ? 'Uploading...' : `Upload ${selectedFiles?.length || 0} Files`}
                            </Button>
                        </div>
                    </form>
                ) : (
                    /* Upload Results */
                    <div className="space-y-4">
                        <div className="space-y-3">
                            {uploadResults.success.length > 0 && (
                                <div className="space-y-2">
                                    <h4 className="font-medium text-green-700 flex items-center gap-2">
                                        ✓ Successfully Uploaded ({uploadResults.success.length})
                                    </h4>
                                    <div className="text-sm space-y-1">
                                        {uploadResults.success.map((filename, index) => (
                                            <div key={index} className="text-green-600">• {filename}</div>
                                        ))}
                                    </div>
                                </div>
                            )}
                            
                            {uploadResults.failed.length > 0 && (
                                <div className="space-y-2">
                                    <h4 className="font-medium text-red-700 flex items-center gap-2">
                                        ✗ Failed to Upload ({uploadResults.failed.length})
                                    </h4>
                                    <div className="text-sm space-y-1">
                                        {uploadResults.failed.map((failure, index) => (
                                            <div key={index} className="text-red-600">
                                                • {failure.filename}: {failure.error}
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            )}
                        </div>
                        
                        <div className="flex justify-end gap-2">
                            <Button variant="outline" onClick={() => setOpen(false)}>
                                Close
                            </Button>
                            <Button onClick={resetDialog}>
                                Upload More Files
                            </Button>
                        </div>
                    </div>
                )}
            </DialogContent>
        </Dialog>
    );
};

// Edit Query Dialog Component
const EditQueryDialog: React.FC<{
    query: Query;
    onSuccess: () => void;
}> = ({ query, onSuccess }) => {
    const [open, setOpen] = useState(false);
    const [loading, setLoading] = useState(false);
    const [formData, setFormData] = useState({
        queryName: '',
        sqlQuery: '',
        description: ''
    });
    const { theme } = useTheme();

    // Initialize form data when dialog opens
    useEffect(() => {
        if (open) {
            setFormData({
                queryName: query.queryName,
                sqlQuery: query.sql_query,
                description: query.description
            });
        }
    }, [open, query]);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!formData.queryName || !formData.sqlQuery) {
            toast.error('Please fill in query name and SQL query');
            return;
        }

        setLoading(true);
        try {
            await api.put(`/query/update/${query.id}`, {
                queryName: formData.queryName,
                sqlQuery: formData.sqlQuery,
                description: formData.description,
                benchmarkId: query.benchmark.id
            });
            
            setOpen(false);
            onSuccess();
            toast.success('Query updated successfully');
        } catch (error) {
            console.error('Failed to update query:', error);
            toast.error(isAxiosError(error) ? error.response?.data?.message || error.message : 'Failed to update query');
        } finally {
            setLoading(false);
        }
    };

    const handleFormatQuery = () => {
        if (!formData.sqlQuery.trim()) {
            toast.error('No SQL query to format');
            return;
        }

        try {
            const formatted = format(formData.sqlQuery, { language: 'postgresql' });
            setFormData(prev => ({ ...prev, sqlQuery: formatted }));
            toast.success('SQL query formatted successfully');
        } catch (error: any) {
            console.error('Failed to format SQL query:', error);
            toast.error('Failed to format SQL query: ' + error.message);
        }
    };

    return (
        <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
                <Button variant="outline" size="sm">
                    <Edit className="w-4 h-4 mr-2" />
                    Edit
                </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-[80vw] sm:max-h-[90vh] flex flex-col">
                <DialogHeader>
                    <DialogTitle>Edit Query</DialogTitle>
                    <DialogDescription>
                        Update the SQL query "{query.queryName}".
                    </DialogDescription>
                </DialogHeader>
                <form onSubmit={handleSubmit} className="flex flex-col flex-1 min-h-0">
                    <div className="flex-1 overflow-y-auto space-y-4 pr-2">
                    <div className="space-y-2">
                        <Label htmlFor="edit-queryName">Query Name</Label>
                        <Input
                            id="edit-queryName"
                            value={formData.queryName}
                            onChange={(e) => setFormData(prev => ({ ...prev, queryName: e.target.value }))}
                            placeholder="Enter query name"
                        />
                    </div>
                    
                    <div className="space-y-2">
                        <Label htmlFor="edit-description">Description (Optional)</Label>
                        <Textarea
                            id="edit-description"
                            value={formData.description}
                            onChange={(e) => setFormData(prev => ({ ...prev, description: e.target.value }))}
                            placeholder="Enter query description"
                            rows={3}
                        />
                    </div>
                    <div className="space-y-2">
                        <div className="flex justify-between items-center">
                            <Label htmlFor="edit-sqlQuery">SQL Query</Label>
                            <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                onClick={handleFormatQuery}
                            >
                                <Wand2 className="w-4 h-4 mr-2" />
                                Format
                            </Button>
                        </div>
                        <div className="border rounded-md overflow-hidden">
                            <CodeMirror
                                value={formData.sqlQuery}
                                height="300px"
                                extensions={[sql()]}
                                onChange={(value) => setFormData(prev => ({ ...prev, sqlQuery: value }))}
                                theme={theme === 'dark' ? githubDark : githubLight}
                                placeholder="Enter your SQL query here..."
                                basicSetup={{
                                    lineNumbers: true,
                                    foldGutter: true,
                                    autocompletion: true,
                                    searchKeymap: true,
                                    history: true,
                                    highlightActiveLine: true,
                                    highlightActiveLineGutter: true,
                                }}
                            />
                        </div>
                    </div>
                    </div>
                    <div className="flex justify-end gap-2 pt-4 border-t">
                        <Button type="button" variant="outline" onClick={() => setOpen(false)}>
                            Cancel
                        </Button>
                        <Button type="submit" disabled={loading}>
                            {loading ? 'Updating...' : 'Update Query'}
                        </Button>
                    </div>
                </form>
            </DialogContent>
        </Dialog>
    );
};

// Enhanced Query Details Component
const QueryDetails: React.FC<{ 
    query: Query; 
    onDelete: () => void;
    onEdit: () => void;
}> = ({ query, onDelete, onEdit }) => {
    const { theme } = useTheme();
    const [formattedQuery, setFormattedQuery] = useState("");

    useEffect(() => {
        try {
            const formatted = format(query.sql_query, { language: 'postgresql' });
            setFormattedQuery(formatted);
        } catch (e: any) {
            console.error("Failed to format SQL query:", e);
            setFormattedQuery(`-- Error formatting query: ${e.message}\n\n${query.sql_query}`);
        }
    }, [query.sql_query]);

    return (
        <div className="w-full overflow-x-hidden min-w-0">
            <div className="space-y-4">
                <div className="flex items-center justify-between">
                    <div className="flex-1">
                        <p><strong>Description:</strong> {query.description || 'No description'}</p>
                        <p className="text-sm text-muted-foreground">
                            Created: {new Date(query.created_at).toLocaleDateString()}
                        </p>
                    </div>
                    <div className="flex gap-2">
                        <EditQueryDialog 
                            query={query}
                            onSuccess={onEdit}
                        />
                        <Button 
                            variant="destructive" 
                            size="sm"
                            onClick={onDelete}
                        >
                            <Trash2 className="w-4 h-4 mr-2" />
                            Delete
                        </Button>
                    </div>
                </div>
                
                <Dialog>
                    <DialogTrigger asChild>
                        <div className="flex flex-col w-full min-w-0 p-3 border hover:bg-accent cursor-pointer rounded">
                            <p className="font-bold truncate">{query.queryName}</p>
                            <code className="line-clamp-2 break-all font-mono text-sm text-muted-foreground">
                                {query.sql_query}
                            </code>
                        </div>
                    </DialogTrigger>

                    <DialogContent className="sm:max-w-[80vw]">
                        <DialogHeader>
                            <DialogTitle>{query.queryName}</DialogTitle>
                            <DialogDescription>Full SQL Query</DialogDescription>
                        </DialogHeader>
                        <div className="grid gap-4 py-4">
                            <div className="w-full overflow-auto max-h-[70vh]">
                                <CodeMirror
                                    value={formattedQuery}
                                    height="auto"
                                    extensions={[sql()]}
                                    readOnly={true}
                                    theme={theme === 'dark' ? githubDark : githubLight}
                                    className="text-sm border rounded-md"
                                    basicSetup={{
                                        lineNumbers: true,
                                        foldGutter: true,
                                        autocompletion: true,
                                        searchKeymap: true,
                                        history: true,
                                        highlightActiveLine: true,
                                        highlightActiveLineGutter: true,
                                    }}
                                />
                            </div>
                        </div>
                    </DialogContent>
                </Dialog>
            </div>
        </div>
    );
}


// Simplified Create FQE Dialog to avoid recursion
const SimpleCreateFqeDialog: React.FC<{
    benchmarkId: number;
    availableFQEs: AvailableFQE[];
    onSuccess: () => void;
}> = ({ benchmarkId, availableFQEs, onSuccess }) => {
    const [open, setOpen] = useState(false);
    const [loading, setLoading] = useState(false);
    const [fqeType, setFqeType] = useState('');
    const [username, setUsername] = useState('');
    const [password, setPassword] = useState('');
    const [url, setUrl] = useState('');

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!fqeType) {
            toast.error('Please select an FQE type');
            return;
        }

        setLoading(true);
        try {
            await api.post('/fqe', {
                benchmarkId,
                fqe: fqeType,
                username,
                password,
                url
            });
            
            // Reset form
            setFqeType('');
            setUsername('');
            setPassword('');
            setUrl('');
            setOpen(false);
            onSuccess();
            toast.success('FQE setup created successfully');
        } catch (error) {
            console.error('Failed to create FQE:', error);
            toast.error(isAxiosError(error) ? error.response?.data?.message || error.message : 'Failed to create FQE');
        } finally {
            setLoading(false);
        }
    };

    return (
        <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
                <Button size="sm">
                    <Plus className="w-4 h-4 mr-2" />
                    Add FQE
                </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-[425px]">
                <DialogHeader>
                    <DialogTitle>Create FQE Setup</DialogTitle>
                    <DialogDescription>
                        Add a new Federated Query Engine configuration.
                    </DialogDescription>
                </DialogHeader>
                <form onSubmit={handleSubmit} className="space-y-4">
                    <div className="space-y-2">
                        <Label htmlFor="fqe-type">FQE Type</Label>
                        <select 
                            id="fqe-type"
                            value={fqeType} 
                            onChange={(e) => setFqeType(e.target.value)}
                            className="w-full p-2 border rounded"
                        >
                            <option value="">-- Select FQE Type --</option>
                            {availableFQEs.map(fqe => (
                                <option key={fqe.name} value={fqe.name}>
                                    {fqe.name}
                                </option>
                            ))}
                        </select>
                    </div>
                    <div className="space-y-2">
                        <Label htmlFor="username">Username</Label>
                        <Input
                            id="username"
                            value={username}
                            onChange={(e) => setUsername(e.target.value)}
                            placeholder="Enter username"
                        />
                    </div>
                    <div className="space-y-2">
                        <Label htmlFor="password">Password</Label>
                        <Input
                            id="password"
                            type="password"
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            placeholder="Enter password"
                        />
                    </div>
                    <div className="space-y-2">
                        <Label htmlFor="url">URL</Label>
                        <Input
                            id="url"
                            value={url}
                            onChange={(e) => setUrl(e.target.value)}
                            placeholder="Enter FQE URL"
                        />
                    </div>
                    <div className="flex justify-end gap-2">
                        <Button type="button" variant="outline" onClick={() => setOpen(false)}>
                            Cancel
                        </Button>
                        <Button type="submit" disabled={loading || !fqeType}>
                            {loading ? 'Creating...' : 'Create FQE'}
                        </Button>
                    </div>
                </form>
            </DialogContent>
        </Dialog>
    );
};

// Beautiful FQE Display Card
const FqeDisplayCard: React.FC<{
    fqe: Fqe;
    onDelete: (id: number) => void;
    availableFQEs: AvailableFQE[];
    onEdit: () => void;
}> = ({ fqe, onDelete, availableFQEs, onEdit }) => {
    return (
        <div className="p-4 border rounded-lg hover:bg-accent/50 transition-colors">
            <div className="flex items-center justify-between">
                <div className="flex items-center space-x-3">
                    <div className="w-10 h-10 bg-primary/10 rounded-lg flex items-center justify-center">
                        <span className="text-sm font-semibold text-primary">
                            {fqe.availableFQE?.name?.slice(0, 2).toUpperCase() || 'FQ'}
                        </span>
                    </div>
                    <div className="flex-1">
                        <h4 className="font-semibold text-sm">{fqe.availableFQE?.name || 'Unknown FQE'}</h4>
                        <p className="text-xs text-muted-foreground truncate max-w-48">{fqe.url}</p>
                        <p className="text-xs text-muted-foreground">User: {fqe.username}</p>
                        <p className="text-xs text-muted-foreground">Docker Engines: {fqe.dockerEngineCount || 0}</p>
                    </div>
                </div>
                <div className="flex items-center gap-2">
                    <DockerEngineManagementDialog fqe={fqe} onSuccess={onEdit} />
                    <EditFqeDialog 
                        fqe={fqe} 
                        availableFQEs={availableFQEs}
                        onSuccess={onEdit}
                    />
                    <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => onDelete(fqe.id)}
                        className="text-destructive hover:text-destructive"
                    >
                        <Trash2 className="w-4 h-4" />
                    </Button>
                </div>
            </div>
        </div>
    );
};

// View All FQEs Dialog
const FqeViewAllDialog: React.FC<{
    fqes: Fqe[];
}> = ({ fqes }) => {
    const [open, setOpen] = useState(false);

    return (
        <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
                <Button variant="outline" size="sm">
                    View All ({fqes.length})
                </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-[600px] max-h-[80vh]">
                <DialogHeader>
                    <DialogTitle>All FQE Setups</DialogTitle>
                    <DialogDescription>
                        Complete list of all configured Federated Query Engines for this benchmark.
                    </DialogDescription>
                </DialogHeader>
                <div className="max-h-[60vh] overflow-y-auto space-y-3 pr-2">
                    {fqes.map(fqe => (
                        <div key={fqe.id} className="p-4 border rounded-lg">
                            <div className="flex items-start justify-between">
                                <div className="flex items-start space-x-3">
                                    <div className="w-12 h-12 bg-primary/10 rounded-lg flex items-center justify-center">
                                        <span className="text-sm font-semibold text-primary">
                                            {fqe.availableFQE?.name?.slice(0, 2).toUpperCase() || 'FQ'}
                                        </span>
                                    </div>
                                    <div className="flex-1 space-y-1">
                                        <h4 className="font-semibold">{fqe.availableFQE?.name || 'Unknown FQE'}</h4>
                                        <div className="space-y-1 text-sm text-muted-foreground">
                                            <p><strong>URL:</strong> {fqe.url}</p>
                                            <p><strong>Username:</strong> {fqe.username}</p>
                                            <p><strong>Docker Engines:</strong> {fqe.dockerEngineCount || 0}</p>
                                        </div>
                                    </div>
                                </div>
                                <div className="flex items-center gap-2">
                                    <DockerEngineManagementDialog fqe={fqe} />
                                    <EditFqeDialog 
                                        fqe={fqe} 
                                        availableFQEs={[]}
                                        onSuccess={() => {}}
                                    />
                                    <Button
                                        variant="ghost"
                                        size="sm"
                                        className="text-destructive hover:text-destructive"
                                    >
                                        <Trash2 className="w-4 h-4" />
                                    </Button>
                                </div>
                            </div>
                        </div>
                    ))}
                </div>
            </DialogContent>
        </Dialog>
    );
};

// Edit FQE Dialog
const EditFqeDialog: React.FC<{
    fqe: Fqe;
    availableFQEs: AvailableFQE[];
    onSuccess: () => void;
}> = ({ fqe, onSuccess }) => {
    const [open, setOpen] = useState(false);
    const [loading, setLoading] = useState(false);
    const [formData, setFormData] = useState({
        username: '',
        password: '',
        url: ''
    });

    // Initialize form data when dialog opens
    useEffect(() => {
        if (open) {
            setFormData({
                username: fqe.username,
                password: fqe.password,
                url: fqe.url
            });
        }
    }, [open, fqe.username, fqe.password, fqe.url]);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        
        setLoading(true);
        try {
            await api.put(`/fqe/${fqe.id}`, {
                username: formData.username,
                password: formData.password,
                url: formData.url
            });
            setOpen(false);
            onSuccess();
            toast.success('FQE setup updated successfully');
        } catch (error) {
            console.error('Failed to update FQE:', error);
            toast.error('Failed to update FQE setup');
        } finally {
            setLoading(false);
        }
    };

    return (
        <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
                <Button variant="ghost" size="sm">
                    <Edit className="w-4 h-4" />
                </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-[425px]">
                <DialogHeader>
                    <DialogTitle>Edit FQE Setup</DialogTitle>
                    <DialogDescription>
                        Update the configuration for {fqe.availableFQE?.name || 'this FQE'}.
                    </DialogDescription>
                </DialogHeader>
                <form onSubmit={handleSubmit} className="space-y-4">
                    <div className="space-y-2">
                        <Label htmlFor="edit-username">Username</Label>
                        <Input
                            id="edit-username"
                            value={formData.username}
                            onChange={(e) => setFormData(prev => ({ ...prev, username: e.target.value }))}
                            placeholder="Enter username"
                        />
                    </div>
                    <div className="space-y-2">
                        <Label htmlFor="edit-password">Password</Label>
                        <Input
                            id="edit-password"
                            type="password"
                            value={formData.password}
                            onChange={(e) => setFormData(prev => ({ ...prev, password: e.target.value }))}
                            placeholder="Enter password"
                        />
                    </div>
                    <div className="space-y-2">
                        <Label htmlFor="edit-url">URL</Label>
                        <Input
                            id="edit-url"
                            value={formData.url}
                            onChange={(e) => setFormData(prev => ({ ...prev, url: e.target.value }))}
                            placeholder="Enter FQE URL"
                        />
                    </div>
                    <div className="flex justify-end gap-2">
                        <Button type="button" variant="outline" onClick={() => setOpen(false)}>
                            Cancel
                        </Button>
                        <Button type="submit" disabled={loading}>
                            {loading ? 'Updating...' : 'Update FQE'}
                        </Button>
                    </div>
                </form>
            </DialogContent>
        </Dialog>
    );
};

// Docker Engine Management Dialog
const DockerEngineManagementDialog: React.FC<{
    fqe: Fqe;
    onSuccess?: () => void;
}> = ({ fqe, onSuccess }) => {
    const [open, setOpen] = useState(false);
    const [dockerEngines, setDockerEngines] = useState<DockerEngine[]>([]);
    const [loading, setLoading] = useState(false);

    const fetchDockerEngines = useCallback(async () => {
        setLoading(true);
        try {
            const res = await api.get<DockerEngine[]>(`/dockerengine/get/fqe/${fqe.id}`);
            setDockerEngines(res.data);
        } catch (error) {
            console.error('Failed to fetch docker engines:', error);
            toast.error('Failed to fetch Docker Engines');
        } finally {
            setLoading(false);
        }
    }, [fqe.id]);

    const handleDockerEngineChange = useCallback(async () => {
        await fetchDockerEngines();
        onSuccess?.(); // Notify parent to refresh FQE list
    }, [fetchDockerEngines, onSuccess]);

    useEffect(() => {
        if (open) {
            fetchDockerEngines();
        }
    }, [open, fetchDockerEngines]);

    return (
        <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
                <Button variant="ghost" size="sm" title="Manage Docker Engines">
                    <Server className="w-4 h-4" />
                </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-[700px] max-h-[80vh]">
                <DialogHeader>
                    <DialogTitle>Docker Engines for {fqe.availableFQE?.name}</DialogTitle>
                    <DialogDescription>
                        Manage Docker Engine connections for this FQE setup.
                    </DialogDescription>
                </DialogHeader>
                <div className="space-y-4">
                    <div className="flex justify-between items-center">
                        <p className="text-sm text-muted-foreground">
                            {dockerEngines.length} Docker Engine{dockerEngines.length !== 1 ? 's' : ''} configured
                        </p>
                        <CreateDockerEngineDialog 
                            fqeId={fqe.id} 
                            onSuccess={handleDockerEngineChange}
                        />
                    </div>
                    
                    {loading ? (
                        <div className="text-center py-8">Loading Docker Engines...</div>
                    ) : dockerEngines.length === 0 ? (
                        <div className="text-center py-8 text-muted-foreground">
                            <Server className="w-12 h-12 mx-auto mb-2 opacity-50" />
                            <p>No Docker Engines configured yet.</p>
                            <p className="text-sm">Click the + button to add your first Docker Engine.</p>
                        </div>
                    ) : (
                        <div className="max-h-[50vh] overflow-y-auto space-y-3">
                            {dockerEngines.map(engine => (
                                <DockerEngineCard 
                                    key={engine.id} 
                                    engine={engine} 
                                    onEdit={handleDockerEngineChange}
                                    onDelete={handleDockerEngineChange}
                                />
                            ))}
                        </div>
                    )}
                </div>
            </DialogContent>
        </Dialog>
    );
};

// Docker Engine Card Component
const DockerEngineCard: React.FC<{
    engine: DockerEngine;
    onEdit: () => void;
    onDelete: () => void;
}> = ({ engine, onEdit, onDelete }) => {
    const handleDelete = async () => {
        if (!confirm('Are you sure you want to delete this Docker Engine?')) return;
        
        try {
            await api.delete(`/dockerengine/delete/${engine.id}`);
            toast.success('Docker Engine deleted successfully');
            onDelete();
        } catch (error) {
            console.error('Failed to delete Docker Engine:', error);
            toast.error('Failed to delete Docker Engine');
        }
    };

    return (
        <div className="p-4 border rounded-lg">
            <div className="flex items-start justify-between">
                <div className="flex items-start space-x-3">
                    <div className="w-10 h-10 bg-blue-100 rounded-lg flex items-center justify-center">
                        <Server className="w-5 h-5 text-blue-600" />
                    </div>
                    <div className="flex-1 space-y-1">
                        <h4 className="font-semibold">{engine.nodeName}</h4>
                        <div className="space-y-1 text-sm text-muted-foreground">
                            <p><strong>Mode:</strong> {engine.mode}</p>
                            <p><strong>URL:</strong> {engine.url}</p>
                            <p><strong>Username:</strong> {engine.username}</p>
                            <p><strong>TLS:</strong> {engine.tls ? 'Enabled' : 'Disabled'}</p>
                            <p><strong>Containers:</strong> {engine.containerNames.length > 0 ? engine.containerNames.join(', ') : 'None'}</p>
                        </div>
                    </div>
                </div>
                <div className="flex items-center gap-2">
                    <EditDockerEngineDialog 
                        engine={engine} 
                        onSuccess={onEdit}
                    />
                    <Button
                        variant="ghost"
                        size="sm"
                        onClick={handleDelete}
                        className="text-destructive hover:text-destructive"
                    >
                        <Trash2 className="w-4 h-4" />
                    </Button>
                </div>
            </div>
        </div>
    );
};

// Create Docker Engine Dialog
const CreateDockerEngineDialog: React.FC<{
    fqeId: number;
    onSuccess: () => void;
}> = ({ fqeId, onSuccess }) => {
    const [open, setOpen] = useState(false);
    const [loading, setLoading] = useState(false);
    const [formData, setFormData] = useState({
        nodeNameValue: '',
        connectionMode: 'LOCALHOST',
        username: '',
        password: '',
        url: '',
        tls: false,
        containerNames: ''
    });

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        
        setLoading(true);
        try {
            const containerNamesArray = formData.containerNames
                .split(',')
                .map(name => name.trim())
                .filter(name => name.length > 0);

            await api.post('/dockerengine', {
                fqeId,
                nodeName: formData.nodeNameValue,
                connectionMode: formData.connectionMode,
                username: formData.username,
                password: formData.password,
                url: formData.url,
                tls: formData.tls,
                containerNames: containerNamesArray
            });
            
            setFormData({
                nodeNameValue: '',
                connectionMode: 'LOCALHOST',
                username: '',
                password: '',
                url: '',
                tls: false,
                containerNames: ''
            });
            setOpen(false);
            onSuccess();
            toast.success('Docker Engine created successfully');
        } catch (error) {
            console.error('Failed to create Docker Engine:', error);
            toast.error('Failed to create Docker Engine');
        } finally {
            setLoading(false);
        }
    };

    return (
        <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
                <Button size="sm">
                    <Plus className="w-4 h-4 mr-2" />
                    Add Docker Engine
                </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-[500px]">
                <DialogHeader>
                    <DialogTitle>Add Docker Engine</DialogTitle>
                    <DialogDescription>
                        Configure a new Docker Engine connection for this FQE.
                    </DialogDescription>
                </DialogHeader>
                <form onSubmit={handleSubmit} className="space-y-4">
                    <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-2">
                            <Label htmlFor="nodeNameValue">Node Name</Label>
                            <Input
                                id="nodeNameValue"
                                value={formData.nodeNameValue}
                                onChange={(e) => setFormData(prev => ({ ...prev, nodeNameValue: e.target.value }))}
                                placeholder="Enter node name"
                                required
                            />
                        </div>
                        <div className="space-y-2">
                            <Label htmlFor="connectionMode">Connection Mode</Label>
                            <select 
                                id="connectionMode"
                                value={formData.connectionMode} 
                                onChange={(e) => {
                                    const newMode = e.target.value;
                                    setFormData(prev => ({
                                        ...prev,
                                        connectionMode: newMode,
                                        // Clear URL, username, password when LOCALHOST is selected
                                        ...(newMode === 'LOCALHOST' && {
                                            url: '',
                                            username: '',
                                            password: ''
                                        })
                                    }));
                                }}
                                className="w-full p-2 border rounded"
                            >
                                <option value="LOCALHOST">Localhost</option>
                                <option value="EXPOSED_DOCKER_DAEMON">Exposed Docker Daemon</option>
                                <option value="STATS_SERVER">Stats Server</option>
                            </select>
                        </div>
                    </div>
                    
                    <div className="space-y-2">
                        <Label htmlFor="url">URL</Label>
                        <Input
                            id="url"
                            value={formData.url}
                            onChange={(e) => setFormData(prev => ({ ...prev, url: e.target.value }))}
                            placeholder="Enter Docker Engine URL"
                            disabled={formData.connectionMode === 'LOCALHOST'}
                            required={formData.connectionMode !== 'LOCALHOST'}
                        />
                    </div>
                    
                    <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-2">
                            <Label htmlFor="username">Username</Label>
                            <Input
                                id="username"
                                value={formData.username}
                                onChange={(e) => setFormData(prev => ({ ...prev, username: e.target.value }))}
                                placeholder="Enter username"
                                disabled={formData.connectionMode === 'LOCALHOST'}
                            />
                        </div>
                        <div className="space-y-2">
                            <Label htmlFor="password">Password</Label>
                            <Input
                                id="password"
                                type="password"
                                value={formData.password}
                                onChange={(e) => setFormData(prev => ({ ...prev, password: e.target.value }))}
                                placeholder="Enter password"
                                disabled={formData.connectionMode === 'LOCALHOST'}
                            />
                        </div>
                    </div>
                    
                    <div className="space-y-2">
                        <Label htmlFor="containerNames">Container Names</Label>
                        <Input
                            id="containerNames"
                            value={formData.containerNames}
                            onChange={(e) => setFormData(prev => ({ ...prev, containerNames: e.target.value }))}
                            placeholder="Container names (comma-separated)"
                        />
                    </div>
                    
                    <div className="flex items-center space-x-2">
                        <Checkbox
                            id="tls"
                            checked={formData.tls}
                            onCheckedChange={(checked) => setFormData(prev => ({ ...prev, tls: !!checked }))}
                        />
                        <Label htmlFor="tls">Enable TLS</Label>
                    </div>
                    
                    <div className="flex justify-end gap-2">
                        <Button type="button" variant="outline" onClick={() => setOpen(false)}>
                            Cancel
                        </Button>
                        <Button type="submit" disabled={loading}>
                            {loading ? 'Creating...' : 'Create Docker Engine'}
                        </Button>
                    </div>
                </form>
            </DialogContent>
        </Dialog>
    );
};

// Edit Docker Engine Dialog
const EditDockerEngineDialog: React.FC<{
    engine: DockerEngine;
    onSuccess: () => void;
}> = ({ engine, onSuccess }) => {
    const [open, setOpen] = useState(false);
    const [loading, setLoading] = useState(false);
    const [formData, setFormData] = useState({
        nodeNameValue: '',
        mode: '',
        username: '',
        password: '',
        url: '',
        tls: false,
        containerNames: ''
    });

    useEffect(() => {
        if (open) {
            setFormData({
                nodeNameValue: engine.nodeName,
                mode: engine.mode,
                username: engine.username,
                password: engine.password,
                url: engine.url,
                tls: engine.tls,
                containerNames: engine.containerNames.join(', ')
            });
        }
    }, [open, engine]);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        
        setLoading(true);
        try {
            const containerNamesArray = formData.containerNames
                .split(',')
                .map(name => name.trim())
                .filter(name => name.length > 0);

            await api.put(`/dockerengine/update/${engine.id}`, {
                nodeName: formData.nodeNameValue,
                mode: formData.mode,
                username: formData.username,
                password: formData.password,
                url: formData.url,
                tls: formData.tls,
                containerNames: containerNamesArray
            });
            
            setOpen(false);
            onSuccess();
            toast.success('Docker Engine updated successfully');
        } catch (error) {
            console.error('Failed to update Docker Engine:', error);
            toast.error('Failed to update Docker Engine');
        } finally {
            setLoading(false);
        }
    };

    return (
        <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
                <Button variant="ghost" size="sm">
                    <Settings className="w-4 h-4" />
                </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-[500px]">
                <DialogHeader>
                    <DialogTitle>Edit Docker Engine</DialogTitle>
                    <DialogDescription>
                        Update the configuration for {engine.nodeName}.
                    </DialogDescription>
                </DialogHeader>
                <form onSubmit={handleSubmit} className="space-y-4">
                    <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-2">
                            <Label htmlFor="edit-nodeNameValue">Node Name</Label>
                            <Input
                                id="edit-nodeNameValue"
                                value={formData.nodeNameValue}
                                onChange={(e) => setFormData(prev => ({ ...prev, nodeNameValue: e.target.value }))}
                                placeholder="Enter node name"
                                required
                            />
                        </div>
                        <div className="space-y-2">
                            <Label htmlFor="edit-mode">Connection Mode</Label>
                            <select 
                                id="edit-mode"
                                value={formData.mode} 
                                onChange={(e) => {
                                    const newMode = e.target.value;
                                    setFormData(prev => ({
                                        ...prev,
                                        mode: newMode,
                                        // Clear URL, username, password when LOCALHOST is selected
                                        ...(newMode === 'LOCALHOST' && {
                                            url: '',
                                            username: '',
                                            password: ''
                                        })
                                    }));
                                }}
                                className="w-full p-2 border rounded"
                            >
                                <option value="LOCALHOST">Localhost</option>
                                <option value="EXPOSED_DOCKER_DAEMON">Exposed Docker Daemon</option>
                                <option value="STATS_SERVER">Stats Server</option>
                            </select>
                        </div>
                    </div>
                    
                    <div className="space-y-2">
                        <Label htmlFor="edit-url">URL</Label>
                        <Input
                            id="edit-url"
                            value={formData.url}
                            onChange={(e) => setFormData(prev => ({ ...prev, url: e.target.value }))}
                            placeholder="Enter Docker Engine URL"
                            disabled={formData.mode === 'LOCALHOST'}
                            required={formData.mode !== 'LOCALHOST'}
                        />
                    </div>
                    
                    <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-2">
                            <Label htmlFor="edit-username">Username</Label>
                            <Input
                                id="edit-username"
                                value={formData.username}
                                onChange={(e) => setFormData(prev => ({ ...prev, username: e.target.value }))}
                                placeholder="Enter username"
                                disabled={formData.mode === 'LOCALHOST'}
                            />
                        </div>
                        <div className="space-y-2">
                            <Label htmlFor="edit-password">Password</Label>
                            <Input
                                id="edit-password"
                                type="password"
                                value={formData.password}
                                onChange={(e) => setFormData(prev => ({ ...prev, password: e.target.value }))}
                                placeholder="Enter password"
                                disabled={formData.mode === 'LOCALHOST'}
                            />
                        </div>
                    </div>
                    
                    <div className="space-y-2">
                        <Label htmlFor="edit-containerNames">Container Names</Label>
                        <Input
                            id="edit-containerNames"
                            value={formData.containerNames}
                            onChange={(e) => setFormData(prev => ({ ...prev, containerNames: e.target.value }))}
                            placeholder="Container names (comma-separated)"
                        />
                    </div>
                    
                    <div className="flex items-center space-x-2">
                        <Checkbox
                            id="edit-tls"
                            checked={formData.tls}
                            onCheckedChange={(checked) => setFormData(prev => ({ ...prev, tls: !!checked }))}
                        />
                        <Label htmlFor="edit-tls">Enable TLS</Label>
                    </div>
                    
                    <div className="flex justify-end gap-2">
                        <Button type="button" variant="outline" onClick={() => setOpen(false)}>
                            Cancel
                        </Button>
                        <Button type="submit" disabled={loading}>
                            {loading ? 'Updating...' : 'Update Docker Engine'}
                        </Button>
                    </div>
                </form>
            </DialogContent>
        </Dialog>
    );
};

export default BenchmarkConfig;
import React, { useState } from "react";
import { api } from "@/lib/api";
import { Upload } from "lucide-react";
import { toast } from "sonner";
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogHeader,
    DialogTitle,
    DialogTrigger,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";

interface BulkUploadQueryDialogProps {
    benchmarkId: number;
    onSuccess: () => void;
}

const BulkUploadQueryDialog: React.FC<BulkUploadQueryDialogProps> = ({ benchmarkId, onSuccess }) => {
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
        const results = { success: [], failed: [] } as {
            success: string[];
            failed: Array<{filename: string, error: string}>;
        };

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

export default BulkUploadQueryDialog;
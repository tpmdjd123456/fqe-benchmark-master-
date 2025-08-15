import React, { useState } from "react";
import { useTheme } from "@/components/theme-provider";
import { api } from "@/lib/api";
import { isAxiosError } from 'axios';
import { Plus, Wand2 } from "lucide-react";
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
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import CodeMirror from '@uiw/react-codemirror';
import { sql } from '@codemirror/lang-sql';
import { format } from 'sql-formatter';
import { githubLight, githubDark } from '@uiw/codemirror-theme-github';

interface CreateQueryDialogProps {
    benchmarkId: number;
    onSuccess: () => void;
}

const CreateQueryDialog: React.FC<CreateQueryDialogProps> = ({ benchmarkId, onSuccess }) => {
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

export default CreateQueryDialog;
import React, { useState, useEffect } from "react";
import { useTheme } from "@/components/theme-provider";
import { format } from 'sql-formatter';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogHeader,
    DialogTitle,
    DialogTrigger,
} from "@/components/ui/dialog";
import CodeMirror from '@uiw/react-codemirror';
import { sql } from '@codemirror/lang-sql';
import { githubLight, githubDark } from '@uiw/codemirror-theme-github';
import type { Query } from "@/store/queryStore";

interface QueryDetailsProps {
    query: Query; 
}

const QueryDetails: React.FC<QueryDetailsProps> = ({ query }) => {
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
                <div>
                    <p><strong>Description:</strong> {query.description || 'No description'}</p>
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
};

export default QueryDetails;
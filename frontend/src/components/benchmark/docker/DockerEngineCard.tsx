import React from "react";
import { api } from "@/lib/api";
import { Server, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import type { DockerEngine } from "../shared/types";
import EditDockerEngineDialog from "./EditDockerEngineDialog";

interface DockerEngineCardProps {
    engine: DockerEngine;
    onEdit: () => void;
    onDelete: () => void;
}

const DockerEngineCard: React.FC<DockerEngineCardProps> = ({ 
    engine, 
    onEdit, 
    onDelete 
}) => {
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

export default DockerEngineCard;
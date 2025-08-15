import React from "react";
import { Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { Fqe } from "@/store/fqeStore";
import type { AvailableFQE } from "../shared/types";
import EditFqeDialog from "./EditFqeDialog";
import DockerEngineManagementDialog from "../docker/DockerEngineManagementDialog";

interface FqeDisplayCardProps {
    fqe: Fqe;
    onDelete: (id: number) => void;
    availableFQEs: AvailableFQE[];
    onEdit: () => void;
}

const FqeDisplayCard: React.FC<FqeDisplayCardProps> = ({ 
    fqe, 
    onDelete, 
    availableFQEs, 
    onEdit 
}) => {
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
                        variant="outline"
                        size="sm"
                        onClick={() => onDelete(fqe.id)}
                        className="text-destructive hover:text-destructive border-destructive/20 hover:bg-destructive/10"
                    >
                        <Trash2 className="w-4 h-4 mr-2" />
                        Delete
                    </Button>
                </div>
            </div>
        </div>
    );
};

export default FqeDisplayCard;
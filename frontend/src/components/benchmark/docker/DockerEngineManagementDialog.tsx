import React, { useState, useEffect, useCallback } from "react";
import { api } from "@/lib/api";
import { Server } from "lucide-react";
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
import type { Fqe } from "@/store/fqeStore";
import type { DockerEngine } from "../shared/types";
import CreateDockerEngineDialog from "./CreateDockerEngineDialog";
import DockerEngineCard from "./DockerEngineCard";

interface DockerEngineManagementDialogProps {
    fqe: Fqe;
    onSuccess?: () => void;
}

const DockerEngineManagementDialog: React.FC<DockerEngineManagementDialogProps> = ({ 
    fqe, 
    onSuccess 
}) => {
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
                <Button variant="outline" size="sm">
                    <Server className="w-4 h-4 mr-2" />
                    Docker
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

export default DockerEngineManagementDialog;
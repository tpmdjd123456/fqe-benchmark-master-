import React, { useState } from "react";
import { Trash2 } from "lucide-react";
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
import EditFqeDialog from "./EditFqeDialog";
import DockerEngineManagementDialog from "../docker/DockerEngineManagementDialog";

interface FqeViewAllDialogProps {
    fqes: Fqe[];
}

const FqeViewAllDialog: React.FC<FqeViewAllDialogProps> = ({ fqes }) => {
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

export default FqeViewAllDialog;
import React, { useState, useEffect } from "react";
import { api } from "@/lib/api";
import { Settings } from "lucide-react";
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
import { Checkbox } from "@/components/ui/checkbox";
import type { DockerEngine } from "../shared/types";

interface EditDockerEngineDialogProps {
    engine: DockerEngine;
    onSuccess: () => void;
}

const EditDockerEngineDialog: React.FC<EditDockerEngineDialogProps> = ({ 
    engine, 
    onSuccess 
}) => {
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

export default EditDockerEngineDialog;
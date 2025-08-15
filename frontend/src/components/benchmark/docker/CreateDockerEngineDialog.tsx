import React, { useState } from "react";
import { api } from "@/lib/api";
import { Plus } from "lucide-react";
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

interface CreateDockerEngineDialogProps {
    fqeId: number;
    onSuccess: () => void;
}

const CreateDockerEngineDialog: React.FC<CreateDockerEngineDialogProps> = ({ 
    fqeId, 
    onSuccess 
}) => {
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

export default CreateDockerEngineDialog;
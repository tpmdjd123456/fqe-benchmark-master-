import React, { useState } from "react";
import { api } from "@/lib/api";
import { isAxiosError } from 'axios';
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
import type { AvailableFQE } from "../shared/types";

interface SimpleCreateFqeDialogProps {
    benchmarkId: number;
    availableFQEs: AvailableFQE[];
    onSuccess: () => void;
}

const SimpleCreateFqeDialog: React.FC<SimpleCreateFqeDialogProps> = ({ 
    benchmarkId, 
    availableFQEs, 
    onSuccess 
}) => {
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

export default SimpleCreateFqeDialog;
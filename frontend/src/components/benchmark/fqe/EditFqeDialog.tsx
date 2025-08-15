import React, { useState, useEffect } from "react";
import { api } from "@/lib/api";
import { Edit } from "lucide-react";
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
import type { Fqe } from "@/store/fqeStore";
import type { AvailableFQE } from "../shared/types";

interface EditFqeDialogProps {
    fqe: Fqe;
    availableFQEs: AvailableFQE[];
    onSuccess: () => void;
}

const EditFqeDialog: React.FC<EditFqeDialogProps> = ({ fqe, onSuccess }) => {
    const [open, setOpen] = useState(false);
    const [loading, setLoading] = useState(false);
    const [formData, setFormData] = useState({
        username: '',
        password: '',
        url: ''
    });

    // Initialize form data when dialog opens
    useEffect(() => {
        if (open) {
            setFormData({
                username: fqe.username,
                password: fqe.password,
                url: fqe.url
            });
        }
    }, [open, fqe.username, fqe.password, fqe.url]);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        
        setLoading(true);
        try {
            await api.put(`/fqe/${fqe.id}`, {
                username: formData.username,
                password: formData.password,
                url: formData.url
            });
            setOpen(false);
            onSuccess();
            toast.success('FQE setup updated successfully');
        } catch (error) {
            console.error('Failed to update FQE:', error);
            toast.error('Failed to update FQE setup');
        } finally {
            setLoading(false);
        }
    };

    return (
        <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
                <Button variant="outline" size="sm">
                    <Edit className="w-4 h-4 mr-2" />
                    Edit
                </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-[425px]">
                <DialogHeader>
                    <DialogTitle>Edit FQE Setup</DialogTitle>
                    <DialogDescription>
                        Update the configuration for {fqe.availableFQE?.name || 'this FQE'}.
                    </DialogDescription>
                </DialogHeader>
                <form onSubmit={handleSubmit} className="space-y-4">
                    <div className="space-y-2">
                        <Label htmlFor="edit-username">Username</Label>
                        <Input
                            id="edit-username"
                            value={formData.username}
                            onChange={(e) => setFormData(prev => ({ ...prev, username: e.target.value }))}
                            placeholder="Enter username"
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
                        />
                    </div>
                    <div className="space-y-2">
                        <Label htmlFor="edit-url">URL</Label>
                        <Input
                            id="edit-url"
                            value={formData.url}
                            onChange={(e) => setFormData(prev => ({ ...prev, url: e.target.value }))}
                            placeholder="Enter FQE URL"
                        />
                    </div>
                    <div className="flex justify-end gap-2">
                        <Button type="button" variant="outline" onClick={() => setOpen(false)}>
                            Cancel
                        </Button>
                        <Button type="submit" disabled={loading}>
                            {loading ? 'Updating...' : 'Update FQE'}
                        </Button>
                    </div>
                </form>
            </DialogContent>
        </Dialog>
    );
};

export default EditFqeDialog;
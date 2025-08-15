// Shared types for benchmark components

export type BenchmarkConfigProps = {
    id: number;
};

// Available FQE type
export interface AvailableFQE {
    name: string;
    description?: string;
}

// Docker Engine type
export interface DockerEngine {
    id: number;
    nodeName: string;
    mode: string;
    username: string;
    password: string;
    url: string;
    tls: boolean;
    containerNames: string[];
}

// Query-related props
export interface QueryDialogProps {
    isOpen: boolean;
    onClose: () => void;
    benchmarkId: number;
    onQueryCreated?: () => void;
}

export interface EditQueryDialogProps extends QueryDialogProps {
    query: any; // Will use Query type from store
}

export interface QueryDetailsProps {
    query: any; // Will use Query type from store
    onEdit: () => void;
    onDelete: () => void;
}

// FQE-related props
export interface FqeDialogProps {
    isOpen: boolean;
    onClose: () => void;
    benchmarkId: number;
    availableFQEs: AvailableFQE[];
    onFqeCreated?: () => void;
}

export interface EditFqeDialogProps extends FqeDialogProps {
    fqe: any; // Will use Fqe type from store
}

export interface FqeDisplayCardProps {
    fqe: any; // Will use Fqe type from store
    onEdit: () => void;
    onDelete: () => void;
}

// Docker Engine props
export interface DockerEngineDialogProps {
    isOpen: boolean;
    onClose: () => void;
    onEngineCreated?: () => void;
}

export interface EditDockerEngineDialogProps extends DockerEngineDialogProps {
    engine: DockerEngine;
}

export interface DockerEngineCardProps {
    engine: DockerEngine;
    onEdit: () => void;
    onDelete: () => void;
}
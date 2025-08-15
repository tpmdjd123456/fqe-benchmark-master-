# BenchmarkConfig Component Refactoring

## Current Status: In Progress

The large BenchmarkConfig.tsx file (1742 lines) has been split into a modular structure:

## New Folder Structure
```
/components/benchmark/
├── shared/
│   ├── types.ts          ✅ Created - Common types and interfaces
│   └── README.md         ✅ This file
├── queries/              ✅ Completed
│   ├── CreateQueryDialog.tsx      ✅ Extracted
│   ├── BulkUploadQueryDialog.tsx  ✅ Extracted  
│   ├── EditQueryDialog.tsx       ✅ Extracted
│   ├── QueryDetails.tsx          ✅ Extracted
│   └── index.ts                  ✅ Export file
├── fqe/                  🔄 Next - FQE components
│   ├── SimpleCreateFqeDialog.tsx  (Pending)
│   ├── FqeDisplayCard.tsx         (Pending)
│   ├── FqeViewAllDialog.tsx       (Pending)
│   ├── EditFqeDialog.tsx          (Pending)
│   └── index.ts                   (Pending)
├── docker/               🔄 Next - Docker Engine components
│   ├── DockerEngineManagementDialog.tsx  (Pending)
│   ├── DockerEngineCard.tsx              (Pending)
│   ├── CreateDockerEngineDialog.tsx      (Pending)
│   ├── EditDockerEngineDialog.tsx        (Pending)
│   └── index.ts                          (Pending)
└── BenchmarkConfig.tsx   🔄 Main file to be updated with imports
```

## Components Extracted

### Query Components ✅ Completed
1. **CreateQueryDialog** - Dialog for creating new queries with SQL editor
2. **BulkUploadQueryDialog** - File upload interface for multiple SQL files  
3. **EditQueryDialog** - Edit existing queries with SQL formatting
4. **QueryDetails** - Display query info with expandable SQL view

### FQE Components 🔄 Next Phase
1. **SimpleCreateFqeDialog** (lines 909-1028)
2. **FqeDisplayCard** (lines 1029-1072) 
3. **FqeViewAllDialog** (lines 1073-1135)
4. **EditFqeDialog** (lines 1136-1238)

### Docker Engine Components 🔄 Next Phase  
1. **DockerEngineManagementDialog** (lines 1239-1322)
2. **DockerEngineCard** (lines 1323-1378)
3. **CreateDockerEngineDialog** (lines 1379-1559)
4. **EditDockerEngineDialog** (lines 1560-end)

## Benefits of This Structure

1. **Maintainability** - Each component is in its own file (200-300 lines vs 1742)
2. **Reusability** - Components can be used independently 
3. **Testing** - Each component can be tested in isolation
4. **Code Organization** - Logical grouping by functionality
5. **Performance** - Code splitting and lazy loading potential
6. **Collaboration** - Multiple developers can work on different components

## Next Steps

1. Extract remaining FQE components
2. Extract Docker Engine components  
3. Update main BenchmarkConfig.tsx to use imports
4. Update any other files that import BenchmarkConfig components
5. Test all functionality still works

## Import Usage

```typescript
// In main BenchmarkConfig.tsx
import { 
  CreateQueryDialog, 
  BulkUploadQueryDialog, 
  EditQueryDialog, 
  QueryDetails 
} from './queries';

// Individual imports also supported
import CreateQueryDialog from './queries/CreateQueryDialog';
```
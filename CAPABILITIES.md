# FQE Benchmark System - Capabilities Overview

## **System Overview**

The FQE Benchmark is a comprehensive benchmarking framework designed to evaluate the performance of state-of-the-art federated query engines using the TPC-H benchmark. It provides a full-stack solution with a Spring Boot Kotlin backend, React TypeScript frontend, and a specialized benchmark execution engine.

## **Architecture Components**

### **1. Spring Boot Backend** (`/spring-backend/`)
**Technology Stack:** Kotlin + Spring Boot + JPA/Hibernate + H2 Database

**Key Components:**
- **Controllers**: REST API endpoints for managing benchmarks, queries, FQEs, Docker engines, and results
- **Repositories**: JPA entities for data persistence (Benchmark, Query, Fqe, Result, DockerEngine, etc.)
- **Services**: Business logic layer handling CRUD operations and orchestration
- **Security**: JWT-based authentication with Spring Security

**Main Entities:**
- `Benchmark`: Container for benchmark configurations with repetitions, query intervals
- `Query`: TPC-H SQL queries with federated database references
- `Fqe`: FQE configuration (credentials, connection details)
- `DockerEngine`: Docker connection configurations for monitoring containers
- `Result`: Performance metrics from benchmark executions
- `QueryPlan`: Generated query execution plans

### **2. Benchmark Execution Engine** (`/bench-runner/`)
**Technology Stack:** Kotlin + JDBC Connectors + Docker Stats Collection

**Supported FQEs:**
- **Apache Spark**: Distributed analytics engine
- **Trino**: High-performance distributed SQL query engine  
- **Presto**: Facebook's distributed SQL query engine
- **Dremio**: Data lake engine
- **Apache Drill**: Schema-free SQL query engine

**Key Features:**
- **JDBC Connectors**: Specialized connectors for each FQE with query plan extraction
- **Resource Monitoring**: Docker stats collection (CPU, memory, I/O) during execution
- **Query Transformation**: Python script integration for SQL dialect conversion
- **Retry Logic**: Sophisticated error handling and retry mechanisms
- **Progress Tracking**: Real-time execution progress via Server-Sent Events

### **3. React Frontend** (`/frontend/`)
**Technology Stack:** React + TypeScript + Tanstack Router + Tailwind CSS + Shadcn/ui

**Main Pages/Components:**
- **Dashboard**: System overview, performance statistics, health monitoring
- **Benchmark Management**: Create, configure, and manage benchmark suites
- **Query Management**: Upload and manage TPC-H queries with bulk operations
- **FQE Configuration**: Setup federated query engines with connection details
- **Docker Engine Management**: Configure Docker connections for monitoring
- **Execution Monitoring**: Real-time benchmark execution with streaming logs
- **Results Visualization**: Performance metrics and comparison charts

### **4. TPC-H Integration** (`/tools/tpc-h/`)

**Database Distribution Strategy:**
The system implements true federated benchmarking by distributing TPC-H tables across multiple database systems:
- **PostgreSQL**: Part, Supplier, Partsupp tables
- **MySQL**: Nation, Region tables  
- **MariaDB**: Customer, Orders, Lineitem tables

**Docker Compose Configurations:**
- Database setup containers (MySQL, PostgreSQL, MariaDB)
- FQE containers (Spark, Trino, Presto, Dremio, Drill)
- TPC-H data generator with configurable scale factors

## **Key Features & Capabilities**

### **Benchmark Configuration**
- **Flexible Setup**: Configure repetitions, query intervals, and FQE selections
- **Query Management**: Upload SQL queries individually or in bulk
- **Multi-FQE Support**: Run same benchmark across multiple query engines
- **Docker Integration**: Monitor resource usage of containerized FQEs

### **Performance Monitoring**
- **Comprehensive Metrics**: Execution time, CPU usage, memory consumption, I/O throughput
- **Real-time Streaming**: Live benchmark progress and log streaming via SSE
- **Resource Tracking**: Docker stats collection with multiple connection modes
- **Query Plan Analysis**: Automatic query plan extraction and storage

### **Results & Analytics**
- **Dashboard Analytics**: System health, performance trends, FQE comparisons
- **Historical Tracking**: Long-term performance analysis and trend identification  
- **Failure Analysis**: Success/failure rates with detailed error tracking
- **Export Capabilities**: JSON result export for external analysis

### **Workflow Process**

1. **Setup Phase**:
   - Deploy TPC-H databases across multiple DBMS using Docker Compose
   - Configure FQE containers (Spark, Trino, etc.)
   - Set up Docker monitoring connections

2. **Benchmark Creation**:
   - Create benchmark configuration (repetitions, intervals)
   - Upload TPC-H federated queries
   - Configure FQE connections and Docker monitoring

3. **Execution**:
   - Start benchmark runs with real-time monitoring
   - Collect performance metrics and query plans
   - Stream progress and logs to frontend

4. **Analysis**:
   - View results in dashboard with comparative analysis
   - Export data for further analysis
   - Track long-term performance trends

## **API Endpoints Overview**

### **Benchmark Management**
- `GET /api/benchmarks` - List all benchmarks
- `POST /api/benchmarks` - Create new benchmark
- `GET /api/benchmarks/{id}` - Get benchmark details
- `PUT /api/benchmarks/{id}` - Update benchmark configuration
- `DELETE /api/benchmarks/{id}` - Delete benchmark
- `POST /api/benchmarks/{id}/execute` - Execute benchmark

### **Query Management**
- `GET /api/queries` - List all queries
- `POST /api/queries` - Upload new query
- `POST /api/queries/bulk` - Bulk upload queries
- `GET /api/queries/{id}` - Get query details
- `PUT /api/queries/{id}` - Update query
- `DELETE /api/queries/{id}` - Delete query

### **FQE Configuration**
- `GET /api/fqes` - List all FQE configurations
- `POST /api/fqes` - Create FQE configuration
- `GET /api/fqes/{id}` - Get FQE details
- `PUT /api/fqes/{id}` - Update FQE configuration
- `DELETE /api/fqes/{id}` - Delete FQE

### **Results & Monitoring**
- `GET /api/results` - Get benchmark results
- `GET /api/results/{benchmarkId}` - Get results for specific benchmark
- `GET /api/dashboard/summary` - Dashboard summary data
- `GET /api/dashboard/metrics` - Performance metrics
- `GET /api/dashboard/system-health` - System health status

### **Real-time Streaming**
- `GET /api/benchmarks/{id}/stream` - Server-Sent Events for execution progress
- Real-time log streaming during benchmark execution
- Live progress updates and status changes

## **Frontend Components**

### **Core Pages**
- **Home Page**: Introduction to FQE benchmarking with animated background
- **Dashboard**: Comprehensive system overview with real-time metrics
- **Benchmarks**: Full benchmark lifecycle management
- **Settings**: System configuration and preferences

### **UI Components**
- **ExecutionCard**: Real-time benchmark execution monitoring
- **BenchmarkDetailView**: Detailed benchmark configuration and results
- **Responsive Sidebar**: Navigation with collapsible menu
- **Theme System**: Dark/light mode support
- **Progress Indicators**: Real-time progress tracking

### **Advanced Features**
- **Server-Sent Events**: Real-time data streaming
- **State Management**: Zustand for client-side state
- **Routing**: File-based routing with TanStack Router
- **Form Validation**: Comprehensive form handling
- **Error Handling**: User-friendly error messages and recovery

## **Technical Highlights**

### **Scalability & Performance**
- **Containerized Architecture**: Full Docker-based deployment for reproducibility
- **Connection Pooling**: Efficient database connection management
- **Async Processing**: Non-blocking benchmark execution
- **Resource Monitoring**: Real-time system resource tracking

### **Reliability & Security**
- **JWT Authentication**: Secure API access control
- **Error Recovery**: Comprehensive retry mechanisms
- **Data Validation**: Input validation at all layers
- **Transaction Management**: ACID compliance for data operations

### **Extensibility**
- **Plugin Architecture**: Easy addition of new FQE connectors
- **Modular Design**: Loosely coupled components
- **API-First Design**: REST APIs for external integration
- **Configuration Management**: Flexible system configuration

### **Development & Deployment**
- **OpenAPI Documentation**: Comprehensive API documentation
- **Docker Compose**: Simple deployment setup
- **Hot Reload**: Development-friendly build system
- **Testing**: Unit and integration testing support

## **Use Cases**

### **Research Applications**
- **Academic Research**: Comparative analysis of federated query engines
- **Performance Studies**: Benchmarking FQE performance across different workloads
- **Optimization Research**: Query optimization strategy evaluation

### **Enterprise Applications**
- **Technology Evaluation**: Assess FQEs for production deployments
- **Performance Monitoring**: Track FQE performance over time
- **Capacity Planning**: Resource usage analysis for scaling decisions

### **Educational Use**
- **Learning Platform**: Hands-on experience with federated query processing
- **Demonstration Tool**: Showcase FQE capabilities and performance characteristics
- **Research Training**: Teaching tool for distributed database concepts

## **System Requirements**

### **Development Environment**
- **Backend**: JDK 17+, Kotlin, Spring Boot 3.x
- **Frontend**: Node.js 18+, React 18+, TypeScript
- **Database**: H2 (development), PostgreSQL (production)
- **Containerization**: Docker, Docker Compose

### **Production Deployment**
- **Container Platform**: Docker, Kubernetes support
- **Resource Requirements**: 4GB+ RAM, multi-core CPU recommended
- **Network**: High-bandwidth connection for distributed query execution
- **Storage**: SSD recommended for database and result storage

The FQE Benchmark system provides a complete end-to-end solution for benchmarking federated query engines, from setup and configuration through execution and results analysis, making it valuable for researchers and practitioners evaluating FQE performance in realistic federated database scenarios.
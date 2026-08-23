# SupportIQ AI SaaS Architecture

## Goal

Build SupportIQ as a production-oriented, multi-tenant customer support intelligence SaaS while preserving the completed `akindaG/NLP_Group_35` repository as a read-only academic artifact.

## System boundary

```text
Browser / Support Platform
        |
        v
React SaaS Web App
        |
        v
FastAPI Application API
        |
        +---------------------------+
        | Auth / Tenant / RBAC      |
        | Tickets / Customers       |
        | Predictions / Feedback    |
        | Billing / Usage / Audit   |
        +---------------------------+
        |
        +-----------+-----------+
        |           |           |
        v           v           v
   PostgreSQL     Redis     Object Storage
        |
        v
AI Orchestrator
        |
        +---------------+----------------+----------------+
        |               |                |                |
        v               v                v                v
   XGBoost Router   Embeddings       LLM Services    Rule Engine
        |               |                |                |
        +---------------+----------------+----------------+
                                |
                                v
                    Human Review / Automation
```

## Core design principles

1. **Tenant isolation**. Every customer-owned business record is scoped to an organization.
2. **Human-in-the-loop AI**. Low-confidence or high-risk decisions are reviewable instead of silently automated.
3. **Traceable predictions**. Store model version, confidence, candidate predictions, inputs, outputs, and human corrections.
4. **Replaceable AI components**. Routing, embeddings, LLM generation, and rules are separate services behind stable interfaces.
5. **No fabricated model claims**. Production metrics come from logged evaluations and real feedback.
6. **Secure-by-default configuration**. Secrets live in environment variables or managed secret stores, never in Git.
7. **Observable operations**. API health, errors, latency, model usage, and job execution should be measurable.

## Planned application structure

```text
SupportIQ-AI-SaaS/
├── apps/
│   ├── web/                 # React SaaS frontend
│   └── api/                 # FastAPI application
├── services/
│   ├── inference/           # ML inference adapters
│   ├── embeddings/          # Semantic search / vectorization
│   ├── ingestion/           # Ticket ingestion and integrations
│   └── worker/              # Background jobs
├── packages/
│   ├── shared/              # Shared contracts and schemas
│   └── ui/                  # Reusable UI components
├── ml/
│   ├── training/
│   ├── evaluation/
│   ├── registry/
│   └── experiments/
├── infrastructure/
├── migrations/
├── tests/
└── docs/
```

## Initial data model

Core entities planned for Phase 1:

- `organizations`
- `users`
- `organization_members`
- `teams`
- `customers`
- `tickets`
- `predictions`
- `prediction_candidates`
- `prediction_feedback`
- `model_versions`
- `audit_events`
- `integrations`
- `api_keys`
- `subscriptions`
- `usage_events`

All customer-owned operational tables will include an `organization_id` or an equivalent enforced tenant relationship.

## AI migration strategy

The existing XGBoost + TF-IDF queue-routing pipeline from the academic SupportIQ project remains useful as the first production routing baseline. It will be migrated into an isolated inference service with:

- explicit model versioning
- lazy artifact loading
- structured prediction results
- top candidate predictions
- confidence logging
- human review thresholds
- feedback capture

The SaaS product will later add embeddings and LLM capabilities without replacing the deterministic routing service unless evaluation supports a model change.

## Deployment direction

Initial target:

```text
Frontend: Vercel
API: managed container hosting
Database: managed PostgreSQL
Cache / jobs: managed Redis
Storage: S3-compatible object storage
```

The architecture should be container-ready, but Kubernetes is intentionally not required during the early product stage.

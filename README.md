# SupportIQ AI SaaS

Enterprise AI-powered customer support intelligence and automation platform.

## Product vision

SupportIQ turns incoming customer support conversations into actionable AI decisions. The platform is being developed as a multi-tenant SaaS product for support teams that need intelligent ticket triage, routing, prioritization, analytics, agent assistance, and human-in-the-loop automation.

## Origin and migration strategy

This repository is the commercial SaaS evolution of the completed NLP project in `akindaG/NLP_Group_35`.

The academic repository is treated as **read-only**. Development for the SaaS product happens only in this repository. Useful frontend, backend, NLP, and model-serving ideas will be migrated deliberately instead of modifying the original submission repository.

## Target capabilities

- Multi-tenant organizations and workspaces
- Authentication and role-based access control
- Persistent ticket and customer data
- AI ticket classification and routing
- Priority and sentiment intelligence
- Confidence-aware human review
- Agent copilot with summaries and suggested responses
- Semantic search and duplicate-ticket detection
- Knowledge-base RAG
- Support integrations and webhooks
- Usage metering and billing
- Model registry, feedback, and monitoring
- Audit logs and enterprise security controls
- Operational and AI analytics dashboards

## Target architecture

```text
Customers
   |
React SaaS App
   |
FastAPI API
   |
+-------------------------------+
| Auth | Tenancy | RBAC | Audit |
+-------------------------------+
   |
PostgreSQL + Redis + Object Storage
   |
AI Orchestrator
   |
+-------------------------------------------+
| XGBoost | Embeddings | LLM | RAG | Rules |
+-------------------------------------------+
   |
Human Review / Automation Engine
```

## Development phases

### Phase 1 - SaaS foundation

- Application structure
- PostgreSQL persistence
- Organizations and users
- Authentication
- RBAC
- Ticket and prediction entities
- Environment configuration
- API versioning
- CI quality checks

### Phase 2 - AI platform

- Migrate the proven XGBoost routing pipeline
- Prediction logging
- Confidence thresholds
- Human-review workflow
- Model registry and versions
- Feedback capture

### Phase 3 - Agent copilot

- Ticket summarization
- Suggested responses
- Embeddings
- Semantic search
- Knowledge-base RAG

### Phase 4 - Integrations

- Zendesk
- Intercom
- Freshdesk
- Gmail / Outlook
- Slack / Teams
- Webhooks and API keys

### Phase 5 - Commercial SaaS

- Subscription plans
- Usage metering
- Billing
- Team invitations
- Onboarding
- Product analytics

### Phase 6 - Enterprise

- SSO / SAML
- SCIM
- Advanced audit logs
- Data retention controls
- Regional deployment options
- Enterprise SLAs

## Repository policy

- `main` remains stable.
- New product work is developed through feature branches and pull requests.
- No code changes are made to `NLP_Group_35` as part of this SaaS development.
- Model metrics and product claims must be traceable to real evaluations.
- Human review and explainability remain first-class product requirements.

## Status

**Stage:** SaaS foundation initialization

The next development branch will establish the production-grade application structure and migrate selected components from the existing SupportIQ codebase.

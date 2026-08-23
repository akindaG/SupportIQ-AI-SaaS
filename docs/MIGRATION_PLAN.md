# Migration Plan from NLP_Group_35

## Source repository policy

`akindaG/NLP_Group_35` is treated as a completed, read-only source project.

No SaaS development commit should be made to that repository. Any reusable component is copied or rewritten into `akindaG/SupportIQ-AI-SaaS` and then maintained independently.

## What we will reuse

### Frontend concepts

- Existing SupportIQ visual identity
- Analyzer experience
- Dashboard patterns
- API health indicators
- Existing React component ideas where useful

### Backend concepts

- FastAPI service structure
- Prediction endpoint behavior
- Health/readiness reporting
- Configurable frontend API base URL
- Transparent business-rule separation

### ML concepts

- TF-IDF vectorization
- XGBoost queue-routing baseline
- Label encoder
- Confidence from `predict_proba`
- Top candidate predictions
- Human-review recommendation
- Output provenance

## What must be redesigned for SaaS

The following academic-project patterns should not simply be copied into production:

- session/file-based prediction history
- hard-coded users or health states
- single-tenant assumptions
- direct local artifact assumptions
- dashboard metrics that are not database-backed
- mixed product and model responsibilities
- local-only CORS and API configuration
- deployment assumptions tied to one machine

## Migration sequence

### Step 1. SaaS foundation

Create clean application packages, configuration, database layer, tenancy model, auth boundary, and CI.

### Step 2. Ticket domain

Implement organizations, members, customers, tickets, teams, queues, predictions, and feedback in PostgreSQL.

### Step 3. AI inference baseline

Port the existing XGBoost routing behavior into the new inference service and validate it against known test cases before using it in the SaaS API.

### Step 4. Frontend migration

Rebuild the best parts of the current UI around real authenticated organizations and database-backed endpoints.

### Step 5. Human feedback loop

Store prediction acceptance/correction events and expose review workflows.

### Step 6. Copilot and knowledge intelligence

Add semantic search, embeddings, knowledge ingestion, grounded LLM responses, and agent assistance.

## Definition of successful migration

The migration is complete when the new SaaS repository can independently:

1. authenticate a user,
2. resolve the user's organization and role,
3. create or ingest a support ticket,
4. run the routing model,
5. persist the prediction and confidence,
6. request human review when needed,
7. record a correction or acceptance,
8. show tenant-isolated analytics,
9. run without any runtime dependency on the academic repository.

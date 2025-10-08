Insight Engine 2.0 (Static Demo)

Overview

- Single-page app demonstrating an onboarding flow similar to Vercel, tailored for MLOps PaaS.
- No build or external dependencies. Pure HTML/CSS/JS with mocked backend flows.
- Simulates CircleCI pipeline steps, SageMaker deployment, Lambda creation for cache lookup, Apigee gateway, endpoint + API key issuance, and automated test runs with JMX selection.

Getting Started

- Quick view: open `index.html` in a modern browser.
- Localhost app: run a minimal Node server (no deps):
  - Prerequisite: Node.js 16+
  - Start: `npm start`
  - App: http://localhost:3000

Key Features

- Source selection: GitLab repo URL or ECR image reference.
- Target engines: SageMaker, Databricks, Vertex AI, EKS.
- Compute config: machine size, instance count.
- Autoscaling trigger: `CPU Utilization` or `Requests in Queue` with corresponding scale up/down thresholds.
- Peak time window: choose From/To hours in CET.
- Months selection: grid of months; click to toggle (cells turn green when selected).
- PaaS options: Redis cache, queuing service, multi-zone, multi-region (defaults to Redis/Databricks/Apigee context).
- Environment selection: Dev/Stage/Prod.
- Deployment progress: mocked CircleCI pipeline with step timeline and logs.
- Post-deploy dev access: mocked Endpoint and API Key.
- Automated testing: select JMX file or folder; mock runner displays metrics and enables results download.
- Promotion: promote to Stage/Prod with independent progress and display stage/prod endpoints.
- Deployments view: shows a mocked list of recent deployments.
- Enterprise-grade dark theme for high contrast and readability.

User Guide / FAQ

- Quick Start
  - Provide GitLab repo URL or ECR image.
  - Pick engine, compute size, and autoscaling trigger (CPU or Queue).
  - Set CET peak hours (From/To) and choose months via the grid or Q1–Q4 quick-select.
  - Choose environment and Deploy; copy Dev endpoint/API key after completion.
  - Attach a JMX file/folder to run tests; download JSON results.
  - Promote to Stage/Prod when ready.

- FAQ
  - GitLab vs ECR: GitLab triggers a build; ECR uses a prebuilt container.
  - CPU vs Queue: CPU reacts to utilization; Queue reacts to backlog count.
  - CET Peak Time: Time window uses CET; scale-down can occur outside peak.
  - Months & Quarters: Toggle any month; Q1–Q4 bulk toggles Jan–Mar, Apr–Jun, Jul–Sep, Oct–Dec.
  - Real Integrations: Replace mocks in `assets/mockData.js`.

How to Integrate for Real

- Replace mocks in `assets/mockData.js`:
  - `simulatePipeline(...)` → call CircleCI API and your deployment orchestrations. Stream logs to the UI.
  - `simulateTest(...)` → invoke your load test service (e.g., JMeter harness) and return real metrics.
  - `fakeDeployments()` → fetch recent deployments from your backend.
- Wire environment-specific endpoints/API keys from your infra once the pipeline emits them.

Theme

- Enterprise-grade dark theme with neutral backgrounds, brighter text, and increased font size for readability.
- No theme toggle (light mode disabled for now).
- Brand palette (CSS variables) used for accents/buttons:
  - `--sky-blue: #8ecae6ff`
  - `--blue-green: #219ebcff`
  - `--prussian-blue: #023047ff`
  - `--selective-yellow: #ffb703ff`
  - `--ut-orange: #fb8500ff`
  - Mapped accents: `--primary` → `--ut-orange`, `--accent1` → `--sky-blue`, `--accent2` → `--blue-green`.

Notes

- All data is in-memory for demo purposes; nothing is persisted.
- File/folder selection for tests is browser-limited; results download is a generated JSON file.

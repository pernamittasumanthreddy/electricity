# Contributing to Smart Energy Consumption Prediction

## Branch & Pull Request Workflow
1. Branch off `main` using descriptive prefixes (`feat/`, `fix/`, `perf/`, `ci/`, `docs/`).
2. Keep commits focused and follow Conventional Commits (`feat(ml): ...`, `fix(api): ...`, `perf(frontend): ...`, `test: ...`, `docs: ...`).
3. Ensure all automated checks pass before opening a Pull Request:
   - Backend & ML pipeline tests: `pytest -v`
   - Frontend tests: `cd frontend && npm test`
   - Production type-check & build: `cd frontend && npm run build`
4. Open a Pull Request targeting `main` with a summary of changes and verification results.

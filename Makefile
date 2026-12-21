.PHONY: up-db down-db deploy check lint test build updatecheck update

# The project's Node (.nvmrc) through nvm – that version, else the newest
# installed of its major – as in the image, not the shell's default (Payload 4
# needs Node 24's module hooks). Without nvm: whatever node is on PATH.
# Worked out once; sub-makes inherit it.
ifndef PROJECT_NODE
PROJECT_NODE := $(shell [ -f .nvmrc ] && [ -s "$(HOME)/.nvm/nvm.sh" ] && . "$(HOME)/.nvm/nvm.sh" >/dev/null 2>&1 && v=$$(cat .nvmrc) && { nvm which "$$v" 2>/dev/null || nvm which "$${v%%.*}" 2>/dev/null; } | tail -1)
export PROJECT_NODE
ifneq ($(PROJECT_NODE),)
export PATH := $(dir $(PROJECT_NODE)):$(PATH)
endif
endif

# The local MongoDB for `pnpm dev` (docker-compose.dev.yml, port 27019) –
# start it before working, stop it when done. The data stays in its volume.
up-db:
	docker compose -f docker-compose.dev.yml up -d

down-db:
	docker compose -f docker-compose.dev.yml down

# The pipeline's checks (job `verify` in .github/workflows/deploy.yml) and the
# production build (as in the image; `next build` checks the types too),
# locally – each on its own too: `make lint`, `make test`, `make build`, all
# three: `make check`.
lint:
	@echo "→ lint"
	pnpm exec biome ci .

test:
	@echo "→ test"
	pnpm test

build:
	@echo "→ build"
	pnpm build

# One after the other – the first failure stops.
check:
	@echo "→ Node $$(node --version) ($$(command -v node))"
	@$(MAKE) --no-print-directory lint
	@$(MAKE) --no-print-directory test
	@$(MAKE) --no-print-directory build

# Next, React, Payload, Node and `pnpm audit` for THIS repo, read-only
# (scripts/updatecheck.mjs). Only warns: never fails, never changes anything.
# `make update` updates.
updatecheck:
	@node scripts/updatecheck.mjs || echo "⚠ updatecheck fehlgeschlagen – sonst nichts betroffen"

# The newest versions within their line (scripts/update.mjs): Next, React,
# Payload + @payloadcms/*, a pinned Node, the `pnpm audit` fixes the ranges
# allow – never a new major. Then `make check`.
# Commits nothing: look at `git diff`, commit, `make deploy`.
update:
	@if [ -n "$$(git status --porcelain)" ]; then \
		echo "✗ Working-Tree ist nicht sauber – erst committen, damit sich das Update sauber zurücknehmen lässt."; \
		git status --short; \
		exit 1; \
	fi; \
	BRANCH=$$(git rev-parse --abbrev-ref HEAD); \
	if [ "$$BRANCH" != "development" ]; then \
		echo "✗ Nicht auf development (aktuell: $$BRANCH). Abbruch."; \
		exit 1; \
	fi
	@node scripts/update.mjs
	@if [ -z "$$(git status --porcelain)" ]; then \
		echo "✓ Nichts geändert."; \
	else \
		$(MAKE) --no-print-directory check || { echo "✗ Checks nach dem Update fehlgeschlagen. Zurücknehmen: git checkout -- . && pnpm install"; exit 1; }; \
		echo "✓ Update geprüft. git diff ansehen, Release Notes lesen, committen, make deploy."; \
	fi
	@$(MAKE) --no-print-directory updatecheck

# Merges development → main (which deploys) and returns to development.
#   1. The working tree must be clean and on development: the checks test what
#      gets merged, and switching branches would drag changes along.
#   2. lint, test, build (`make check`) – a failure stops before anything is
#      pushed, minutes before the pipeline would fail on it.
#   3. Push development; check out main, pull, merge development, push.
#   4. Always back to development – even if the merge fails.
#   5. updatecheck – warnings only.
# $(MAKE) only ever stands on a recipe line of its own: make runs such lines
# even under `make -n` – inside the merge line, a dry run would deploy.
deploy:
	@set -e; \
	if [ -n "$$(git status --porcelain)" ]; then \
		echo "✗ Working-Tree ist nicht sauber. Bitte erst committen/stashen."; \
		git status --short; \
		exit 1; \
	fi; \
	START_BRANCH=$$(git rev-parse --abbrev-ref HEAD); \
	if [ "$$START_BRANCH" != "development" ]; then \
		echo "✗ Nicht auf development (aktuell: $$START_BRANCH). Abbruch."; \
		exit 1; \
	fi
	@$(MAKE) --no-print-directory check
	@set -e; \
	if [ -n "$$(git status --porcelain)" ]; then \
		echo "✗ Die Checks haben eingecheckte Dateien verändert. Abbruch:"; \
		git status --short; \
		exit 1; \
	fi; \
	echo "→ push development"; \
	git push origin development; \
	echo "→ checkout main + pull"; \
	if git show-ref --verify --quiet refs/heads/main; then \
		git checkout main; \
	elif git ls-remote --exit-code --heads origin main >/dev/null 2>&1; then \
		git checkout -b main --track origin/main; \
	else \
		echo "→ main gibt es noch nicht – wird aus development angelegt"; \
		git checkout -b main; \
	fi; \
	if git ls-remote --exit-code --heads origin main >/dev/null 2>&1; then \
		git pull --ff-only origin main; \
	fi; \
	echo "→ merge development → main"; \
	if git merge --no-edit development; then \
		echo "→ push main"; \
		git push -u origin main; \
		echo "✓ development nach main gemerged und gepusht."; \
	else \
		echo "✗ Merge-Konflikt. Bitte manuell lösen; kehre zu development zurück."; \
		git merge --abort || true; \
		git checkout development; \
		exit 1; \
	fi; \
	echo "→ zurück zu development"; \
	git checkout development
	@$(MAKE) --no-print-directory updatecheck

.PHONY: lint

lint:
	@docker compose --profile dev run --rm lint

.PHONY: frontend-test

frontend-test:
	@docker compose --profile test run --rm frontend-tests

.PHONY: install-hooks

install-hooks:
	@git config core.hooksPath .githooks
	@chmod +x .githooks/pre-commit
	@echo "Git hooks installed (core.hooksPath=.githooks)"

.PHONY: lint

lint:
	@docker compose --profile dev run --rm lint

.PHONY: install-hooks

install-hooks:
	@git config core.hooksPath .githooks
	@chmod +x .githooks/pre-commit
	@echo "Git hooks installed (core.hooksPath=.githooks)"

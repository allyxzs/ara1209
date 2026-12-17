.PHONY: build test demo grafico serve assets check clean
build:
	./bin/ara1209 --version
test:
	node --test tests/*.test.ts
demo:
	./bin/ara1209 demo
grafico:
	./bin/ara1209 grafico assets/grafico.svg
serve:
	./bin/ara1209 serve
assets:
	python3 tools/make_assets.py
check: test
	./bin/ara1209 grafico /tmp/ara1209-grafico-check.svg
	diff assets/grafico.svg /tmp/ara1209-grafico-check.svg
	./bin/ara1209 demo > /dev/null
	./bin/ara1209 simulate exemplo/cenarios.json > /dev/null
clean:
	rm -rf node_modules dist __pycache__ tools/__pycache__

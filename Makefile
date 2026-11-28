.DEFAULT_GOAL := help

# Sirve public/, la carpeta que se publica, en esta máquina para mirarla en el navegador.
# El puerto se puede cambiar al llamar: make up PORT=9000 (y el mismo PORT en make down).
HOST := 127.0.0.1
PORT ?= 37887

LANDING_URL := http://$(HOST):$(PORT)/
LANDING_DIR := $(dir $(abspath $(lastword $(MAKEFILE_LIST))))public
SERVER_PID_FILE := /tmp/nuvads-landing-$(PORT).pid
SERVER_LOG_FILE := /tmp/nuvads-landing-$(PORT).log

.PHONY: help up down

help:
	@printf '%s\n' \
		'make up    Levantar la landing en $(LANDING_URL)' \
		'make down  Bajar la landing.'

up:
	@if [ -f $(SERVER_PID_FILE) ] && kill -0 "$$(cat $(SERVER_PID_FILE))" 2>/dev/null; then \
		echo 'La landing ya estaba levantada en $(LANDING_URL)'; \
		exit 0; \
	fi; \
	nohup python3 -m http.server $(PORT) --bind $(HOST) --directory $(LANDING_DIR) > $(SERVER_LOG_FILE) 2>&1 & \
	echo "$$!" > $(SERVER_PID_FILE); \
	sleep 1; \
	if kill -0 "$$(cat $(SERVER_PID_FILE))" 2>/dev/null; then \
		echo 'Landing levantada en $(LANDING_URL)'; \
	else \
		echo 'No se pudo levantar la landing en el puerto $(PORT):'; \
		cat $(SERVER_LOG_FILE); \
		rm -f $(SERVER_PID_FILE); \
		exit 1; \
	fi

down:
	@if [ -f $(SERVER_PID_FILE) ] && kill "$$(cat $(SERVER_PID_FILE))" 2>/dev/null; then \
		echo 'Landing bajada.'; \
	else \
		echo 'La landing no estaba levantada.'; \
	fi; \
	rm -f $(SERVER_PID_FILE)

FROM redis:8-alpine@sha256:2bde1a2433be5f310d1be735ac9024348caee9e03de84e20f17bc324d8c04177
RUN apk add --no-cache --upgrade busybox=1.37.0-r31 busybox-binsh=1.37.0-r31 ssl_client=1.37.0-r31

# syntax=docker/dockerfile:1
# Scruple on StartOS: upstream scruple-gui (embedded node + wallet + miner)
# served to the browser via noVNC/websockify over Xvfb (software GL).
#
# Cross-compile layout: the build stage is pinned to the runner's native arch
# (--platform=$BUILDPLATFORM), so rustc NEVER runs under QEMU (emulated rustc
# segfaults). For the arm64 image we cross-compile with the Debian
# aarch64 GNU toolchain and produce real aarch64 ELF binaries; the runtime
# stage is the genuine arm64 base image.

# ---- build stage (always native to the runner) -----------------------------
FROM --platform=$BUILDPLATFORM debian:bookworm-slim AS build

ARG TARGETARCH

RUN apt-get update && apt-get install -y --no-install-recommends \
      build-essential cmake clang git curl pkg-config ca-certificates \
    && rm -rf /var/lib/apt/lists/*

# Cross toolchain for the arm64 image (native toolchain covers amd64).
RUN if [ "$TARGETARCH" = "arm64" ]; then \
      apt-get update && apt-get install -y --no-install-recommends \
        gcc-aarch64-linux-gnu g++-aarch64-linux-gnu libc6-dev-arm64-cross \
      && rm -rf /var/lib/apt/lists/*; \
    fi

RUN curl --proto '=https' --tlsv1.2 -sSf https://sh.rustup.rs \
      | sh -s -- -y --profile minimal --default-toolchain stable
ENV PATH=/root/.cargo/bin:$PATH

# Pin upstream source to a known commit; never build a moving HEAD.
ARG SCRUPLE_REF=b8d5cc69905a4afda8034f43a65a7e9d219ba89b
RUN git clone https://github.com/scruple-money/scruple /src \
    && cd /src && git checkout "$SCRUPLE_REF"

WORKDIR /src
# scruple-gui links the scruple crate (node+wallet+miner); the scruple CLI
# (wallet actions, RPC tooling) comes from the same workspace.
# CMake-based C++ deps (randomx) get the cross system settings via CMAKE_ARGS;
# cc-crate deps (sqisign) pick the compiler up from the CC/CXX target vars.
RUN set -eux; \
    OUT=target/release; \
    if [ "$TARGETARCH" = "arm64" ]; then \
      rustup target add aarch64-unknown-linux-gnu; \
      export CARGO_TARGET_AARCH64_UNKNOWN_LINUX_GNU_LINKER=aarch64-linux-gnu-gcc; \
      export CC_aarch64_unknown_linux_gnu=aarch64-linux-gnu-gcc; \
      export CXX_aarch64_unknown_linux_gnu=aarch64-linux-gnu-g++; \
      export CMAKE_ARGS="-DCMAKE_SYSTEM_NAME=Linux -DCMAKE_SYSTEM_PROCESSOR=aarch64"; \
      OUT=target/aarch64-unknown-linux-gnu/release; \
      cargo build --release --target aarch64-unknown-linux-gnu -p scruple-gui -p scruple; \
    else \
      cargo build --release -p scruple-gui -p scruple; \
    fi; \
    mkdir -p /out; \
    cp "$OUT/scruple-gui" "$OUT/scruple" /out/

# ---- runtime stage (per-target image, built by buildx) ---------------------
FROM debian:bookworm-slim

RUN apt-get update && apt-get install -y --no-install-recommends \
      xvfb x11vnc novnc websockify \
      python3-minimal \
      libgl1 libegl1 libgbm1 \
      libx11-6 libx11-xcb1 libxcb1 libxkbcommon0 libxkbcommon-x11-0 \
      libxcursor1 libxrandr2 libxi6 libxrender1 \
      xkb-data x11-xkb-utils openbox \
      fontconfig fonts-dejavu-core ca-certificates \
    && rm -rf /var/lib/apt/lists/* \
    && ln -s /usr/share/novnc/vnc.html /usr/share/novnc/index.html \
    && useradd --create-home --uid 1000 scruple

COPY --from=build /out/scruple-gui /usr/local/bin/scruple-gui
COPY --from=build /out/scruple /usr/local/bin/scruple
COPY docker_entrypoint.sh /usr/local/bin/entrypoint.sh
COPY docker/scruple-pool-proxy.py /usr/local/bin/scruple-pool-proxy.py
RUN chmod 0755 /usr/local/bin/entrypoint.sh /usr/local/bin/scruple-gui /usr/local/bin/scruple /usr/local/bin/scruple-pool-proxy.py

# Container starts as root BY DESIGN: StartOS mounts volume roots root-owned,
# so the entrypoint must mkdir/chown /data/<network> before dropping to the
# unprivileged `scruple` user (which owns every runtime file — the wallet
# actions exec as the same user in subcontainers).
WORKDIR /data
EXPOSE 6901 18339
ENTRYPOINT ["/usr/local/bin/entrypoint.sh"]

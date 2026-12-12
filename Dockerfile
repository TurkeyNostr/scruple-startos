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

# Rust toolchain PINNED to a specific stable (feedback 2026-12-13: builds must
# be reproducible — a moving "stable" means a later rebuild uses a different
# compiler). Upstream has no rust-toolchain.toml and declares no rust-version
# minimum (edition 2021); 1.101.0 is the stable line v0.0.7's CI builds used.
ARG RUST_VERSION=1.101.0
RUN curl --proto '=https' --tlsv1.2 -sSf https://sh.rustup.rs \
      | sh -s -- -y --profile minimal --default-toolchain "$RUST_VERSION"
ENV PATH=/root/.cargo/bin:$PATH

# Pin upstream source to a known commit; never build a moving HEAD.
# Upstream v0.0.6 (2026-12-09). Bump reviewed: crypto.rs/wallet.rs = Zeroizing
# hygiene only (format compatible); rpc.rs = optional static token, cookie still
# default (allowlist proxy unchanged); pool.rs ships as-is (option 2).
# Upstream pin: RELEASE TAGS ONLY (policy 2026-12-13, user decision) — never
# moving HEAD. v0.0.7 delta reviewed 2026-12-13: security PRs #41/#42 (P0/P1
# node/RPC/miner/multisig + Phase-3 P2 P2P/chain/wallet/pool/CI), GUI overhaul
# PR #34, release chores. crypto.rs/types.rs/codec.rs ZERO drift vs v0.0.6;
# wallet.rs PartialTx changes additive-only (4 MiB cap, sig-count cap,
# dup-sig-entry rejection, signer-slot caps) — wire format + sighash unchanged.
ARG SCRUPLE_REF=3a92cb1f1657b0bc10237f4e6d85651565ebb11e
RUN git clone https://github.com/scruple-money/scruple /src \
    && cd /src && git checkout "$SCRUPLE_REF"

# Packaging patches on top of the pin. Currently: save an imported wallet to
# disk BEFORE the UI-thread rescan, so a restart during that (minutes-long on
# slow hardware) window can never lose the imported seed phrase.
COPY patches/ /tmp/patches/
RUN cd /src && git apply --check /tmp/patches/*.patch \
    && git apply /tmp/patches/*.patch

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

ARG TARGETARCH

RUN apt-get update && apt-get install -y --no-install-recommends \
      ca-certificates curl \
      python3-minimal \
      libgl1 libegl1 libgbm1 \
      libx11-6 libx11-xcb1 libxcb1 libxkbcommon0 libxkbcommon-x11-0 \
      libxcursor1 libxrandr2 libxi6 libxrender1 \
      openbox \
      fontconfig fonts-dejavu-core xfonts-base \
    && rm -rf /var/lib/apt/lists/* \
    && useradd --create-home --uid 1000 scruple

# KasmVNC 1.5.2: a full X server (Xkasmvnc) with an integrated websocket
# streaming client. Replaces the Xvfb + x11vnc + websockify + noVNC stack and
# fixes both web-UI papercuts at once: the browser client syncs the clipboard
# in BOTH directions (over plain http, no secure-origin requirement — the
# Clipboard API is never involved) and the session is password-protected.
# The deb's Depends pull x11-xkb-utils, xkb-data, xauth, procps, ssl-cert and
# the perl config stack automatically.
# NOTE: the Xvnc binary does NOT read kasmvnc.yaml — that's the perl
# kasmvncserver wrapper's job. We launch Xkasmvnc directly (entrypoint is the
# supervisor), so every non-default setting is passed as a CLI flag there.
# The deb download is CHECKSUM-PINNED (feedback 2026-12-13: a swapped or
# tampered release asset would otherwise land in the image unverified).
ARG KASMVNC_SHA256_AMD64=5f4bfda43e89178782eac37ae463b1d95d16ac5e45da8b7989ec75404e764993
ARG KASMVNC_SHA256_ARM64=b847429cbcf95736fdd5c3be682eea38cae4d689f012eec9c2d5f221b175d1c2
RUN curl -fL -o /tmp/kasmvnc.deb \
      "https://github.com/kasmtech/KasmVNC/releases/download/v1.5.2/kasmvncserver_debian_bookworm_1.5.2_${TARGETARCH}.deb" \
    && case "$TARGETARCH" in \
         amd64) EXPECTED="$KASMVNC_SHA256_AMD64" ;; \
         arm64) EXPECTED="$KASMVNC_SHA256_ARM64" ;; \
         *) echo "unsupported TARGETARCH $TARGETARCH" >&2; exit 1 ;; \
       esac \
    && echo "$EXPECTED  /tmp/kasmvnc.deb" | sha256sum -c - \
    && apt-get update && apt-get install -y --no-install-recommends /tmp/kasmvnc.deb \
    && rm -rf /var/lib/apt/lists/* /tmp/kasmvnc.deb

COPY --from=build /out/scruple-gui /usr/local/bin/scruple-gui
COPY --from=build /out/scruple /usr/local/bin/scruple
COPY docker_entrypoint.sh /usr/local/bin/entrypoint.sh
COPY docker/scruple-pool-proxy.py /usr/local/bin/scruple-pool-proxy.py
COPY docker/webui-setup.py /usr/local/bin/webui-setup.py
RUN chmod 0755 /usr/local/bin/entrypoint.sh /usr/local/bin/scruple-gui /usr/local/bin/scruple /usr/local/bin/scruple-pool-proxy.py /usr/local/bin/webui-setup.py

# Container starts as root BY DESIGN: StartOS mounts volume roots root-owned,
# so the entrypoint must mkdir/chown /data/<network> before dropping to the
# unprivileged `scruple` user (which owns every runtime file — the wallet
# actions exec as the same user in subcontainers).
WORKDIR /data
EXPOSE 6901 18339
ENTRYPOINT ["/usr/local/bin/entrypoint.sh"]

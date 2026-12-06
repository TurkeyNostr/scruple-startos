# syntax=docker/dockerfile:1
# Scruple on StartOS: upstream scruple-gui (embedded node + wallet + miner)
# served to the browser via noVNC/websockify over Xvfb (software GL).

# ---- build stage -----------------------------------------------------------
FROM debian:bookworm-slim AS build

RUN apt-get update && apt-get install -y --no-install-recommends \
      build-essential cmake clang git curl pkg-config ca-certificates \
    && rm -rf /var/lib/apt/lists/*

RUN curl --proto '=https' --tlsv1.2 -sSf https://sh.rustup.rs \
      | sh -s -- -y --profile minimal --default-toolchain stable
ENV PATH=/root/.cargo/bin:$PATH

# Pin upstream source to a known commit; never build a moving HEAD.
ARG SCRUPLE_REF=bcfbfa4a721fc7149b3f1bb78699e5bd4e9b71b7
RUN git clone https://github.com/scruple-money/scruple /src \
    && cd /src && git checkout "$SCRUPLE_REF"

WORKDIR /src
# scruple-gui links the scruple crate (node+wallet+miner); the scruple CLI
# (wallet actions, RPC tooling) comes from the same workspace.
RUN cargo build --release -p scruple-gui -p scruple

# ---- runtime stage ---------------------------------------------------------
FROM debian:bookworm-slim

RUN apt-get update && apt-get install -y --no-install-recommends \
      xvfb x11vnc novnc websockify \
      libgl1 libegl1 libgbm1 \
      libx11-6 libxcb1 libxkbcommon0 libxkbcommon-x11-0 \
      fontconfig fonts-dejavu-core ca-certificates \
    && rm -rf /var/lib/apt/lists/* \
    && ln -s /usr/share/novnc/vnc.html /usr/share/novnc/index.html \
    && useradd --create-home --uid 1000 scruple

COPY --from=build /src/target/release/scruple-gui /usr/local/bin/scruple-gui
COPY --from=build /src/target/release/scruple /usr/local/bin/scruple
COPY docker_entrypoint.sh /usr/local/bin/entrypoint.sh
RUN chmod 0755 /usr/local/bin/entrypoint.sh /usr/local/bin/scruple-gui /usr/local/bin/scruple

USER scruple
WORKDIR /data
EXPOSE 6901
ENTRYPOINT ["/usr/local/bin/entrypoint.sh"]

# arm cross-compile lives in the Dockerfile: the build stage runs natively on
# the runner (--platform=$BUILDPLATFORM) with the Debian aarch64 GNU toolchain,
# so QEMU never executes rustc. arm64 runtime deps install in the arm64 final
# stage (light apt work under QEMU, no compilation).
TARGETS := x86 arm
ARCHES := x86 arm
# overrides to s9pk.mk must precede the include statement
include node_modules/@start9labs/start-sdk/s9pk.mk

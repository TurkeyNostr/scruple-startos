# arm target disabled until the Dockerfile cross-compiles to aarch64 natively —
# QEMU-emulated rustc segfaults (and RandomX C++ under emulation would take hours).
# Re-add 'arm' once the cross-compile pass lands; manifest arch already lists x86_64 only.
TARGETS := x86
ARCHES := x86 arm
# overrides to s9pk.mk must precede the include statement
include node_modules/@start9labs/start-sdk/s9pk.mk

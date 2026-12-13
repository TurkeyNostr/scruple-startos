import { setupManifest } from '@start9labs/start-sdk';
import { long, short } from './i18n';
export const manifest = setupManifest({
    id: 'scruple',
    title: 'Scruple',
    license: 'MIT',
    packageRepo: 'https://github.com/TurkeyNostr/scruple-startos',
    upstreamRepo: 'https://github.com/scruple-money/scruple',
    marketingUrl: 'https://scruple.money',
    donationUrl: null,
    description: { short, long },
    // Node chainstate + .cookie + encrypted wallet.json; mounted at /data.
    volumes: ['main'],
    // Built from the root Dockerfile (upstream source, pinned commit).
    // amd64: native build. aarch64: native-runner cross-compile via the Debian
    // aarch64 GNU toolchain (QEMU never runs rustc — it segfaults emulated).
    images: {
        main: {
            source: { dockerBuild: {} },
            arch: ['x86_64', 'aarch64'],
        },
    },
});

import { setupManifest } from '@start9labs/start-sdk'
import { long, short } from './i18n'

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
  // aarch64 added after the x86_64 image proves out — RandomX C++ cross-compile
  // is the hard part and gets its own pass.
  images: {
    main: {
      source: { dockerBuild: {} },
      arch: ['x86_64'],
    },
  },
})

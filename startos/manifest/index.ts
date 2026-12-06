import { setupManifest } from '@start9labs/start-sdk'
import { long, short } from './i18n'

export const manifest = setupManifest({
  id: 'scruple',
  title: 'Scruple',
  license: 'MIT', // TODO: match the upstream project's license
  packageRepo: 'https://github.com/TurkeyNostr/scruple-startos',
  upstreamRepo: 'https://github.com/scruple-money/scruple',
  marketingUrl: 'https://scruple.money',
  donationUrl: null,
  description: { short, long },
  // 'example-volume' is an arbitrary id — name volumes whatever suits the
  // service. It must match the volumeId mounted in startos/main.ts and the
  // volume backed up in startos/backups.ts.
  volumes: ['example-volume'],
  images: {
    // 'example-image' is an arbitrary id — it must match the imageId used in
    // startos/main.ts. TODO: replace the hello-world image with your service's
    // image — set dockerTag (or add a Dockerfile) and rename this key.
    'example-image': {
      source: { dockerTag: 'ghcr.io/start9labs/hello-world:2.0.0' },
      arch: ['x86_64', 'aarch64'],
    },
  },
})

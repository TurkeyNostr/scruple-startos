import { IMPOSSIBLE, VersionInfo } from '@start9labs/start-sdk'

export const current = VersionInfo.of({
  version: '0.1.2:0',
  releaseNotes: {
    en_US:
      'Upstream v0.0.7: major security hardening round — node, RPC, miner and multisig CLI/GUI fixes (P0/P1), deep P2P/chain/wallet/pool/CI hardening, and a streamlined desktop GUI. Existing wallets upgrade in place — sideload over the top, never uninstall.',
    es_ES:
      'Upstream v0.0.7: gran ronda de endurecimiento de seguridad — correcciones de nodo, RPC, minero y CLI/GUI de multifirma (P0/P1), endurecimiento profundo de P2P/cadena/billetera/pool/CI y una GUI de escritorio renovada. Las billeteras existentes se actualizan en el sitio — instala encima, nunca desinstales.',
    de_DE:
      'Upstream v0.0.7: große Sicherheits-Härtungsrunde — Fehlerbehebungen an Node, RPC, Miner und Multisig-CLI/GUI (P0/P1), tiefgehende Härtung von P2P/Chain/Wallet/Pool/CI sowie ein überarbeitetes Desktop-GUI. Bestehende Wallets werden direkt aktualisiert — darüber installieren, nie deinstallieren.',
    pl_PL:
      'Upstream v0.0.7: duża runda utwardzania bezpieczeństwa — poprawki węzła, RPC, koparki oraz CLI/GUI multisig (P0/P1), pogłębione utwardzenie P2P/łańcucha/portfela/puli/CI i odświeżone GUI. Istniejące portfele aktualizują się w miejscu — instaluj na wierzchu, nigdy nie odinstalowuj.',
    fr_FR:
      'Upstream v0.0.7 : grande vague de durcissement de sécurité — correctifs nœud, RPC, mineur et CLI/GUI multisig (P0/P1), durcissement approfondi P2P/chaîne/portefeuille/pool/CI et une GUI de bureau repensée. Les portefeuilles existants se mettent à jour sur place — réinstallez par-dessus, ne désinstallez jamais.',
  },
  migrations: {
    up: async ({ effects }) => {},
    down: IMPOSSIBLE,
  },
})

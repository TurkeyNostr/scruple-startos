import { IMPOSSIBLE, VersionInfo } from '@start9labs/start-sdk'

export const current = VersionInfo.of({
  version: '0.1.1:0',
  releaseNotes: {
    en_US:
      'Upstream v0.0.6: SQIsign non-fork hardening, hardened key memory (zeroization), optional static RPC token for LAN setups, LAN mining improvements, and pool-mining support ships as-is. Package fixes: your chosen web login is now honored everywhere, and first-run setup is robust on fresh volumes.',
    es_ES:
      'Upstream v0.0.6: endurecimiento de no bifurcación de SQIsign, memoria de claves reforzada (zeroization), token RPC estático opcional para redes LAN, mejoras de minería LAN y el soporte de minería en pool se envía tal cual. Correcciones del paquete: tu login web elegido ahora se respeta en todas partes y la primera configuración es robusta en volúmenes nuevos.',
    de_DE:
      'Upstream v0.0.6: SQIsign-Non-Fork-Härtung, gehärteter Schlüsselspeicher (Zeroization), optionaler statischer RPC-Token für LAN-Setups, LAN-Mining-Verbesserungen; das Pool-Mining wird unverändert ausgeliefert. Paket-Fixes: Der gewählte Web-Login wird jetzt überall akzeptiert und die Ersteinrichtung läuft auch auf frischen Volumes robust.',
    pl_PL:
      'Upstream v0.0.6: utwardzenie SQIsign (non-fork), wzmocniona pamięć kluczy (zeroization), opcjonalny statyczny token RPC dla sieci LAN, ulepszenia kopania w LAN; obsługa puli dostarczana bez zmian. Poprawki pakietu: wybrany login działa teraz wszędzie, a pierwsza konfiguracja jest odporna na świeże wolumeny.',
    fr_FR:
      'Upstream v0.0.6 : durcissement anti-bifurcation SQIsign, mémoire des clés sécurisée (zeroization), jeton RPC statique optionnel pour les réseaux LAN, améliorations du minage LAN ; le support des pools est livré tel quel. Corrections du paquet : le login web choisi est désormais honoré partout et la première configuration est robuste sur des volumes vierges.',
  },
  migrations: {
    up: async ({ effects }) => {},
    down: IMPOSSIBLE,
  },
})

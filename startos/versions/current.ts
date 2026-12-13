import { IMPOSSIBLE, VersionInfo } from '@start9labs/start-sdk'

export const current = VersionInfo.of({
  version: '0.1.3:0',
  releaseNotes: {
    en_US:
      'Package hardening from external review: KasmVNC download now checksum-pinned (SHA-256 verified at build), Rust toolchain pinned to 1.101.0 for reproducible builds, stale plaintext passphrase file from old versions is cleaned up automatically, and the README gains a Security Notes section (hot-wallet reality, plain-HTTP LAN warning, miner CPU guidance). New: the web UI login is now generated at install (Wasabi StartOS-package style) — the interface is password-protected from first boot, view it under the new Show Web UI Credentials action. Upstream stays v0.0.7.',
    es_ES:
      'Endurecimiento del paquete a partir de una revisión externa: la descarga de KasmVNC ahora está fijada por suma de verificación (SHA-256 comprobado en la compilación), la toolchain de Rust fijada a 1.101.0 para compilaciones reproducibles, el archivo de frase de contraseña en texto plano de versiones antiguas se limpia automáticamente, y el README incluye una sección de Notas de Seguridad (realidad de billetera caliente, aviso de HTTP plano en LAN, guía de CPU del minero). Nuevo: el inicio de sesión de la interfaz web ahora se genera al instalar (al estilo del paquete Wasabi para StartOS): la interfaz está protegida por contraseña desde el primer arranque; consúltalo en la nueva acción Mostrar credenciales de la interfaz web. Upstream sigue en v0.0.7.',
    de_DE:
      'Pakethärtung aus externem Review: KasmVNC-Download jetzt mit Prüfsumme verankert (SHA-256 beim Build geprüft), Rust-Toolchain auf 1.101.0 festgelegt für reproduzierbare Builds, veraltete Klartext-Passphrase-Datei alter Versionen wird automatisch entfernt, und das README erhält einen Sicherheitshinweis-Abschnitt (Hot-Wallet-Realität, Klartext-HTTP-Warnung im LAN, Miner-CPU-Hinweise). Neu: Die Web-UI-Anmeldung wird jetzt bei der Installation erzeugt (im Stil des Wasabi-StartOS-Pakets) – die Oberfläche ist ab dem ersten Start passwortgeschützt; einsehbar über die neue Aktion Web-UI-Anmeldedaten anzeigen. Upstream bleibt v0.0.7.',
    pl_PL:
      'Utwardzenie pakietu po zewnętrznej recenzji: pobieranie KasmVNC teraz z przypiętą sumą kontrolną (SHA-256 weryfikowane przy budowie), toolchain Rust przypięty do 1.101.0 dla odtwarzalnych buildów, nieaktualny plik z hasłem w jawnym tekście ze starych wersji jest automatycznie usuwany, a README zyskało sekcję Uwagi Bezpieczeństwa (rzeczywistość portfela hot, ostrzeżenie o jawnym HTTP w LAN, wskazówki CPU koparki). Nowość: login interfejsu WWW jest teraz generowany przy instalacji (w stylu pakietu Wasabi dla StartOS) — interfejs jest chroniony hasłem od pierwszego uruchomienia; zobacz go w nowej akcji Pokaż dane logowania interfejsu WWW. Upstream bez zmian — v0.0.7.',
    fr_FR:
      'Durcissement du paquet issu d’une revue externe : téléchargement de KasmVNC désormais épinglé par somme de contrôle (SHA-256 vérifié à la construction), toolchain Rust épinglée à 1.101.0 pour des builds reproductibles, nettoyage automatique du fichier de phrase secrète en clair des anciennes versions, et une section Notes de sécurité dans le README (réalité hot wallet, avertissement HTTP en clair sur le LAN, conseils CPU du mineur). Nouveau : l’identifiant de l’interface web est désormais généré à l’installation (à la manière du paquet Wasabi pour StartOS) — l’interface est protégée par mot de passe dès le premier démarrage ; consultez-le via la nouvelle action Afficher les identifiants de l’interface web. Upstream reste en v0.0.7.',
  },
  migrations: {
    up: async ({ effects }) => {},
    down: IMPOSSIBLE,
  },
})

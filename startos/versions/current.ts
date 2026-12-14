import { IMPOSSIBLE, VersionInfo } from '@start9labs/start-sdk'

export const current = VersionInfo.of({
  version: '0.1.4:0',
  releaseNotes: {
    en_US:
      'Bug fix from the first external tester (issue #1): the "Set Web UI Login" action wrote your new login where the service never looked, so the change was lost on restart and "Show Web UI Credentials" displayed a password the interface rejected. Both now use one shared credential file; existing installs migrate automatically and keep the login that currently works. From issue #2: the package is now signed with a single stable developer key — StartOS shows the same signer on every release from now on (v0.1.0–v0.1.3 each used a throwaway per-build key) — and every release also ships a detached minisign signature (see VERIFY.md). Upstream stays v0.0.7.',
    es_ES:
      'Corrección de error del primer probador externo (issue #1): la acción "Set Web UI Login" escribía tu nueva contraseña donde el servicio nunca la buscaba, por lo que el cambio se perdía al reiniciar y "Show Web UI Credentials" mostraba una contraseña que la interfaz rechazaba. Ahora ambos usan un único archivo de credenciales; las instalaciones existentes se migran automáticamente y conservan la contraseña que funciona actualmente. Por el issue #2: el paquete ahora se firma con una clave de desarrollador estable única — StartOS mostrará el mismo firmante en cada versión (v0.1.0–v0.1.3 usaban una clave desechable por compilación) — y cada versión incluye una firma minisign separada (ver VERIFY.md). Upstream sigue en v0.0.7.',
    de_DE:
      'Fehlerbehebung vom ersten externen Tester (Issue #1): Die Aktion „Set Web UI Login“ schrieb die neue Anmeldung dorthin, wo der Dienst nie nachsah — die Änderung ging beim Neustart verloren und „Show Web UI Credentials“ zeigte ein Passwort, das die Oberfläche ablehnte. Beide verwenden nun eine gemeinsame Anmeldedatei; bestehende Installationen migrieren automatisch und behalten die aktuell funktionierende Anmeldung. Zu Issue #2: Das Paket wird jetzt mit einem einzigen stabilen Entwicklerschlüssel signiert — StartOS zeigt bei jeder Version denselben Unterzeichner (v0.1.0–v0.1.3 nutzten jeweils einen Wegwerfschlüssel pro Build) — und jede Version enthält zusätzlich eine getrennte Minisign-Signatur (siehe VERIFY.md). Upstream bleibt v0.0.7.',
    pl_PL:
      'Poprawka błędu od pierwszego zewnętrznego testera (issue #1): akcja „Set Web UI Login” zapisywała nowy login tam, gdzie usługa nigdy nie zaglądała — zmiana ginęła po restarcie, a „Show Web UI Credentials” pokazywało hasło odrzucane przez interfejs. Obie czynności używają teraz jednego wspólnego pliku poświadczeń; istniejące instalacje migrują się automatycznie i zachowują aktualnie działający login. Dotyczące issue #2: pakiet jest teraz podpisywany jednym stabilnym kluczem dewelopera — StartOS pokazuje tego samego sygnatariusza w każdej wersji (v0.1.0–v0.1.3 używały klucza jednorazowego dla każdego builda) — a każda wersja zawiera też odłączony podpis minisign (patrz VERIFY.md). Upstream bez zmian — v0.0.7.',
    fr_FR:
      'Correction d’un bug signalé par le premier testeur externe (issue #1) : l’action « Set Web UI Login » écrivait votre nouvel identifiant à un endroit que le service ne consultait jamais — la modification était perdue au redémarrage et « Show Web UI Credentials » affichait un mot de passe rejeté par l’interface. Les deux utilisent désormais un fichier d’identifiants commun ; les installations existantes migrent automatiquement et conservent l’identifiant qui fonctionne actuellement. Concernant l’issue #2 : le paquet est désormais signé avec une clé de développeur stable et unique — StartOS affichera le même signataire à chaque version (v0.1.0–v0.1.3 utilisaient une clé jetable par build) — et chaque version embarque aussi une signature minisign détachée (voir VERIFY.md). Upstream reste en v0.0.7.',
  },
  migrations: {
    up: async ({ effects }) => {},
    down: IMPOSSIBLE,
  },
})

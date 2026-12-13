import { IMPOSSIBLE, VersionInfo } from '@start9labs/start-sdk';
export const current = VersionInfo.of({
    version: '0.1.0:0',
    releaseNotes: {
        en_US: 'First public test release. Password-protected streaming GUI — you set your own web login on first install. Wallet imports now save the seed before the background rescan, with progress in the service log ([wallet] lines).',
        es_ES: 'Primera versión de prueba pública. GUI en streaming protegida con contraseña: eliges tu propio login al instalar por primera vez. La importación de billeteras ahora guarda la semilla antes del reescaneo en segundo plano, con progreso en el registro del servicio (líneas [wallet]).',
        de_DE: 'Erste öffentliche Testversion. Passwortgeschützte Streaming-GUI — der eigene Web-Login wird bei der Erstinbetriebnahme gesetzt. Der Wallet-Import speichert die Seed jetzt vor dem Hintergrund-Rescan; der Fortschritt steht im Dienstprotokoll ([wallet]-Zeilen).',
        pl_PL: 'Pierwsza publiczna wersja testowa. Chroniony hasłem GUI ze streamingiem — własny login ustawiasz przy pierwszej instalacji. Import portfela zapisuje teraz frazę przed skanem w tle, a postęp widać w dzienniku usługi (linie [wallet]).',
        fr_FR: 'Première version de test publique. Interface en streaming protégée par mot de passe — vous choisissez votre login web à la première installation. L’import de portefeuille enregistre désormais la phrase avant le rescan en arrière-plan, avec la progression dans le journal du service (lignes [wallet]).',
    },
    migrations: {
        up: async ({ effects }) => { },
        down: IMPOSSIBLE,
    },
});

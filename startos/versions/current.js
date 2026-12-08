import { IMPOSSIBLE, VersionInfo } from '@start9labs/start-sdk';
export const current = VersionInfo.of({
    version: '0.1.0:0',
    releaseNotes: {
        en_US: 'KasmVNC streaming: two-way clipboard sync (highlight text to copy it out) and a password-protected web UI. Login is in the service log under [diag].',
        es_ES: 'Streaming con KasmVNC: portapapeles bidireccional (resalta el texto para copiarlo) e interfaz web protegida con contraseña. El login está en el registro del servicio, bajo [diag].',
        de_DE: 'KasmVNC-Streaming: Zweiwege-Zwischenablage (Text markieren zum Kopieren) und passwortgeschütztes Web-UI. Die Anmeldung steht im Dienstprotokoll unter [diag].',
        pl_PL: 'Streaming KasmVNC: dwukierunkowy schowek (zaznacz tekst, aby go skopiować) oraz interfejs chroniony hasłem. Dane logowania w dzienniku usługi, pod [diag].',
        fr_FR: 'Streaming KasmVNC : presse-papiers bidirectionnel (surlignez le texte pour le copier) et interface web protégée par mot de passe. Identifiants dans le journal du service, sous [diag].',
    },
    migrations: {
        up: async ({ effects }) => { },
        down: IMPOSSIBLE,
    },
});

/**
 * patch-manifest.js — coloca as permissões no AndroidManifest.xml
 *
 * O GitHub Actions cria a pasta android/ do zero (npx cap add android),
 * então o AndroidManifest.xml nasce sem as permissões. Este script
 * adiciona as permissões que o WispChat precisa: internet, microfone,
 * câmera e acesso às fotos/vídeos/áudios do celular.
 *
 * Pode rodar quantas vezes quiser: se a permissão já estiver lá,
 * ele não duplica.
 *
 * Uso: node scripts/patch-manifest.js [caminho-do-manifest]
 */
const fs = require('fs');

const manifestPath = process.argv[2] || 'android/app/src/main/AndroidManifest.xml';

const PERMISSIONS = [
  'android.permission.INTERNET',
  'android.permission.RECORD_AUDIO',
  'android.permission.MODIFY_AUDIO_SETTINGS',
  'android.permission.CAMERA',
  'android.permission.POST_NOTIFICATIONS',
  'android.permission.READ_MEDIA_IMAGES',
  'android.permission.READ_MEDIA_VIDEO',
  'android.permission.READ_MEDIA_AUDIO',
  'android.permission.READ_EXTERNAL_STORAGE',
];

const FEATURES = [
  '<uses-feature android:name="android.hardware.camera" android:required="false" />',
  '<uses-feature android:name="android.hardware.microphone" android:required="false" />',
];

let xml = fs.readFileSync(manifestPath, 'utf8');
let changed = false;

for (const perm of PERMISSIONS) {
  if (!xml.includes(`android:name="${perm}"`)) {
    const line = `    <uses-permission android:name="${perm}" />\n`;
    xml = xml.replace('</manifest>', line + '</manifest>');
    changed = true;
  }
}

// WRITE_EXTERNAL_STORAGE só vale até o Android 9 (API 28)
if (!xml.includes('android.permission.WRITE_EXTERNAL_STORAGE')) {
  const line =
    '    <uses-permission android:name="android.permission.WRITE_EXTERNAL_STORAGE"\n' +
    '        android:maxSdkVersion="28" />\n';
  xml = xml.replace('</manifest>', line + '</manifest>');
  changed = true;
}

for (const feature of FEATURES) {
  if (!xml.includes(feature)) {
    xml = xml.replace('</manifest>', '    ' + feature + '\n</manifest>');
    changed = true;
  }
}

if (changed) {
  fs.writeFileSync(manifestPath, xml);
  console.log('Permissões adicionadas no AndroidManifest.xml');
} else {
  console.log('Permissões já estavam no AndroidManifest.xml, nada a mudar');
}

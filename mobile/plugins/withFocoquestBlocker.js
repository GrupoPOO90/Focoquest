const fs = require('node:fs');
const path = require('node:path');
const { withAndroidManifest, withDangerousMod, createRunOncePlugin } = require('expo/config-plugins');

const ACCESSIBILITY_XML = `<?xml version="1.0" encoding="utf-8"?>
<accessibility-service xmlns:android="http://schemas.android.com/apk/res/android"
    android:accessibilityEventTypes="typeWindowStateChanged|typeWindowContentChanged|typeViewTextChanged"
    android:accessibilityFeedbackType="feedbackGeneric"
    android:accessibilityFlags="flagReportViewIds"
    android:notificationTimeout="100"
    android:canRetrieveWindowContent="true"
    android:description="@string/focoquest_accessibility_description" />
`;

function withFocoquestBlocker(config) {
  config = withAndroidManifest(config, (mod) => {
    const manifest = mod.modResults.manifest;
    manifest['uses-permission'] = manifest['uses-permission'] || [];
    for (const name of ['android.permission.PACKAGE_USAGE_STATS']) {
      if (!manifest['uses-permission'].some((permission) => permission.$['android:name'] === name)) {
        manifest['uses-permission'].push({ $: { 'android:name': name } });
      }
    }

    manifest.queries = manifest.queries || [];
    if (!manifest.queries.some((query) => query.intent)) {
      manifest.queries.push({
        intent: [{
          action: [{ $: { 'android:name': 'android.intent.action.MAIN' } }],
          category: [{ $: { 'android:name': 'android.intent.category.LAUNCHER' } }]
        }]
      });
    }

    const application = manifest.application?.[0];
    if (!application) throw new Error('FocoQuest: AndroidManifest sem application.');
    application.$['android:usesCleartextTraffic'] = process.env.EXPO_PUBLIC_API_URL?.startsWith('https://') ? 'false' : 'true';
    application.service = application.service || [];
    const serviceName = 'expo.modules.focoquestblocker.FocoquestAccessibilityService';
    if (!application.service.some((service) => service.$['android:name'] === serviceName)) {
      application.service.push({
        $: {
          'android:name': serviceName,
          'android:label': 'FocoQuest - bloqueio de apps',
          'android:description': '@string/focoquest_accessibility_description',
          'android:permission': 'android.permission.BIND_ACCESSIBILITY_SERVICE',
          'android:exported': 'true'
        },
        'intent-filter': [{
          action: [{ $: { 'android:name': 'android.accessibilityservice.AccessibilityService' } }]
        }],
        'meta-data': [{
          $: {
            'android:name': 'android.accessibilityservice',
            'android:resource': '@xml/focoquest_accessibility_service'
          }
        }]
      });
    }
    return mod;
  });

  config = withDangerousMod(config, ['android', async (mod) => {
    const xmlDir = path.join(mod.modRequest.platformProjectRoot, 'app/src/main/res/xml');
    fs.mkdirSync(xmlDir, { recursive: true });
    fs.writeFileSync(path.join(xmlDir, 'focoquest_accessibility_service.xml'), ACCESSIBILITY_XML);
    const valuesDir = path.join(mod.modRequest.platformProjectRoot, 'app/src/main/res/values');
    fs.mkdirSync(valuesDir, { recursive: true });
    const stringsPath = path.join(valuesDir, 'strings.xml');
    const description = 'Detecta o app em primeiro plano e, em navegadores compatíveis, consulta o endereço visível para aplicar bloqueios de sites e palavras-chave. Não lê o conteúdo das páginas.';
    let stringsXml = fs.existsSync(stringsPath) ? fs.readFileSync(stringsPath, 'utf8') : '<resources>\n</resources>\n';
    if (stringsXml.includes('name="focoquest_accessibility_description"')) {
      stringsXml = stringsXml.replace(/<string name="focoquest_accessibility_description">[^<]*<\/string>/, `<string name="focoquest_accessibility_description">${description}</string>`);
    } else {
      stringsXml = stringsXml.replace('</resources>', `  <string name="focoquest_accessibility_description">${description}</string>\n</resources>`);
    }
    fs.writeFileSync(stringsPath, stringsXml);
    return mod;
  }]);

  return config;
}

module.exports = createRunOncePlugin(withFocoquestBlocker, 'with-focoquest-blocker', '1.0.0');

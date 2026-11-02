/**
 * Detección de secretos en artefactos generados.
 */

const SECRET_PATTERNS = [
  { name: 'aws_key', re: /AKIA[0-9A-Z]{16}/ },
  { name: 'private_key', re: /-----BEGIN (RSA |OPENSSH |EC )?PRIVATE KEY-----/ },
  { name: 'generic_password_assign', re: /password\s*[:=]\s*['"][^'"]{8,}['"]/i },
  { name: 'api_key_assign', re: /api[_-]?key\s*[:=]\s*['"][A-Za-z0-9_\-]{16,}['"]/i },
  { name: 'bearer', re: /Bearer\s+[A-Za-z0-9\-._~+/]+=*/ },
];

/**
 * Escanea un string JSON/texto y reporta coincidencias sospechosas.
 * Ignora valores de demo conocidos del proyecto (admin@fleet.local / demo123 en docs).
 */
export function scanForSecrets(text, { allowDemo = true } = {}) {
  let hay = text;
  if (allowDemo) {
    hay = hay
      .replaceAll('admin@fleet.local', '[demo-email]')
      .replaceAll('demo123', '[demo-password]');
  }
  const hits = [];
  for (const { name, re } of SECRET_PATTERNS) {
    if (re.test(hay)) hits.push(name);
  }
  return hits;
}

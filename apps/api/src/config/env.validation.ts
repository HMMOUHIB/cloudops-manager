// Fail fast at boot when the configuration is unsafe or incomplete.
export function validateEnv(config: Record<string, unknown>): Record<string, unknown> {
  const problems: string[] = [];
  const str = (key: string) => (typeof config[key] === 'string' ? (config[key] as string) : '');

  if (!str('DATABASE_URL')) problems.push('DATABASE_URL is required');
  const secret = str('JWT_SECRET');
  if (secret.length < 32) problems.push('JWT_SECRET is required and must be at least 32 characters');
  if (config.NODE_ENV === 'production') {
    for (const key of ['JWT_SECRET', 'DATABASE_URL', 'ADMIN_PASSWORD', 'DEMO_PASSWORD']) {
      if (str(key).includes('CHANGE_ME')) problems.push(`${key} still contains the CHANGE_ME placeholder`);
    }
    // credentials are allowed by CORS, so a wildcard would let any site call the API as the user
    if (str('CORS_ORIGINS').split(',').some((o) => o.trim() === '*')) problems.push('CORS_ORIGINS must list explicit origins, not *');
  }
  if (problems.length > 0) throw new Error(`Invalid environment: ${problems.join('; ')}`);
  return config;
}

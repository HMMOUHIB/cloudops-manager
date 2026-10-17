// Fail fast at boot when the configuration is unsafe or incomplete.
export function validateEnv(config: Record<string, unknown>): Record<string, unknown> {
  const problems: string[] = [];
  const str = (key: string) => (typeof config[key] === 'string' ? (config[key] as string) : '');

  if (!str('DATABASE_URL')) problems.push('DATABASE_URL is required');
  const secret = str('JWT_SECRET');
  if (secret.length < 32) problems.push('JWT_SECRET is required and must be at least 32 characters');
  if (config.NODE_ENV === 'production' && secret.includes('CHANGE_ME')) {
    problems.push('JWT_SECRET still contains the CHANGE_ME placeholder');
  }
  if (problems.length > 0) throw new Error(`Invalid environment: ${problems.join('; ')}`);
  return config;
}

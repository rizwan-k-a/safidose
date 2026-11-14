type RuntimeEnv = { process?: { env?: Record<string, string | undefined> } };

export function getEnv(name: string) {
  return (globalThis as RuntimeEnv).process?.env?.[name];
}

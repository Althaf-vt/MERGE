export type EnvSource = Readonly<Record<string, string | undefined>>;

export interface RequiredEnvGroup {
  readonly label: string;
  readonly keys: readonly string[];
}

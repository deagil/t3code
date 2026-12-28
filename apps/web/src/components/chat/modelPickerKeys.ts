import type { ProviderInstanceId } from "@t3tools/contracts/providerInstance";

const MODEL_KEY_PREFIX = "model:";
const OLDER_SECTION_KEY_PREFIX = "older-models:";
const SUB_PROVIDER_SECTION_KEY_PREFIX = "sub-provider:";

export function modelPickerModelKey(instanceId: ProviderInstanceId, slug: string): string {
  return `${MODEL_KEY_PREFIX}${instanceId.length}:${instanceId}${slug}`;
}

export function parseModelPickerModelKey(
  key: string,
): { instanceId: ProviderInstanceId; slug: string } | null {
  if (!key.startsWith(MODEL_KEY_PREFIX)) {
    return null;
  }
  const encoded = key.slice(MODEL_KEY_PREFIX.length);
  const separatorIndex = encoded.indexOf(":");
  if (separatorIndex === -1) {
    return null;
  }

  const instanceIdLengthText = encoded.slice(0, separatorIndex);
  if (!/^\d+$/.test(instanceIdLengthText)) {
    return null;
  }

  const instanceIdLength = Number(instanceIdLengthText);
  const value = encoded.slice(separatorIndex + 1);
  if (!Number.isSafeInteger(instanceIdLength) || instanceIdLength > value.length) {
    return null;
  }

  return {
    instanceId: value.slice(0, instanceIdLength) as ProviderInstanceId,
    slug: value.slice(instanceIdLength),
  };
}

export function modelPickerOlderSectionKey(instanceId: ProviderInstanceId): string {
  return `${OLDER_SECTION_KEY_PREFIX}${instanceId}`;
}

export function parseModelPickerOlderSectionKey(key: string): ProviderInstanceId | null {
  return key.startsWith(OLDER_SECTION_KEY_PREFIX)
    ? (key.slice(OLDER_SECTION_KEY_PREFIX.length) as ProviderInstanceId)
    : null;
}

export function modelPickerSubProviderSectionKey(
  instanceId: ProviderInstanceId,
  subProvider: string,
): string {
  return `${SUB_PROVIDER_SECTION_KEY_PREFIX}${instanceId.length}:${instanceId}${subProvider}`;
}

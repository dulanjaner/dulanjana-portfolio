import type { SupabaseClient } from "@supabase/supabase-js";

const STORAGE_BUCKETS = ["portfolio-media"] as const;
const PENDING_CLEANUP_KEY = "admin-pending-storage-cleanup";

const MEDIA_REFERENCE_COLUMNS = [
  { table: "profiles", columns: ["avatar_url", "resume_url"] },
  { table: "education", columns: ["logo_url"] },
  { table: "experiences", columns: ["logo_url"] },
  { table: "projects", columns: ["cover_image_url"] },
  { table: "certificates", columns: ["image_url"] },
  { table: "achievements", columns: ["badge_url"] },
] as const;

export interface StorageObjectReference {
  bucket: (typeof STORAGE_BUCKETS)[number];
  path: string;
}

export interface StorageCleanupResult {
  deleted: number;
  skippedReferenced: number;
  failures: string[];
  retryQueued: boolean;
}

export function getStorageCleanupWarning(
  result: StorageCleanupResult
): string | null {
  if (result.failures.length === 0) return null;
  const retryMessage = result.retryQueued
    ? "Automatic retry is queued for your next admin visit."
    : "Automatic retry could not be saved in this browser.";
  return `Storage cleanup is incomplete. ${retryMessage} ${result.failures.join("; ")}`;
}

export function parseSupabaseStorageUrl(value: string): StorageObjectReference | null {
  const configuredUrl = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  if (!configuredUrl) return null;

  try {
    const rawPath = value.match(/^https?:\/\/[^/?#]+(\/[^?#]*)?/i)?.[1];
    if (!rawPath) return null;
    for (const segment of rawPath.split("/").filter(Boolean)) {
      const decodedSegment = decodeURIComponent(segment);
      if (
        decodedSegment.includes("\\") ||
        decodedSegment.split("/").some((part) => part === "." || part === "..")
      ) {
        return null;
      }
    }

    const expectedOrigin = new URL(configuredUrl).origin;
    const url = new URL(value);
    if (url.origin !== expectedOrigin) return null;

    const segments = url.pathname.split("/").filter(Boolean);
    const storageIndex = segments.indexOf("storage");
    if (storageIndex < 0 || segments[storageIndex + 1] !== "v1") return null;

    const route = segments.slice(storageIndex + 2);
    let bucketIndex = -1;

    if (
      route[0] === "object" &&
      ["public", "sign", "authenticated"].includes(route[1] ?? "")
    ) {
      bucketIndex = 2;
    } else if (
      route[0] === "render" &&
      route[1] === "image" &&
      ["public", "sign", "authenticated"].includes(route[2] ?? "")
    ) {
      bucketIndex = 3;
    }

    if (bucketIndex < 0 || route.length <= bucketIndex + 1) return null;

    const bucket = decodeURIComponent(route[bucketIndex] ?? "");
    if (!STORAGE_BUCKETS.includes(bucket as StorageObjectReference["bucket"])) {
      return null;
    }

    const path = route
      .slice(bucketIndex + 1)
      .map((segment) => decodeURIComponent(segment))
      .join("/");

    if (
      !path ||
      path.startsWith("/") ||
      path.includes("\\") ||
      path.split("/").some((segment) => !segment || segment === "." || segment === "..")
    ) {
      return null;
    }

    return { bucket: bucket as StorageObjectReference["bucket"], path };
  } catch {
    return null;
  }
}

function objectKey(reference: StorageObjectReference): string {
  return `${reference.bucket}/${reference.path}`;
}

function readPendingUrls(): string[] {
  try {
    const value = window.localStorage.getItem(PENDING_CLEANUP_KEY);
    if (!value) return [];
    const parsed: unknown = JSON.parse(value);
    return Array.isArray(parsed)
      ? parsed.filter((url): url is string => typeof url === "string")
      : [];
  } catch (error) {
    console.error("[Storage Cleanup] Could not read pending cleanup queue:", error);
    return [];
  }
}

function writePendingUrls(urls: string[]): string | null {
  try {
    if (urls.length === 0) {
      window.localStorage.removeItem(PENDING_CLEANUP_KEY);
    } else {
      window.localStorage.setItem(PENDING_CLEANUP_KEY, JSON.stringify([...new Set(urls)]));
    }
    return null;
  } catch (error) {
    console.error("[Storage Cleanup] Could not persist pending cleanup queue:", error);
    return "Could not save the pending cleanup for automatic retry in this browser.";
  }
}

async function findReferencedObjects(
  supabase: SupabaseClient
): Promise<Set<string>> {
  const rows = await Promise.all(
    MEDIA_REFERENCE_COLUMNS.map(async ({ table, columns }) => {
      const { data, error } = await supabase.from(table).select(columns.join(","));
      if (error) {
        throw new Error(`Could not check media references in ${table}: ${error.message}`);
      }
      return (data ?? []) as unknown as Array<Record<string, unknown>>;
    })
  );

  const references = new Set<string>();
  for (const tableRows of rows) {
    for (const row of tableRows) {
      for (const value of Object.values(row)) {
        if (typeof value !== "string") continue;
        const reference = parseSupabaseStorageUrl(value);
        if (reference) references.add(objectKey(reference));
      }
    }
  }
  return references;
}

async function removeUnreferencedObjects(
  supabase: SupabaseClient,
  urls: string[]
): Promise<{ result: StorageCleanupResult; failedUrls: string[] }> {
  const uniqueReferences = new Map<string, { url: string; reference: StorageObjectReference }>();
  for (const url of urls) {
    const reference = parseSupabaseStorageUrl(url);
    if (reference) uniqueReferences.set(objectKey(reference), { url, reference });
  }

  const result: StorageCleanupResult = {
    deleted: 0,
    skippedReferenced: 0,
    failures: [],
    retryQueued: false,
  };
  if (uniqueReferences.size === 0) return { result, failedUrls: [] };

  let referencedObjects: Set<string>;
  try {
    referencedObjects = await findReferencedObjects(supabase);
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unable to verify media references.";
    console.error("[Storage Cleanup] Refusing deletion because reference checks failed:", error);
    return {
      result: {
        ...result,
        failures: [message],
      },
      failedUrls: [...uniqueReferences.values()].map(({ url }) => url),
    };
  }

  const failedUrls: string[] = [];
  for (const [key, { url, reference }] of uniqueReferences) {
    if (referencedObjects.has(key)) {
      result.skippedReferenced += 1;
      continue;
    }

    let error: Error & { statusCode?: string | number } | null = null;
    try {
      const { error: storageError } = await supabase.storage
        .from(reference.bucket)
        .remove([reference.path]);
      error = storageError;
    } catch (caught) {
      error = caught instanceof Error
        ? caught
        : new Error("Unknown Supabase Storage deletion failure.");
    }

    if (error) {
      const status = Number(error.statusCode);
      if (status === 404 || /not found|does not exist/i.test(error.message)) {
        continue;
      }

      const message = `${reference.bucket}/${reference.path}: ${error.message}`;
      console.error("[Storage Cleanup] Storage deletion failed:", message);
      result.failures.push(message);
      failedUrls.push(url);
      continue;
    }

    result.deleted += 1;
  }

  return { result, failedUrls };
}

export async function cleanupStorageUrls(
  supabase: SupabaseClient,
  urls: Array<string | null | undefined>
): Promise<StorageCleanupResult> {
  const candidates = urls.filter((url): url is string => Boolean(url));
  const { result, failedUrls } = await removeUnreferencedObjects(supabase, candidates);

  if (failedUrls.length > 0) {
    const queueError = writePendingUrls([...readPendingUrls(), ...failedUrls]);
    if (queueError) {
      result.failures.push(queueError);
    } else {
      result.retryQueued = true;
    }
  }

  return result;
}

export async function retryPendingStorageCleanup(
  supabase: SupabaseClient
): Promise<void> {
  const pendingUrls = readPendingUrls();
  if (pendingUrls.length === 0) return;

  const { result, failedUrls } = await removeUnreferencedObjects(supabase, pendingUrls);
  const queueError = writePendingUrls(failedUrls);

  if (result.failures.length > 0 || queueError) {
    console.error(
      "[Storage Cleanup] Automatic retry is still pending:",
      [...result.failures, ...(queueError ? [queueError] : [])]
    );
  }
}

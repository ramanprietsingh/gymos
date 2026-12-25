import firebaseConfig from '../firebase-applet-config.json' with { type: 'json' };

const FIRESTORE_BASE_URL = `https://firestore.googleapis.com/v1/projects/${firebaseConfig.projectId}/databases/${firebaseConfig.firestoreDatabaseId}/documents`;

export type FirestoreValue =
  | { stringValue: string }
  | { integerValue: string }
  | { doubleValue: number }
  | { booleanValue: boolean }
  | { timestampValue: string }
  | { nullValue: null }
  | { arrayValue: { values?: FirestoreValue[] } }
  | { mapValue: { fields?: Record<string, FirestoreValue> } };

export function decodeFirestoreValue(val: FirestoreValue | undefined): unknown {
  if (!val) return undefined;
  if ('stringValue' in val) return val.stringValue;
  if ('integerValue' in val) return Number(val.integerValue);
  if ('doubleValue' in val) return val.doubleValue;
  if ('booleanValue' in val) return val.booleanValue;
  if ('timestampValue' in val) return val.timestampValue;
  if ('nullValue' in val) return null;
  if ('arrayValue' in val) {
    return (val.arrayValue.values ?? []).map((v) => decodeFirestoreValue(v));
  }
  if ('mapValue' in val) {
    const out: Record<string, unknown> = {};
    const fields = val.mapValue.fields ?? {};
    for (const [k, v] of Object.entries(fields)) {
      out[k] = decodeFirestoreValue(v);
    }
    return out;
  }
  return undefined;
}

export function decodeFirestoreDoc<T = Record<string, unknown>>(doc: {
  name?: string;
  fields?: Record<string, FirestoreValue>;
}): T | null {
  if (!doc || !doc.fields) return null;
  const result: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(doc.fields)) {
    result[key] = decodeFirestoreValue(value);
  }
  return result as T;
}

/**
 * Fetches a single document from Firestore REST API using the caller's
 * verified Firebase ID Token so Firestore security rules remain strictly enforced.
 */
export async function fetchFirestoreDocWithUserToken<T = Record<string, unknown>>(
  docPath: string,
  idToken: string
): Promise<T | null> {
  const cleanPath = docPath.replace(/^\/+/, '');
  const url = `${FIRESTORE_BASE_URL}/${cleanPath}`;
  const res = await fetch(url, {
    method: 'GET',
    headers: {
      Authorization: `Bearer ${idToken}`,
      Accept: 'application/json',
    },
  });

  if (res.status === 404 || res.status === 403) {
    return null;
  }
  if (!res.ok) {
    throw new Error(`Firestore REST GET failed (${res.status})`);
  }
  const data = (await res.json()) as {
    name?: string;
    fields?: Record<string, FirestoreValue>;
  };
  return decodeFirestoreDoc<T>(data);
}

/**
 * Lists documents from a Firestore collection via REST API using the caller's
 * verified Firebase ID Token. Bounded by pageSize for quota safety.
 */
export async function listFirestoreCollectionWithUserToken<T = Record<string, unknown>>(
  collectionPath: string,
  idToken: string,
  pageSize = 50
): Promise<T[]> {
  const cleanPath = collectionPath.replace(/^\/+/, '');
  const url = `${FIRESTORE_BASE_URL}/${cleanPath}?pageSize=${Math.min(Math.max(pageSize, 1), 100)}`;
  const res = await fetch(url, {
    method: 'GET',
    headers: {
      Authorization: `Bearer ${idToken}`,
      Accept: 'application/json',
    },
  });

  if (res.status === 403 || res.status === 404) {
    return [];
  }
  if (!res.ok) {
    throw new Error(`Firestore REST LIST failed (${res.status})`);
  }
  const data = (await res.json()) as {
    documents?: Array<{ name?: string; fields?: Record<string, FirestoreValue> }>;
  };
  return (data.documents ?? [])
    .map((doc) => decodeFirestoreDoc<T>(doc))
    .filter((d): d is T => d !== null);
}

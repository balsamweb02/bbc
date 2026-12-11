import AsyncStorage from '@react-native-async-storage/async-storage';

// Set EXPO_PUBLIC_API_URL in .env (e.g. http://192.168.1.10:5000 for testing, https://api.yourdomain.com in production)
export const API = (process.env.EXPO_PUBLIC_API_URL || 'http://10.0.2.2:5000').replace(/\/$/, '');
export const SHOW_DEMO = process.env.EXPO_PUBLIC_SHOW_DEMO === '1';

let token = null;
export const loadToken = async () => { token = await AsyncStorage.getItem('bbc_token'); return token; };
export const setToken = async (t) => { token = t; if (t) await AsyncStorage.setItem('bbc_token', t); else await AsyncStorage.removeItem('bbc_token'); };

export async function api(method, path, body) {
  const isForm = typeof FormData !== 'undefined' && body instanceof FormData;
  const ctl = new AbortController(); const timer = setTimeout(() => ctl.abort(), 20000);
  let r;
  try {
    r = await fetch(API + path, {
      method, signal: ctl.signal,
      headers: { ...(body && !isForm ? { 'Content-Type': 'application/json' } : {}), ...(token ? { Authorization: 'Bearer ' + token } : {}) },
      body: body ? (isForm ? body : JSON.stringify(body)) : undefined,
    });
  } catch (e) {
    const x = new Error('Cannot reach the BBC server. Check your internet connection.'); x.network = true; throw x;
  } finally { clearTimeout(timer); }
  let j = {}; try { j = await r.json(); } catch (e) {}
  if (!r.ok) { const x = new Error(j.error || 'Something went wrong'); x.status = r.status; x.fields = j.fields; throw x; }
  return j;
}

/** Uploads a local image (file://…) and returns its public URL. Remote URLs and empty values pass through. */
export async function uploadImage(uri) {
  if (!uri || /^https?:/.test(uri)) return uri || '';
  const fd = new FormData();
  fd.append('file', { uri, name: 'photo.jpg', type: 'image/jpeg' });
  return (await api('POST', '/api/upload', fd)).url;
}

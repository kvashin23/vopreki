// Версия зависит от содержимого файла и одинакова для Node- и браузерной сборки.
export const VERSIONED_ASSETS = ['assets/css/style.css', 'assets/js/main.js'];

export async function assetVersions(readAsset, cryptoProvider = globalThis.crypto) {
  const entries = await Promise.all(VERSIONED_ASSETS.map(async path => {
    const bytes = await readAsset(path);
    const digest = await cryptoProvider.subtle.digest('SHA-256', bytes);
    const version = Array.from(new Uint8Array(digest), b => b.toString(16).padStart(2, '0')).join('').slice(0, 16);
    return [path, version];
  }));
  return Object.fromEntries(entries);
}

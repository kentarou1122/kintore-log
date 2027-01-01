const scope = 'https://www.googleapis.com/auth/drive.file';
const retry = 'Googleで再認証してください。記録は端末に残ります。';
let loading, session, expiry;
const loadScript = (src) =>
  new Promise((resolve, reject) => {
    const script = document.createElement('script');
    script.src = src;
    script.onload = resolve;
    script.onerror = () => reject(Error('Googleを読み込めません。通信を確認してください。'));
    document.head.append(script);
  });

export function prepare(first) {
  if (!loading)
    loading = Promise.all([
      loadScript('https://accounts.google.com/gsi/client'),
      first &&
        loadScript('https://apis.google.com/js/api.js').then(
          () =>
            new Promise((resolve, reject) => {
              gapi.load('picker', {
                callback: resolve,
                onerror: () => reject(Error('ファイル選択を読み込めません。')),
              });
            }),
        ),
    ]).catch((e) => {
      loading = null;
      throw e;
    });
  return loading;
}

function pick(token, project, key) {
  return new Promise((resolve, reject) => {
    const p = google.picker;
    const picker = new p.PickerBuilder()
      .setAppId(project)
      .setDeveloperKey(key)
      .setOAuthToken(token)
      .addView(new p.DocsView(p.ViewId.SPREADSHEETS).setOwnedByMe(true))
      .setCallback((event) => {
        if (event.action === p.Action.PICKED) resolve(event.docs[0].id);
        else if (event.action === p.Action.CANCEL) reject(Error('選択をキャンセルしました。'));
      })
      .build();
    picker.setVisible(true);
  });
}

export function stop() {
  clearTimeout(expiry);
  session?.controller.abort();
  session = null;
}
export const active = () => !!session && Date.now() < session.until;
export async function authorize(client, id, key, onExpiry) {
  const project = /^(\d+)-[\w-]+\.apps\.googleusercontent\.com$/.exec(client)?.[1];
  if (!project || (!id && !key))
    throw Error('ウェブ用クライアントIDと初回のPicker用キーを確認してください。');
  const reply = await new Promise((resolve, reject) => {
    const fail = () =>
      reject(Error('Googleの許可を確認できませんでした。ポップアップの許可も確認してください。'));
    google.accounts.oauth2
      .initTokenClient({
        client_id: client,
        scope,
        include_granted_scopes: false,
        callback: (r) =>
          r.access_token && google.accounts.oauth2.hasGrantedAllScopes(r, scope) ? resolve(r) : fail(),
        error_callback: fail,
      })
      .requestAccessToken({ prompt: 'select_account' });
  });
  const until = Date.now() + Number(reply.expires_in) * 1000 - 30000;
  const selected = id || (await pick(reply.access_token, project, key));
  if (!selected) throw Error('ファイルが選択されていません。');
  if (!(until > Date.now())) throw Error(retry);
  session = { token: reply.access_token, until, controller: new AbortController() };
  expiry = setTimeout(() => {
    stop();
    onExpiry();
  }, until - Date.now());
  return selected;
}

export async function request(url, body) {
  if (!active()) throw Error(retry);
  if (!['https://www.googleapis.com', 'https://sheets.googleapis.com'].includes(new URL(url).origin))
    throw Error('通信先が不正です。');
  const s = session;
  const res = await fetch(url, {
    method: body ? 'POST' : 'GET',
    cache: 'no-store',
    redirect: 'error',
    credentials: 'omit',
    headers: {
      Authorization: 'Bearer ' + s.token,
      ...(body ? { 'Content-Type': 'application/json' } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
    signal: AbortSignal.any([s.controller.signal, AbortSignal.timeout(45000)]),
  });
  if (res.status === 401) {
    stop();
    throw Error(retry);
  }
  if (res.status === 403 || res.status === 404)
    throw Error('元のGoogleアカウントとシートの権限を確認してください。');
  if (!res.ok) throw Error('Googleとの同期に失敗しました。時間をおいて再試行してください。');
  return res.json();
}

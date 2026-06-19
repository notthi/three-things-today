/**
 * Cloudflare Worker — cubic.notthi.com/three-things-today/* を
 * GitHub Pages (notthi.github.io/three-things-today/*) から透過配信するリバースプロキシ。
 *
 * 目的: 既存のポートフォリオ(ルート)に触れず、アプリだけをサブパスで公開する。
 *   - アプリの baseUrl は既に "/three-things-today" なので再ビルド不要
 *   - push → GitHub Actions → GitHub Pages の自動デプロイがそのまま反映される
 *
 * 設定手順:
 *   1. Cloudflare ダッシュボード → Workers & Pages → Create → Worker
 *      （このファイルの中身を貼り付けてデプロイ）
 *   2. その Worker に Route を追加:
 *        Zone: notthi.com
 *        Route: cubic.notthi.com/three-things-today*
 *      （末尾アスタリスクでサブパス配下すべてを対象。ポートフォリオのルートは対象外のまま）
 *   3. cubic.notthi.com/three-things-today/ にアクセスして確認
 */

const ORIGIN = 'https://notthi.github.io';

export default {
  async fetch(request) {
    const url = new URL(request.url);

    // 同じパス・クエリのまま GitHub Pages へ取りに行く
    const target = ORIGIN + url.pathname + url.search;

    // Host ヘッダは送らない（fetch 先のホストで上書きさせる）
    const headers = new Headers(request.headers);
    headers.delete('host');

    const originResponse = await fetch(target, {
      method: request.method,
      headers,
      redirect: 'follow',
    });

    // ボディはそのまま返しつつ、ヘッダを編集できるよう複製
    const response = new Response(originResponse.body, originResponse);

    // SPA のディープリンク（/three-things-today/settings など）は GitHub Pages が
    // 404.html(=index.html) を 404 で返すが、中身はアプリ本体なのでクライアント側で
    // ルーティングされる。ステータスだけ 200 に整える。
    if (
      response.status === 404 &&
      (response.headers.get('content-type') || '').includes('text/html')
    ) {
      return new Response(response.body, {
        status: 200,
        headers: response.headers,
      });
    }

    return response;
  },
};

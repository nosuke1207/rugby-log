筋トレ記録アプリ(ホーム画面に置けるWebアプリ)

このフォルダの中身をそのまま、公開用の場所(GitHub Pages など)にアップロードします。
設定の手順は、別にお渡しした「セットアップ手順書」を見てください。

ファイルの説明
  index.html            アプリの画面
  app.js                アプリの動き
  backend-firebase.js   Firebase(データの保存場所)との通信
  firebase-config.js    ★ここに Firebase の設定を貼り付けます
  firestore.rules       Firebase に貼り付ける「データの守り方」のルール
  sw.js                 圏外でも開けるようにする仕組み
  manifest.webmanifest  ホーム画面に置くための情報
  icons/                アプリのアイコン

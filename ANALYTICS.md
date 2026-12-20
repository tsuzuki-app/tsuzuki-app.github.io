# サイトのアナリティクス

Umami Cloud の Websites に tsuzuki-app.github.io を登録し、公開 Website ID を各言語ページの umami-website-id に設定します。ID が空の場合や、ローカルなど別のホスト名では計測スクリプトを読み込みません。

- windows_download_click / mac_download_click：ページ上部・下部のインストーラーリンクを押した操作です。placement は hero（上部）か bottom（下部）です。ファイル取得の成否やインストールは計測できません。
- youtube_demo_click：デモの下部またはフッターから YouTube を開く操作です（language と os を付与）。実際の再生や視聴時間は計測しません。

ダウンロードへの到達を見る場合は、対象言語のページビューと OS 別のダウンロードイベントを比較します。placement ごとに集計すると、上部と下部のどちらから押されたかが分かります。過去の download_notice_view は廃止した確認画面の表示イベントです。

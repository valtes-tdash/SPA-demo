/* =============================================================================
   SPA 動作確認テストサイト — アプリ本体（素のJS・ハッシュルーター）
   =============================================================================

   設計:
   - location.hash（#/input 等）でルートを切り替えるクライアントルーティング。
   - 各ルートは { html, mount } を返す。html を #app-view へ差し込み、mount で
     イベントリスナを貼り直す（= ルート遷移ごとに DOM が再構築される SPA 挙動）。
   - ルートをまたいで保持したい状態は module スコープの `state` に保存する。
   - 被テスト要素はすべてライトDOM。テスト自動化ツールからは XPath/CSS で参照する。
*/

// ルートをまたいで保持される状態（SPA特有ルートで使用）
const state = {
  persistValue: '', // /spa の入力欄：ルート遷移後も保持される
  counter: 0, // /spa のカウンター：再レンダリングで更新
};

const ROUTE_LABELS = {
  '#/': 'ホーム',
  '#/input': '入力操作',
  '#/mouse': 'マウス操作',
  '#/select': '選択操作',
  '#/wait': '待機・特殊',
  '#/verify': '検証',
  '#/spa': 'SPA特有',
  '#/tab': 'タブ',
};

// =============================================================================
// 各ルートのビュー定義
// =============================================================================
const routes = {
  // --- ホーム ---------------------------------------------------------------
  '#/': () => ({
    html: `
      <section>
        <h2 id="home-heading">ホーム</h2>
        <p>上部ナビゲーションから各ルートへ遷移してください。各ルートが標準動作カテゴリに対応します。</p>
      </section>`,
    mount: () => {},
  }),

  // --- 入力操作 -------------------------------------------------------------
  '#/input': () => ({
    html: `
      <section>
        <h2 id="input-route-heading">入力操作</h2>
        <label>テキスト: <input id="text-input" type="text" /></label><br />
        <label>パスワード: <input id="pw-input" type="password" /></label><br />
        <label>取得値入力先: <input id="obtained-input" type="text" /></label>
      </section>
      <section>
        <h2>取得元・属性</h2>
        <div id="text-source">SPA</div>
        <div id="attr-el" data-myattr="myvalue">属性つき要素</div>
      </section>`,
    mount: () => {},
  }),

  // --- マウス操作 -----------------------------------------------------------
  '#/mouse': () => ({
    html: `
      <section>
        <h2 id="mouse-route-heading">マウス操作</h2>
        <button id="click-btn" type="button">クリック</button>
        <span id="click-result" class="result">未クリック</span><br />
        <button id="ifvisible-btn" type="button">表示中ならクリック</button><br />
        <form id="dummy-form" onsubmit="return false;">
          <input id="submit-btn" type="submit" value="送信" />
        </form>
        <a id="link1" href="#/mouse">リンク（同ルート）</a><br />
        <div id="dbl-target" class="box">ダブルクリック</div>
        <span id="dbl-result" class="result">未操作</span><br />
        <div id="mouseover-target" class="box">マウスオーバー</div>
        <span id="mouseover-result" class="result">未操作</span><br />
        <button id="force-btn" type="button">強制クリック</button>
        <span id="force-result" class="result">未クリック</span>
      </section>
      <section>
        <h2>ドラッグ＆ドロップ</h2>
        <div id="drag-src" class="box">ドラッグ元</div>
        <div id="drop-zone" class="box">ドロップ先</div>
        <span id="drop-result" class="result">未ドロップ</span><br />
        <div id="offset-box" class="box">オフセット移動</div>
        <span id="offset-result" class="result">未移動</span>
      </section>
      <div class="scroll-spacer"></div>
      <section>
        <h2>スクロール先</h2>
        <button id="scroll-target" type="button">最下部の要素</button>
      </section>`,
    mount: (root) => {
      const q = (sel) => root.querySelector(sel);
      q('#click-btn').addEventListener('click', () => {
        q('#click-result').textContent = 'クリック済み';
      });
      q('#ifvisible-btn').addEventListener('click', () => {
        q('#click-result').textContent = '表示クリック済み';
      });
      q('#force-btn').addEventListener('click', () => {
        q('#force-result').textContent = '強制クリック済み';
      });
      q('#dbl-target').addEventListener('dblclick', () => {
        q('#dbl-result').textContent = 'dblclick済み';
      });
      q('#mouseover-target').addEventListener('mouseover', () => {
        q('#mouseover-result').textContent = 'mouseover済み';
      });

      // ドラッグ＆ドロップ（マウスイベントで実装。Selenium ActionChains 互換）
      let dragging = false;
      q('#drag-src').addEventListener('mousedown', () => {
        dragging = true;
      });
      q('#drop-zone').addEventListener('mouseup', () => {
        if (dragging) q('#drop-result').textContent = 'ドロップ済み';
      });
      const offsetBox = q('#offset-box');
      offsetBox.addEventListener('mousedown', () => {
        offsetBox.dataset.down = '1';
      });
      document.addEventListener('mouseup', () => {
        dragging = false;
        if (offsetBox.dataset.down === '1') {
          offsetBox.dataset.down = '';
          q('#offset-result').textContent = 'オフセット移動済み';
        }
      });
    },
  }),

  // --- 選択操作 -------------------------------------------------------------
  '#/select': () => ({
    html: `
      <section>
        <h2 id="select-route-heading">選択操作</h2>
        <label><input id="cb-unchecked" type="checkbox" /> 未チェック</label><br />
        <label><input id="cb-checked" type="checkbox" checked /> チェック済み</label><br />
        <label>単一選択リスト:
          <select id="single-select">
            <option value="a">項目A</option>
            <option value="b">項目B</option>
            <option value="c">項目C</option>
          </select>
        </label><br />
        <label>複数選択リスト:
          <select id="multi-select" multiple size="3">
            <option value="x">項目X</option>
            <option value="y">項目Y</option>
            <option value="z">項目Z</option>
          </select>
        </label><br />
        <label><input id="radio-a" type="radio" name="rgroup" value="A" checked /> ラジオA（初期選択）</label>
        <label><input id="radio-b" type="radio" name="rgroup" value="B" /> ラジオB（未選択）</label><br />
        <label><input id="radio-c" type="radio" name="rgroup2" value="C" /> ラジオC（グループ2・未選択）</label>
        <label><input id="radio-d" type="radio" name="rgroup2" value="D" /> ラジオD（グループ2・未選択）</label>
      </section>
      <section>
        <h2>フレーム（ライトDOM iframe）</h2>
        <iframe
          id="light-frame"
          title="ライトDOMフレーム"
          width="320"
          height="80"
          srcdoc="<!doctype html><html lang='ja'><body style='font-family:sans-serif'><p id='frame-text'>フレーム内テキスト</p><input id='frame-input' type='text' /></body></html>"
        ></iframe>
      </section>`,
    mount: () => {},
  }),

  // --- 待機・特殊 -----------------------------------------------------------
  '#/wait': () => ({
    html: `
      <section>
        <h2 id="wait-route-heading">待機・特殊</h2>
        <button id="delay-show-btn" type="button">2秒後に表示</button>
        <div id="delay-show-result" class="hidden-init">遅延表示テキスト</div>
        <button id="delay-hide-btn" type="button">2秒後に非表示</button>
        <div id="delay-hide-target">遅延非表示テキスト</div>
      </section>
      <section>
        <h2>アラート・ファイル・JS</h2>
        <button id="alert-btn" type="button">アラート表示</button>
        <button id="confirm-btn" type="button">確認ダイアログ</button>
        <button id="alert-text-btn" type="button">検証用アラート</button><br />
        <input id="file-input" type="file" /><br />
        <div id="js-result">JS未実行</div>
      </section>`,
    mount: (root) => {
      const q = (sel) => root.querySelector(sel);
      q('#delay-show-btn').addEventListener('click', () => {
        setTimeout(() => q('#delay-show-result').classList.remove('hidden-init'), 2000);
      });
      q('#delay-hide-btn').addEventListener('click', () => {
        setTimeout(() => q('#delay-hide-target').classList.add('hidden-init'), 2000);
      });
      q('#alert-btn').addEventListener('click', () => window.alert('アラートです'));
      q('#confirm-btn').addEventListener('click', () => window.confirm('確認しますか?'));
      q('#alert-text-btn').addEventListener('click', () => window.alert('検証用アラート'));
    },
  }),

  // --- 検証 -----------------------------------------------------------------
  '#/verify': () => ({
    html: `
      <section>
        <h2 id="verify-route-heading">検証</h2>
        <div id="text-eq">SPA</div>
        <label>テキストエリア: <textarea id="textarea-verify"></textarea></label>
      </section>
      <section>
        <h2>表示・非表示</h2>
        <div id="visible-el">常に表示</div>
        <div id="hidden-el" class="hidden-init">初期非表示</div>
      </section>`,
    mount: () => {},
  }),

  // --- SPA特有（ルート遷移 / 状態保持 / 非同期描画 / 再レンダリング）---------
  '#/spa': () => ({
    html: `
      <section>
        <h2 id="spa-route-heading">SPA特有の挙動</h2>
        <p>状態保持・非同期描画・再レンダリングを検証します。</p>
      </section>
      <section>
        <h2>ルートをまたいだ状態保持</h2>
        <label>保持される入力: <input id="persist-input" type="text" value="${escapeAttr(state.persistValue)}" /></label>
        <p>別ルートへ遷移して戻っても値が保持されます。</p>
      </section>
      <section>
        <h2>非同期リスト描画</h2>
        <button id="load-list-btn" type="button">リストを読み込む（1.5秒後）</button>
        <ul id="async-list" class="async-list"></ul>
      </section>
      <section>
        <h2>再レンダリング（カウンター）</h2>
        <button id="increment-btn" type="button">カウントアップ</button>
        <span id="counter" class="counter-badge">${state.counter}</span>
      </section>
      <section>
        <h2>条件表示の切り替え</h2>
        <button id="toggle-btn" type="button">表示/非表示を切り替え</button>
        <div id="conditional-el" class="hidden-init">条件表示テキスト</div>
      </section>`,
    mount: (root) => {
      const q = (sel) => root.querySelector(sel);

      // 状態保持：入力のたびに state へ反映（戻ってきても value が復元される）
      const persist = q('#persist-input');
      persist.addEventListener('input', () => {
        state.persistValue = persist.value;
      });

      // 非同期リスト：1.5秒後に項目を描画
      q('#load-list-btn').addEventListener('click', () => {
        const list = q('#async-list');
        list.innerHTML = '';
        setTimeout(() => {
          for (let i = 1; i <= 5; i += 1) {
            const li = document.createElement('li');
            li.id = `async-item-${i}`;
            li.textContent = `非同期項目${i}`;
            list.appendChild(li);
          }
        }, 1500);
      });

      // 再レンダリング：カウンターノードを差し替え
      q('#increment-btn').addEventListener('click', () => {
        state.counter += 1;
        const badge = q('#counter');
        const fresh = badge.cloneNode(false);
        fresh.textContent = String(state.counter);
        badge.replaceWith(fresh);
      });

      // 条件表示の切り替え
      q('#toggle-btn').addEventListener('click', () => {
        q('#conditional-el').classList.toggle('hidden-init');
      });
    },
  }),

  // --- タブ -----------------------------------------------------------------
  '#/tab': () => ({
    html: `
      <section>
        <h2 id="tab-route-heading">タブ・ウィンドウ</h2>
        <button id="open-tab-btn" type="button">新規タブを開く</button>
        <p>クリックで tab.html を新しいタブ（ウィンドウ）で開きます。</p>
      </section>`,
    mount: (root) => {
      root.querySelector('#open-tab-btn').addEventListener('click', () => {
        window.open('tab.html', '_blank');
      });
    },
  }),
};

// =============================================================================
// ルーター
// =============================================================================
function escapeAttr(value) {
  return String(value).replace(/&/g, '&amp;').replace(/"/g, '&quot;');
}

function currentHash() {
  return window.location.hash || '#/';
}

function render() {
  const hash = currentHash();
  const view = (routes[hash] || routes['#/'])();
  const root = document.getElementById('app-view');
  root.innerHTML = view.html;
  view.mount(root);

  // ナビゲーションのアクティブ表示
  document.querySelectorAll('#main-nav a').forEach((a) => {
    a.classList.toggle('active', a.getAttribute('href') === hash);
  });

  // 現在ルートの表示更新
  const indicator = document.getElementById('route-indicator');
  indicator.textContent = `現在のルート: ${ROUTE_LABELS[hash] || hash}`;
}

window.addEventListener('hashchange', render);
window.addEventListener('DOMContentLoaded', () => {
  if (!window.location.hash) {
    window.location.hash = '#/';
  }
  render();
});

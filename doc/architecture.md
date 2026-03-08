# アーキテクチャドキュメント

## ディレクトリ構成

```
maze-pathfinding/
├── PROMPT.md              # 要求仕様
├── README.md              # プロジェクト概要
├── Dockerfile             # コンテナイメージ定義
├── docker-compose.yml     # コンテナ実行設定
├── .gitignore             # Git除外設定
├── doc/                   # ドキュメント
│   └── architecture.md    # 本ファイル
└── src/                   # ソースコード
    ├── index.html         # メインページ
    ├── summary.html       # プロンプト要約ページ
    ├── style.css          # スタイルシート
    ├── maze.js            # 迷路クラス
    ├── algorithms.js      # 探索アルゴリズム
    └── app.js             # メインアプリケーション
```

## 使用ライブラリ一覧

| ライブラリ | バージョン | 用途 |
|-----------|-----------|------|
| なし（バニラJS） | - | 外部ライブラリ不使用 |

## コンテナレベルのデータフロー

```mermaid
graph LR
    subgraph Host
        Browser[ブラウザ]
    end

    subgraph Docker
        Nginx[nginx:alpine<br/>Port 80]
        Static[静的ファイル<br/>/usr/share/nginx/html]
    end

    Browser -->|HTTP:8888| Nginx
    Nginx --> Static
```

## モジュールレベルのデータフロー

```mermaid
graph TB
    subgraph index.html
        DOM[DOM Elements]
    end

    subgraph app.js
        MazeApp[MazeApp Class]
        EventHandlers[Event Handlers]
        Animation[Animation Loop]
    end

    subgraph maze.js
        Maze[Maze Class]
        Grid[Grid Data]
        Canvas[Canvas Renderer]
    end

    subgraph algorithms.js
        BFS[BFS Generator]
        DFS[DFS Generator]
        AStar[A* Generator]
    end

    DOM --> MazeApp
    MazeApp --> Maze
    MazeApp --> Animation
    Animation --> BFS
    Animation --> DFS
    Animation --> AStar
    BFS --> Maze
    DFS --> Maze
    AStar --> Maze
    Maze --> Grid
    Maze --> Canvas
    Canvas --> DOM
```

## クラス構成

### Maze クラス（maze.js）

迷路のデータ管理と描画を担当。

**主要メソッド:**

- `init()`: グリッド初期化
- `resize(width, height)`: キャンバスサイズ調整
- `toggleWall(row, col)`: 壁の配置/削除
- `generateMaze()`: 再帰分割法による迷路生成
- `setVisiting(row, col)`: 探索中セルのマーク
- `setVisited(row, col)`: 訪問済みセルのマーク
- `setPath(path)`: 経路のマーク
- `getNeighbors(row, col)`: 隣接セル取得
- `draw()`: キャンバス描画

### アルゴリズム（algorithms.js）

ジェネレーター関数として実装し、ステップごとの可視化を実現。

**実装アルゴリズム:**

| アルゴリズム | データ構造 | 特徴 |
|------------|-----------|------|
| BFS | Queue | 最短経路保証、同心円状に探索 |
| DFS | Stack | 深さ優先、最短とは限らない |
| A* | Priority Queue | ヒューリスティック使用、効率的 |

### MazeApp クラス（app.js）

UIとアルゴリズムの連携を管理。

**主要機能:**

- 2つの迷路パネルの同期管理
- アルゴリズムの並列実行
- アニメーション制御
- 統計情報の更新

## 状態遷移図

```mermaid
stateDiagram-v2
    [*] --> Idle: 初期化

    Idle --> Running: スタート押下
    Running --> Idle: 停止押下
    Running --> Completed: 探索完了

    Completed --> Idle: リセット押下

    Idle --> Idle: 迷路生成
    Idle --> Idle: 壁配置/削除
    Idle --> Idle: クリア
```

## セル状態

```mermaid
stateDiagram-v2
    [*] --> Empty: 初期状態

    Empty --> Wall: クリック
    Wall --> Empty: クリック

    Empty --> Visiting: 探索中
    Visiting --> Visited: 探索済み
    Visited --> Path: 経路確定

    Path --> Empty: リセット
    Visited --> Empty: リセット
    Visiting --> Empty: リセット
```

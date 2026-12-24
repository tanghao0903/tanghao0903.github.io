# naza-xmas：平安夜抢码小后端

Cloudflare Worker + D1。平安夜 20:00–23:30（北京时间）之间，系统在第一次有人来领时随机抽一个"开奖时刻"并存进数据库，谁都不知道（包括你）。过了这个时刻，最先来的 5 个人各得一个兑奖码（`XMAS-XXXX-XXXX`），之后的人只拿到免费签。同一台设备、同一个网络都只能中一次；中过的设备再来，会看到同一个码。12 月 26 日 0:00 关闭。

## 一次性设置

在 `xmas-api/` 目录里：

```sh
npm install
npx wrangler login
npx wrangler d1 create naza-xmas
```

把输出里的 `database_id` 复制到 `wrangler.toml`，替换 `REPLACE_AFTER_d1_create`。然后：

```sh
npx wrangler d1 execute naza-xmas --remote --file=schema.sql
npx wrangler secret put SALT        # 输入一长串随机字符；活动期间不要改
npx wrangler deploy
```

（已于 2026-12-13 部署完成。走代理时 `--file` 上传可能报 `fetch failed`，那就把 SQL 放进 `--command "..."` 里执行，效果一样。）

`deploy` 会打印网址（形如 `https://naza-xmas.<你的子域>.workers.dev`），前端用这个地址：已填进 `christmas/index.html`（`https://naza-xmas.naza-xmas.workers.dev`）；以后地址变了，改那里的 `API`。打开 `<网址>/health` 应该看到 `{"ok":true}`。

## 两个地址，同一个服务

国内连不上 `*.workers.dev`（2026-12-24 从 10 个国内节点测试，0 个能通），但能连上 `*.pages.dev`（10 个全通）。所以同一份代码、同一个数据库还部署在 `https://naza-xmas.pages.dev`，页面先用它，不通再换 `workers.dev`。

改了 `src/index.js` 或时间窗口后，两边都要重新部署，`pages/wrangler.toml` 里的 `[vars]` 要和 `wrangler.toml` 一致：

```sh
npx wrangler deploy
mkdir -p pages/dist && cp src/index.js pages/dist/_worker.js
cd pages && npx wrangler pages deploy dist --project-name naza-xmas --branch main
```

两边的 `SALT` 必须是同一个值（`npx wrangler secret put SALT` 和 `npx wrangler pages secret put SALT --project-name naza-xmas`），否则同一个网络可能中两次。

注意：生产环境**绝对不要**设置 `ALLOW_TEST`，它只放在本地的 `.dev.vars` 里（它允许伪造时间和 IP）。

## 改时间窗口

编辑 `wrangler.toml` 里的 `[vars]`，时间都是 UTC（北京时间减 8 小时），改完重新 `npx wrangler deploy`：

- `WINDOW_START` / `WINDOW_END`：开奖时刻会落在这个区间里
- `CLOSE_AT`：之后一律返回 closed
- `WINNERS`：名额
- `ALLOWED_ORIGINS`：允许调用的网页来源

开奖时刻按窗口记录，所以换了窗口会自动重新抽；活动开始后就别再改了。

## 看中奖名单

```sh
npx wrangler d1 execute naza-xmas --remote --command "SELECT rank, code, datetime(created_at/1000,'unixepoch','+8 hours') AS 北京时间 FROM winners ORDER BY rank"
```

## 核对别人拿来的码

```sh
npx wrangler d1 execute naza-xmas --remote --command "SELECT rank, datetime(created_at/1000,'unixepoch','+8 hours') AS 北京时间 FROM winners WHERE code='XMAS-XXXX-XXXX'"
```

查到一行就是真的；空结果就是假的或打错了（码里没有 I、L、O、0、1）。

## 测试后重置

清空中奖者、限流记录和已抽的开奖时刻：

```sh
npx wrangler d1 execute naza-xmas --remote --file=reset.sql
```

如果你在线上临时改过窗口来试，记得改回去、重新 deploy，再跑一次上面的重置。

## 想偷看开奖时刻

20:00 之后第一个人来领时才会抽出来。真想知道的话：

```sh
npx wrangler d1 execute naza-xmas --remote --command "SELECT key, datetime(value/1000,'unixepoch','+8 hours') AS 北京时间 FROM meta"
```

## 本地测试

```sh
cp .dev.vars.example .dev.vars      # 里面有 SALT 和 ALLOW_TEST="1"
npm run db:init:local
npm run dev                          # http://localhost:8787
npm test                             # 另开一个终端
npm run db:reset:local               # 随时重置本地数据
```

`npm test` 会用 `X-Test-Now` / `X-Test-IP` 伪造时间和 IP，跑完全部检查并自动重置本地数据库。

可选的第 11 项检查（确认关掉 ALLOW_TEST 后这两个头被忽略）需要再开一个本地服务：

```sh
npx wrangler d1 execute naza-xmas --local --persist-to .wrangler/notest --file=schema.sql
npx wrangler dev --local --port 8788 --persist-to .wrangler/notest --var ALLOW_TEST:0 --var WINDOW_START:2020-01-01T00:00:00Z --var WINDOW_END:2020-01-01T00:00:01Z --var CLOSE_AT:2099-01-01T00:00:00Z
NOTEST_BASE=http://localhost:8788 npm test
```

## 小提醒

一个网络（IPv4 地址，或 IPv6 的 /64 段）只能中一次。码只会还给赢得它的那台设备：同一网络下的其他设备只会收到 `{"result":"taken"}`，页面显示"这个网络已经有人中过了"，看不到别人的码。代价是：如果中奖的人换了手机或清了浏览器数据，页面上就看不到自己的码了，让他提供截图即可。

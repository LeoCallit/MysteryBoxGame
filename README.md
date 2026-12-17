# 🏀 ZBA 篮球运动员盲盒约战小游戏（Mystery Box Draft Live）

专为篮球联赛 / 约球局打造的**在线盲盒选人分队秀**：将 **20 名球员**按 **4 个 5 星、4 个 4 星、8 个 3 星、4 个 2 星** 密封入盒，支持两位队长在线约战轮流拆盲盒，其他球友多人实时在线观战互动，并可一键部署到 **Vercel** 免费游玩。

## 核心特性

- **4-4-8-4 星级强校验**：内置 NBA 球星池 / ZBA 球友池预设，支持表单可视化编辑、微信名单批量文本粘贴导入与 JSON 模板导入导出。
- **防抓包零透视洗牌**：开局在服务端采用密码学随机算法（`crypto.randomInt`）打乱封盒，绝密表 `room_boxes` 由 Supabase RLS 彻底禁止前端读取，拆一个开一个，杜绝提前偷看。
- **实时约战 + 多人直播观战**：
  - 抛硬币定先手、支持标准交替（ABAB）与蛇形选秀（ABBA）、支持每手倒计时超时自动代拆。
  - 实时剩余星级记牌器（`5★ x/4`、`4★ x/4`、`3★ x/8`、`2★ x/4`）、全员同步 3D 翻卡与 5 星金色彩带特效、Web Audio 合成音效、观众表情雨与弹幕互动。
  - 同时支持**线上双人约战**与**线下聚会同机双人投屏模式**。
- **终局战报与海报导出**：20 盒拆完自动生成 10v10 阵容与战力对比，一键复制微信群文字战报或导出高清 PNG 分队海报。

---

## 本地快速启动（零配置即可试玩）

未配置 Supabase 环境变量时，系统会自动启用「本地演示模式」，无需建库即可体验建房、双人约战、多标签页实时观战和海报导出完整流程：

```bash
npm install
npm run dev
```

打开浏览器访问 [http://localhost:3000](http://localhost:3000)。

---

## 免费部署到 Vercel + Supabase（三步上线）

### 第一步：初始化 Supabase 免费数据库
1. 登录 [Supabase](https://supabase.com/) 创建一个免费项目。
2. 在左侧菜单打开 **SQL Editor**，将本仓库 [`supabase/schema.sql`](./supabase/schema.sql) 的全部内容粘贴进去并点击 **Run**。
   - 该脚本会自动创建 5 张表、配置防透视 RLS 安全策略，并为 `rooms` 和 `room_picks` 开启 Realtime 实时推送。
3. 在 **Project Settings → API** 中记下 3 个值：
   - `Project URL` → `NEXT_PUBLIC_SUPABASE_URL`
   - `anon public` key → `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - `service_role secret` key → `SUPABASE_SERVICE_ROLE_KEY`

### 第二步：推送代码并导入 Vercel
1. 将本仓库推送到 GitHub / GitLab。
2. 打开 [Vercel](https://vercel.com/) → **Add New Project** 导入仓库。
3. 在 **Environment Variables** 中填入上面获取的 3 个环境变量：
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - `SUPABASE_SERVICE_ROLE_KEY`
4. 点击 **Deploy**，约 1 分钟后即可获得公网链接（如 `https://zba-mystery-box.vercel.app`）。

### 第三步：邀请球友开玩
- 房主打开 `/create` 配置 20 人名单并建房 → 点击 **「分享约战/观战」** 发到微信群 → 两位队长入座准备，其他球友直接点击链接实时围观拆盲盒！

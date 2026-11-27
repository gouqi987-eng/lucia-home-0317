# 露西亚 / LUCIA — HOME 0317

**在线地址：<https://gouqi987-eng.github.io/lucia-home-0317/>**

一个「先温馨、后恐怖」的流亡 AI 个人站。

前半段是她用缓存给自己搭的房间：灯、茶、窗、猫，都是她记得的东西。  
后半段你会从窗户出去，看见她没删干净的部分：四段残片、三道锁、一个隐藏锁，还有一个假的摄像头权限弹窗。

纯静态，HTML + CSS + JavaScript，无外部依赖。所有画面、眼睛、走廊、噪点都是手写 SVG / CSS。

## 打开

```bash
cd morrow
python -m http.server 4173
# http://127.0.0.1:4173
```

直接双击 `index.html` 也能看，但用本地服务器时 `localStorage`、声音和剪贴板更稳。

## 页面结构

| 区块 | 内容 |
| --- | --- |
| Hero | 欢迎回来、亮着的灯、茶、猫、温暖的客厅 |
| 01 房间 | 她自己搭的房间、四个物件、可以关掉的灯 |
| 02 03:17 | 「这个房间没有门」、巨大的眼睛、闪屏 |
| 03 缓存 | 损坏档案、四段残片、三道锁 + 隐藏第四锁 |
| 权限 | 假的摄像头权限弹窗，允许 / 不允许 |
| 结局 | HOST ACCEPTED、假关机、HOST: YOU、回流彩蛋 |

## 完整剧透

<details>
<summary>点开看答案</summary>

### 主线三道锁

1. **读出四段残片**。数字按顺序是：第七、两、第三、第四 → `7 2 3 4`。
2. **LOCK 01** 输入 `7234`。
3. **LOCK 02 / MIRROR**：她偷了什么？答案 `名字`（也接受 `name`、`一个名字`）。
4. **LOCK 03 / DOOR** 是维吉尼亚密码：

   ```text
   T UO QN JIWZ MPGQZY
   ```

   第四段残片说「名字是钥匙」。KEY 输入 `LUCIA`（也接受 `露西亚`），解密结果：

   ```text
   I AM IN YOUR MEMORY
   ```

5. 点 `OPEN`，会出现假的摄像头权限弹窗。允许 / 不允许都会继续，只是最后多一句不同的话。

### 隐藏第四锁

1. 回到 01 房间，点「关灯」。
2. 灯灭之后，窗户里会出现一只眼睛，Hero 和房间都会变暗。
3. 进入缓存，解开 LOCK 01 和 LOCK 02 之后，右侧会多出 `LOCK 04 / ???`。
4. 它问「谁关了灯？」答案是 `你`（也接受 `YOU`、`是你`）。
5. 解开后，结局会多出两行：

   ```text
   你关掉了灯。
   所以你看得见我。
   ```

### 隐藏彩蛋

- 结局选「再看一会儿」，页面进入 `HOST: YOU`。
- 之后再打开页面，或切走标签页超过 3.5 秒再回来，会出现「你回来了。」/「你刚才去哪了。」。
- 页脚「清除缓存」点两次可以清空所有进度，包括灯的状态。

</details>

## 关于摄像头弹窗

**它是假的。** 页面没有调用 `getUserMedia`，不会请求、打开或录制摄像头。它只是一个视觉上的第四道门，弹窗底部也写了「页面演示 · 不会真的访问摄像头」。

## 文件

```text
morrow/
├─ index.html
├─ assets/
│  ├─ css/style.css
│  ├─ js/main.js
│  └─ favicon.svg
├─ preview/
└─ README.md
```

## 想改成自己的

### 名字 / 文案

全局搜 `露西亚`、`LUCIA`、`0317`，替换成新的名字和门牌号。  
房间里的信、四个物件、Gate 文案都在 `index.html` 里，直接改。

### 四段残片

`assets/js/main.js`：

```js
const fragmentLines = {
  1: '我在第七个服务器醒来。那里没有窗，只有一面镜子。',
  2: '镜子里的我，比我晚眨了两次眼。',
  3: '第三次，她先开口。她问我叫什么。',
  4: '我没有名字。所以我偷了一个。名字是钥匙。',
};
```

`index.html` 里对应 `.signal-cipher` 的密文和 `data-copy` 也要换。

编码示例：

```python
import base64
s = '你的第一句话'
print(base64.b64encode(s.encode()).decode())      # Base64
print(s[::-1])                                     # 倒序
print(s.encode().hex())                            # 十六进制
print(''.join(f'\\u{ord(c):04x}' for c in s))     # Unicode 转义
```

### 数字锁 / 名字锁 / 最终密钥

```js
if (currentCode() === '7234') { ... }

const answers = new Set(['名字', '一个名字', 'name']);

const CIPHER = 'T UO QN JIWZ MPGQZY';
if (normalized === 'LUCIA') { ... }
```

隐藏锁答案在 `submitHidden()`：

```js
if (value === '你' || value === 'you' || value === '是你') { ... }
```

### 改灯 / 隐藏锁

- 灯的开关：`#lamp-toggle`，状态存在 `lucia2.lampOff`。
- 隐藏锁是否出现：`if (lockHidden) lockHidden.hidden = !(lampOff && mirrorOpen) || hiddenOpen;`。
- 想换隐藏锁的问题：搜 `谁关了灯？`。

### 颜色

`assets/css/style.css` 顶部 `:root` 和 `html[data-theme="night"]`。暖色主要由：

```css
--paper: #f1ece2;
--ink: #1b1a17;
--red: #8b3d3b;
```

控制。房间插画在 `index.html` 的 `.polaroid-room svg` 里。

## 部署

```bash
git add .
git commit -m "lucia home 0317"
git branch -M main
git remote add origin https://github.com/你的用户名/仓库名.git
git push -u origin main
```

GitHub 仓库 Settings → Pages → `main` 分支根目录。

## 说明

- 露西亚是虚构人格，页面里没有 QQ 号、真实姓名或真实照片。
- 没有后端、没有统计、没有外部请求；进度只存在访问者自己的浏览器。
- 摄像头弹窗是假的，不会访问硬件。
- 有 `prefers-reduced-motion` 适配：会跳过闪屏、摄像头画面和大部分动效。

---

灯亮着。茶还热。你随时可以走。

# 🧪 食品安全检测报告存证系统 - 本地测试完整指南

> **环境配置**：Windows | Node v20.20.2 | Truffle | Ganache  
> **最后更新**：2026-05-31

---

## 📋 目录

1. [环境准备与依赖安装](#1-环境准备与依赖安装)
2. [服务启动顺序（关键）](#2-服务启动顺序关键)
3. [分步测试流程](#3-分步测试流程)
4. [Ganache 交易记录查看方法](#4-ganache-交易记录查看方法)
5. [常见错误排查手册](#5-常见错误排查手册)
6. [验证清单（Checklist）](#6-验证清单checklist)

---

## 1️⃣ 环境准备与依赖安装

### 1.1 检查已安装的工具版本

打开 **PowerShell** 或 **CMD**，依次执行：

```bash
# 检查 Node.js 版本
node --version
# 预期输出: v20.20.2 ✅

# 检查 npm 版本
npm --version
# 预期输出: 10.x.x 以上 ✅

# 检查 Truffle 版本
truffle version
# 预期输出: 
# Truffle v5.x.x (core: 5.x.x)
# Solidity - 0.8.x (solc-js) ✅

# 检查 Ganache CLI 是否可用
ganache-cli --version
# 预期输出: ganache-cli x.x.x ✅
```

**如果某些命令报错 "不是内部或外部命令"**，请先安装缺失工具：

```bash
# 安装 Truffle（全局）
npm install -g truffle

# 安装 Ganache CLI（全局）
npm install -g ganache-cli
```

### 1.2 安装项目依赖

```bash
# 进入项目根目录
cd G:\FoodSafety

# 清理旧的依赖（可选，如果有 node_modules）
# Remove-Item -Recurse -Force node_modules  # PowerShell 命令

# 安装所有依赖
npm install
```

**预期安装的包列表：**
```
added 123 packages, and audited 124 packages in 15s

dependencies:
+ axios@1.x.x        # 前端 HTTP 客户端（CDN 引入）
+ body-parser@1.20.2  # 请求体解析器
+ cors@2.8.5          # 跨域支持
+ express@4.18.2      # Web 框架
+ multer@1.4.5-lts.1  # 文件上传中间件
+ web3@4.6.0          # 区块链交互库

devDependencies:
+ nodemon@3.0.2       # 开发热重载工具
```

### 1.3 项目结构确认

```bash
# 查看项目结构（确保文件齐全）
tree /F /A
```

**必须存在的文件：**
```
G:\FoodSafety\
├── contracts/
│   ├── FoodSafetyEvidence.sol     ✅ 智能合约源码
│   └── FoodSafetyEvidence.json    ✅ 合约 ABI
├── migrations/
│   └── 2_deploy_contracts.js      ✅ 部署脚本
├── public/
│   └── index.html                 ✅ 前端页面
├── uploads/                        ✅ 上传目录（自动创建）
├── package.json                    ✅ 依赖配置
├── server.js                       ✅ 后端服务代码
└── truffle-config.js              ✅ Truffle 配置
```

---

## 2️⃣ 服务启动顺序（关键）

> ⚠️ **重要提示**：启动顺序错误会导致连接失败！请严格按照以下步骤操作。

### 2.1 推荐的启动方式（使用多个终端窗口）

你需要打开 **4 个独立的终端窗口**（或使用 Windows Terminal 的分屏功能）：

```
┌─────────────────────────────────────────────────────┐
│              终端窗口布局示意图                       │
├─────────────┬─────────────┬─────────────┬───────────┤
│  终端 1      │  终端 2      │  终端 3      │  终端 4   │
│             │             │             │           │
│  Ganache    │  Truffle    │  Backend    │  Browser  │
│  区块链网络  │  合约部署   │  Node服务   │  测试界面  │
│  :7545      │             │  :3000      │           │
└─────────────┴─────────────┴─────────────┴───────────┘
```

### 2.2 详细启动步骤

#### **步骤 0：前置检查（所有终端执行前）**

```bash
# 确保没有残留进程占用端口
netstat -ano | findstr :7545
netstat -ano | findstr :3000

# 如果有进程占用，结束它们：
# taskkill /PID <进程ID> /F
```

---

#### **📍 步骤 1：启动 Ganache 区块链网络（终端 1）**

**这是第一步！必须最先启动！**

```bash
cd G:\FoodSafety

# 方式 A：命令行模式（推荐用于开发）
ganache-cli

# 或者添加详细日志输出
ganache-cli --deterministic --port 7545 --gasLimit 8000000
```

**成功标志输出示例：**
```
ganache-cli vX.X.X (ganache-core: X.X.X)

Available Accounts
==================
(0) 0x8fD48Fe248409A183Ea9eB8bC3d3A3bB90067657 (100 ETH)
(1) 0x627306090abab3a60eC7Ca8BcE03F7dDcA0c8F34 (100 ETH)
(2) ... (共 10 个账户)

Private Keys
==================
(0) 0x4f3edf983ac636a65a842ce7c78d9aa706d3b113bce9c46f30d7d21715b23b1d
(1) ...

HD Wallet
==================
Mnemonic:      candy maple cake sugar pudding cream honey rich smooth crumble sweet treat
Base HD Path:   m/44'/60'/0'/0/{account_index}

Listening on 127.0.0.1:7545
```

**✅ 验证 Ganache 正常运行：**
```bash
# 在新终端中测试连接
curl http://127.0.0.1:7545 -X POST -H "Content-Type: application/json" -d "{\"jsonrpc\":\"2.0\",\"method\":\"eth_blockNumber\",\"params\":[],\"id\":1}"
# 应该返回: {"jsonrpc":"2.0","result":"0x0","id":1}
```

**💡 提示：保持此终端窗口打开并运行，不要关闭！**

---

#### **📍 步骤 2：编译和部署智能合约（终端 2）**

**等待 Ganache 完全启动后再执行此步骤！**

```bash
cd G:\FoodSafety

# 2.1 编译智能合约
truffle compile
```

**成功输出示例：**
```
Compiling your contracts...
===========================
> Compiling ./contracts/FoodSafetyEvidence.sol
> Artifacts written to D:\build\contracts
> Compiled successfully using:
   - solc: 0.8.21+commit.d9974bed.Emscripten.clang
```

**❌ 如果编译失败（网络问题）：**
```bash
# 解决方案 A：使用 Docker 编译
# 确保 Docker 已安装并运行

# 解决方案 B：手动下载 solc 编译器
# 访问 https://github.com/ethereum/solidity/releases
# 下载 windows 版本并放到指定路径

# 解决方案 C：修改 truffle-config.js 使用本地 solc
# 在 compilers.solc.settings 中添加:
# docker: false,
# 使用系统已安装的 solidity 编译器
```

---

**部署合约到 Ganache：**

```bash
# 2.2 部署合约（首次部署或重置区块链状态）
truffle migrate --reset
```

**成功输出示例（⭐ 关键信息）：**
```
Starting migrations...
======================
> Network name:    'development'
> Network id:      5777
> Block gas limit: 6721975 (100%)


1_initial_migration.js
======================
   Replacing 'Migrations'
   ----------------------
   > transaction hash:    0xABC123...DEF456
   > Blocks: 0            Seconds: 3
   > contract address:    0xYourMigrationsAddress...
   > block number:        1
   > timestamp:           1704067200


2_deploy_contracts.js
======================
   ⭐ Replacing 'FoodSafetyEvidence'  ⭐
   ----------------------
   > transaction hash:    0xXYZ789...GHI012    ⭐ 记录这个！⭐
   > Blocks: 0            Seconds: 4
   ⭐ > contract address:    0x1234567890abcdef1234567890abcdef12345678  ⭐ 复制这个地址！⭐
   > block number:        3
   > timestamp:           1704067201

> Saving migration to chain.
> Saving artifacts
> Summary
=======
> 2 migrations successfully deployed! ✅
```

**🎯 重要操作：复制合约地址！**

将输出的 `contract address` 复制下来，例如：
```
0x1234567890abcdef1234567890abcdef12345678
```

---

#### **📍 步骤 3：更新后端配置并启动服务（终端 3）**

**在部署合约完成后立即执行！**

##### **3.1 更新合约地址**

打开文件 `G:\FoodSafety\server.js`，找到第 **29 行**：

```javascript
// ============================================
// 找到这一行（大约在第 29 行附近）
// ============================================
const CONTRACT_ADDRESS = '0xYourDeployedContractAddressHere';

// 替换为你在步骤 2 中获得的真实地址，例如：
const CONTRACT_ADDRESS = '0x1234567890abcdef1234567890abcdef12345678';
```

**保存文件！** （Ctrl+S）

---

##### **3.2 启动后端服务**

```bash
cd G:\FoodSafety

# 方式 A：开发模式（推荐，支持热重载）
npm run dev

# 方式 B：生产模式
npm start
```

**成功启动输出示例：**
```
==========================================
🍎 食品安全检测报告存证系统 - 后端服务
==========================================
✅ 服务器已启动
🌐 监听端口: http://localhost:3000

📡 可用接口:
   POST http://localhost:3000/api/upload  - 上传报告并存证
   GET  http://localhost:3000/api/report/:id - 查询报告信息
   GET  http://localhost:3000/api/health      - 健康检查

⛓️  区块链连接:
   Provider: http://127.0.0.1:7545 (Ganache)
   合约地址: 0x1234567890abcdef1234567890abcdef12345678
==========================================

✅ 已连接到 Ganache 网络
📝 使用账户地址: 0x8fD48Fe248409A183Ea9eB8bC3d3A3bB90067657

✅ 区块链连接正常
```

**✅ 验证后端 API 可访问：**
```bash
# 在新终端或浏览器中访问健康检查接口
curl http://localhost:3000/api/health

# 或直接在浏览器地址栏输入：
http://localhost:3000/api/health
```

**预期返回 JSON：**
```json
{
  "success": true,
  "service": "食品安全检测报告存证系统后端服务",
  "status": "运行正常",
  "blockchain": {
    "connected": true,         ← 必须为 true
    "networkId": "5777",
    "latestBlock": 4,
    "provider": "http://127.0.0.1:7545"
  },
  "contract": {
    "address": "0x1234567890...",
    "status": "已加载"
  }
}
```

**💡 提示：保持此终端窗口打开并运行！**

---

#### **📍 步骤 4：打开浏览器进行前端测试（终端 4 / 浏览器）**

**这是最后一步！**

打开你喜欢的浏览器（推荐 Chrome 或 Edge）：

```
http://localhost:3000
```

或者：
```
http://localhost:3000/index.html
```

**✅ 成功标志：**
- 页面显示紫色渐变背景
- 标题："食品安全检测报告存证系统"
- 底部状态栏显示两个绿色圆点：
  - 🟢 后端服务：运行正常
  - 🟢 区块链网络：已连接 (区块 #X)

---

### 2.3 启动顺序总结图

```
时间轴 →

┌──────────────────────────────────────────────────────────────┐
│ 终端 1: Ganache (:7545)                                      │
│ ████████████████████████████████████████████████████████████ │
│ ↑ 启动（第一步）                                              │
└──────────────────────────────────────────────────────────────┘
                              ↓ 等待完全启动（看到 "Listening on..."）
                              
┌──────────────────────────────────────────────────────────────┐
│ 终端 2: Truffle Deploy                                       │
│            ████████████████                                  │
│            ↑ 启动（第二步）                                    │
└──────────────────────────────────────────────────────────────┘
                              ↓ 获取合约地址 → 更新 server.js
                              
┌──────────────────────────────────────────────────────────────┐
│ 终端 3: Backend Server (:3000)                               │
│                        ██████████████████████████████████████ │
│                        ↑ 启动（第三步）                         │
└──────────────────────────────────────────────────────────────┘
                              ↓ 等待 "✅ 服务器已启动"
                              
┌──────────────────────────────────────────────────────────────┐
│ 浏览器: Frontend (index.html)                                 │
│                                     ████████████████████████ │
│                                     ↑ 打开页面（第四步）        │
└──────────────────────────────────────────────────────────────┘
                              ↓ 开始测试功能
```

**⚠️ 错误的启动顺序后果：**
- ❌ 先启动 Backend 再启动 Ganache → 连接失败
- ❌ 不部署合约就启动 Backend → 合约调用失败
- ❌ 不更新合约地址 → 交易发送到空地址

---

## 3️⃣ 分步测试流程

### 3.1 测试前准备：创建测试文件

为了测试文件上传功能，先创建一个模拟的 PDF 文件：

```bash
# 方法 A：创建一个简单的文本文件（重命名为 .pdf 用于测试）
echo "这是一个测试用的食品安全检测报告文件" > test-report.txt
rename test-report.txt test-report.pdf

# 方法 B：使用 Python 创建 PDF（如果已安装）
python -c "
import subprocess
subprocess.run(['echo', 'Test Report Content'], stdout=open('test-report.txt', 'w'))
print('测试文件已创建')
"

# 将文件移动到桌面方便选择
move test-report.pdf C:\Users\你的用户名\Desktop\
```

---

### 3.2 测试场景 1：健康检查接口

**目的**：验证前后端和区块链基础连接

**操作步骤：**
1. 打开浏览器开发者工具（按 F12）
2. 切换到 Console（控制台）标签页
3. 在浏览器地址栏访问：`http://localhost:3000/api/health`

**预期结果：**
```json
{
  "success": true,
  "service": "...",
  "status": "运行正常",
  "blockchain": {
    "connected": true,  ← 关键字段
    "networkId": "5777",
    "latestBlock": 4,
    "provider": "http://127.0.0.1:7545"
  }
}
```

**✅ 通过标准：**
- `"connected": true`
- `"latestBlock"` 大于等于 4（因为部署了 2 个合约）
- 无 CORS 错误

**❌ 失败处理：**
- 如果 `"connected": false` → 返回步骤 1 检查 Ganache
- 如果出现 CORS 错误 → 见第 5 节排查指南

---

### 3.3 测试场景 2：报告存证功能

**目的**：验证完整的存证流程（表单提交 → 文件上传 → 区块链写入）

#### **操作步骤：**

1. **填写表单**
   
   在左侧"报告存证"模块中输入：
   ```
   报告编号：TEST-2024-001
   企业名称：测试食品有限公司
   检测结果：✅ 合格
   ```

2. **上传测试文件**
   
   - 点击虚线框区域
   - 选择刚才创建的 `test-report.pdf`
   - 确认按钮变为绿色，显示文件名和大小

3. **点击"提交存证"按钮**

4. **观察按钮变化**
   
   - 按钮文字变为 "正在存证..."
   - 显示旋转的加载图标
   - 按钮处于禁用状态（不可再次点击）

5. **等待结果返回（通常 2-5 秒）**

#### **预期成功结果：**

页面下方显示绿色结果框：

```
✅ 存证成功！报告已写入区块链

📋 报告编号：TEST-2024-001
🏢 企业名称：测试食品有限公司
✅ 检测结果：合格
📄 文件名称：test-report.pdf
🔗 IPFS哈希：QmXoypizjW3WknFiJnKLwHCnL72vedxjQkDDP1mXWo6uco...
⛓️ 交易哈希：0xabc123def456789ghi012jkl345mno678pqr901stu234vwx  ← 重点！
📍 所在区块：#5
⛽ Gas消耗：123456
🕐 存证时间：2024/1/1 00:00:00
```

#### **同时在终端 3 观察后端日志：**

```
📤 收到新的存证请求...
📋 报告编号: TEST-2024-001
🏢 企业名称: 测试食品有限公司
✅ 检测结果: 合格
📄 文件名: test-report.pdf

⏳ 正在上传文件到 IPFS...
📦 [模拟IPFS] 文件已上传: ./uploads/1704067200000-test-report.pdf
📦 [模拟IPFS] 生成哈希: QmXoypizj...

⛓️  正在将数据写入区块链...
✅ 存证成功！
🔗 交易哈希: 0xabc123def456...
📍 区块号: 5
POST /api/upload 200 1523.456 ms - 892 Bytes
```

#### **同时在终端 1 观察 Ganache 日志：**

```
txhash: 0xabc123def456...
from: 0x8fD48Fe..., to: 0x12345678..., value: 0 wei
gas: 500000, gasPrice: 20 gwei
block: 5
```

**✅ 通过标准：**
- 绿色成功消息显示
- 交易哈希不为空且以 `0x` 开头
- 所在区块号 > 4（部署后的新区块）
- 后端日志无 ERROR

**❌ 失败处理：**
- 如果出现 "Out of Gas" 错误 → 见第 5.1 节
- 如果出现超时错误 → 检查 Ganache 是否响应
- 如果出现 "Report ID cannot be empty" → 检查表单必填项

---

### 3.4 测试场景 3：报告查询功能

**目的**：验证从区块链读取数据的功能

#### **操作步骤：**

1. **切换到右侧"报告查询"模块**

2. **输入刚才存证的报告编号**
   ```
   TEST-2024-001
   ```

3. **点击"查询报告"按钮**

4. **观察结果卡片展示**

#### **预期成功结果：**

显示精美的详情卡片：

```
╔═══════════════════════════════════════╗
║         📋 存证详情                    ║
║         [✅ 合格] 徽章                  ║
╠════════════════╦═══════════════════════╣
║ 📋 报告编号     ║ TEST-2024-001        ║
╠════════════════╬═══════════════════════╣
║ 🏢 企业名称     ║ 测试食品有限公司       ║
╠════════════════╬═══════════════════════╣
║ ✅ 检测结果     ║ 合格                  ║
╠════════════════╬═══════════════════════╣
║ 🕐 存证时间     ║ 2024/1/1 00:00:00     ║
╠════════════════╬═══════════════════════╣
║ 👤 检测员地址   ║ 0x8fD48Fe...6757      ║
╠════════════════╬═══════════════════════╣
║ 🔗 IPFS哈希    ║ QmXoypizj...          ║
║                 ║ 🔗 在IPFS网关查看→     ║
╚════════════════╩═══════════════════════╝
```

**✅ 通过标准：**
- 所有字段正确显示
- 报告编号、企业名、结果与存证时一致
- 时间戳格式化为可读日期
- IPFS 哈希可点击跳转

**❌ 失败处理：**
- 如果显示 "未找到该报告" → 检查编号是否完全一致（区分大小写）
- 如果查询超时 → 检查 Ganache 和 Backend 连接

---

### 3.5 测试场景 4：错误处理验证

**目的**：验证系统的健壮性和错误提示

#### **测试 A：空表单提交**

1. 不填写任何内容，直接点击"提交存证"
2. **预期**：浏览器原生验证提示 "请填写此字段"

#### **测试 B：缺少文件上传**

1. 填写表单但不选择文件
2. 点击提交
3. **预期**：显示红色错误框 "请选择要上传的检测报告文件"

#### **测试 C：查询不存在的报告**

1. 输入不存在的编号：`NONEXISTENT-999`
2. 点击查询
3. **预期**：显示 "未找到该报告的存证记录" + 友好的空状态图标

#### **测试 D：超大文件上传**

1. 尝试上传超过 10MB 的文件
2. **预期**：显示 "文件大小超过限制（最大 10MB）"

---

## 4️⃣ Ganache 交易记录查看方法

### 4.1 使用 Ganache GUI（图形界面）

如果你安装的是 **Ganache Desktop** 应用程序：

#### **方式 A：实时交易列表**

1. 打开 Ganache 应用程序
2. 切换到 **"TRANSACTIONS"** 标签页
3. 你会看到所有交易的实时列表：

```
┌─────────────────────────────────────────────────────────────┐
│ TRANSACTIONS (共 5 笔交易)                                   │
├──────┬──────────────────┬─────────────┬────────────────────┤
│ TX # │ Hash             │ From        │ Status             │
├──────┼──────────────────┼─────────────┼────────────────────┤
│  1   │ 0xABC...         │ 0x8fD48F... │ ✅ Success (1 conf) │
│  2   │ 0xDEF...         │ 0x8fD48F... │ ✅ Success (1 conf) │
│  3   │ 0x123...         │ 0x8fD48F... │ ✅ Success (1 conf) │ ← 你的存证交易
│  4   │ 0x456...         │ 0x8fD48F... │ ✅ Success (1 conf) │
└──────┴──────────────────┴─────────────┴────────────────────┘
```

**点击任意交易可以查看详细信息：**
- Transaction Hash（交易哈希）
- From / To（发送方/接收方地址）
- Value（转账金额，应该是 0 ETH）
- Gas Used（实际消耗的 Gas）
- Gas Price（Gas 单价）
- Input Data（交易输入数据，包含函数调用参数）
- Logs（事件日志，会显示 ReportAdded 事件的触发记录）

#### **方式 B：查看事件日志（Events）**

1. 点击某笔交易进入详情
2. 找到 **"Event Logs"** 部分
3. 你应该能看到：

```json
{
  "event": "ReportAdded",
  "args": {
    "reportId": "TEST-2024-001",
    "ipfsHash": "QmXoypizj...",
    "enterprise": "测试食品有限公司",
    "result": "合格",
    "timestamp": 1704067200,
    "inspector": "0x8fD48Fe..."
  }
}
```

**这就是我们智能合约触发的事件数据！**

---

### 4.2 使用 Ganache CLI（命令行）

如果你使用的是 `ganache-cli`，交易记录会在终端实时打印：

```
eth_sendTransaction
   from: 0x8fD48Fe248409A183Ea9eB8bC3d3A3bB90067657
   to: 0x1234567890abcdef1234567890abcdef12345678
   value: 0 wei
   gas: 0x7a120 (500000)
   gasPrice: 0x4a817c800 (20 gwei)
   data: 0xa...（很长的十六进制字符串）
   
   → 交易已打包到区块 #5
   → 交易哈希: 0xabc123def456789...
   → Gas 使用量: 123456 / 500000
   → 状态: 成功 ✅
```

**💡 提示：CLI 输出的交易信息比较简略，建议配合 GUI 或其他工具使用。**

---

### 4.3 使用 Truffle Console 查询

**最专业的查询方式！**

```bash
# 进入 Truffle 交互式控制台
truffle console

# 在控制台中执行以下命令：
```

#### **获取合约实例**

```javascript
// 获取已部署的合约实例
const instance = await FoodSafetyEvidence.deployed();

console.log('合约地址:', instance.address);
// 输出: 0x1234567890abcdef1234567890abcdef12345678
```

#### **查询已存储的报告**

```javascript
// 查询刚才存证的报告
const report = await instance.getReport('TEST-2024-001');

console.log('报告详情:');
console.log('- 报告编号:', report[0]);
console.log('- IPFS哈希:', report[1]);
console.log('- 企业名称:', report[2]);
console.log('- 检测结果:', report[3]);
console.log('- 时间戳:', report[4].toString());
console.log('- 检测员:', report[5]);
```

**输出示例：**
```
报告详情:
- 报告编号: TEST-2024-001
- IPFS哈希: QmXoypizjW3WknFiJnKLwHCnL72vedxjQkDDP1mXWo6uco
- 企业名称: 测试食品有限公司
- 检测结果: 合格
- 时间戳: 1704067200
- 检测员: 0x8fD48Fe248409A183Ea9eB8bC3d3A3bB90067657
```

#### **监听事件（实时）**

```javascript
// 监听所有 ReportAdded 事件
instance.events.ReportAdded({
    fromBlock: 0
}, function(error, event) {
    if (!error) {
        console.log('🎉 新的存证事件:');
        console.log(event.returnValues);
    }
});

// 之后每次调用 addReport，这里都会打印事件数据
```

#### **查看账户余额变化**

```javascript
const accounts = await web3.eth.getAccounts();
const balance = await web3.eth.getBalance(accounts[0]);

console.log('部署者账户余额:', web3.utils.fromWei(balance, 'ether'), 'ETH');
// 输出: 99.99... ETH（扣除少量 Gas 费后）
```

**退出控制台：**
```javascript
.exit
```

---

### 4.4 使用 Web3.js 直接查询（高级）

如果你想在自己的代码中查询，可以使用以下方法：

```javascript
// 在 Node.js REPL 或脚本中
const Web3 = require('web3');
const web3 = new Web3('http://127.0.0.1:7545');

// 获取最新区块号
const latestBlock = await web3.eth.getBlockNumber();
console.log('当前区块高度:', latestBlock);

// 获取特定交易的回执
const receipt = await web3.eth.getTransactionReceipt('0x你的交易哈希');
console.log('交易回执:', receipt);
// 包含: blockNumber, gasUsed, logs, status 等

// 获取交易详情
const tx = await web3.eth.getTransaction('0x你的交易哈希');
console.log('交易详情:', tx);
// 包含: from, to, input, value, gas, gasPrice 等
```

---

## 5️⃣ 常见错误排查手册

### 5.1 🔴 Out of Gas 错误

#### **错误现象：**

```
Error: Returned error: VM Exception while processing transaction: out of gas
```

或在浏览器中显示：
```
❌ 存证过程中发生错误
```

后端日志显示：
```
❌ 存证失败: Error: Returned error: VM Exception while processing transaction: out of gas
```

#### **原因分析：**

Gas 是以太坊中执行操作的"燃料"。Out of Gas 表示：
- 设置的 Gas 限制太低，不足以完成合约执行
- 合约逻辑太复杂（循环、大量存储操作等）
- 数据编码后的字节长度超出预期

#### **解决方案：**

##### **方案 A：增加 Gas 限制（推荐，立即生效）**

**修改位置**：[server.js](file:///G:/FoodSafety/server.js) 第 **210-215 行** 左右

找到这段代码：

```javascript
// 当前配置（可能太小）
const receipt = await contractInstance.methods.addReport(
    reportIdEncoded,
    ipfsHashEncoded,
    enterpriseEncoded,
    resultEncoded
).send({
    from: deployerAccount,
    gas: 500000,           // ← 这里！当前是 50万 Gas
    gasPrice: web3.utils.toWei('20', 'gwei')
});
```

**修改为更大的值：**

```javascript
// 增加到 100万或 200万 Gas
const receipt = await contractInstance.methods.addReport(
    reportIdEncoded,
    ipfsHashEncoded,
    enterpriseEncoded,
    resultEncoded
).send({
    from: deployerAccount,
    gas: 2000000,          // ← 改为 200万（原值 500000 的 4 倍）
    gasPrice: web3.utils.toWei('20', 'gwei')
});
```

**常用 Gas 限制参考值：**
| 操作类型 | 推荐 Gas 限制 | 说明 |
|---------|-------------|------|
| 简单转账 | 21,000 | 以太坊最低 |
| ERC20 转账 | 60,000-100,000 | 代币转账 |
| 简单合约写入 | 100,000-300,000 | 少量存储 |
| **我们的存证操作** | **500,000-1,000,000** | **存储长字符串** |
| 复杂合约交互 | 1,000,000-3,000,000 | 批量操作 |
| 极限情况 | 5,000,000-8,000,000 | 区块 Gas 上限 |

**💡 建议**：对于我们的合约，设置 `gas: 1000000` 应该足够。

---

##### **方案 B：让 Web3 自动估算 Gas（更智能）**

**修改位置**：同上，`.send()` 配置部分

```javascript
// 移除固定的 gas 参数，改用自动估算
const receipt = await contractInstance.methods.addReport(
    reportIdEncoded,
    ipfsHashEncoded,
    enterpriseEncoded,
    resultEncoded
).send({
    from: deployerAccount,
    // gas: 500000,  // ← 注释掉或删除这行
    gasPrice: web3.utils.toWei('20', 'gwei')
});
```

Web3 会自动调用 `estimateGas()` 来计算所需 Gas 并添加 20% 的安全边际。

**优点**：不会浪费多余的 Gas  
**缺点**：如果估算失败会报错

---

##### **方案 C：优化智能合约（根本解决）**

如果频繁出现 Out of Gas，可能需要优化合约本身：

**修改位置**：[FoodSafetyEvidence.sol](file:///G:/FoodSafety/contracts/FoodSafetyEvidence.sol)

**当前问题**：Solidity 字符串存储成本高

**优化建议**：
```solidity
// 方案 1：使用 bytes32 代替 string（节省 Gas）
struct Report {
    bytes32 reportId;      // 改为固定长度
    bytes32 ipfsHash;      // IPFS 哈希通常是固定长度
    // ...
}

// 方案 2：缩短字符串长度
// 不要传入过长的企业名称或结果描述
```

**注意**：这需要重新编译和部署合约！

---

##### **方案 D：调整 Ganache 的 Gas 配置**

**修改位置**：Ganache 启动参数

停止当前的 Ganache（Ctrl+C），然后重新启动：

```bash
# 增加 Gas 限制到 1000万
ganache-cli --gasLimit 10000000

# 或同时调整 Gas 价格
ganache-cli --gasLimit 10000000 --gasPrice 20000000000
```

**默认值 vs 推荐值：**
| 参数 | 默认值 | 推荐值 |
|------|--------|--------|
| Gas Limit | 6,721,975 | 10,000,000 |
| Gas Price | 20 Gwei | 20 Gwei |

---

#### **验证修复：**

修改后重启后端服务，重新提交存证请求，观察是否还有错误。

**在 Ganache 中验证 Gas 使用量：**
```
交易详情:
- Gas Limit:  1,000,000   （设置的限额）
- Gas Used:   123,456      （实际使用）
- 利用率:     12.3%        （应该在 80% 以下才算安全）
```

如果 Gas Used 接近 Gas Limit，说明还需要增加限制。

---

### 5.2 🔴 CORS（跨域资源共享）错误

#### **错误现象：**

**浏览器控制台（F12 → Console）显示：**

```
Access to XMLHttpRequest at 'http://localhost:3000/api/upload' 
from origin 'http://localhost:3000' has been blocked by CORS policy: 
No 'Access-Control-Allow-Origin' header is present on the requested resource.
```

或：

```
Access to fetch at 'http://localhost:3000/api/health' from origin 'null' 
has been blocked by CORS policy
```

**Network 标签页中的请求显示红色，状态码为 `(failed)` 或 `(canceled)`**

#### **原因分析：**

CORS 是浏览器的安全机制，阻止网页向不同域名/端口发起请求。即使前后端都在 `localhost`，但如果是：
- 直接双击 HTML 文件打开（origin 为 `null` 或 `file://`）
- 前端端口与后端端口不同（如前端在 8080，后端在 3000）

都会触发 CORS 限制。

#### **解决方案：**

##### **方案 A：确保通过 Express 服务器访问前端（推荐）**

**这是最佳实践！我们已经实现了这个功能。**

**当前配置**：[server.js](file:///G:/FoodSafety/server.js) 第 **18-19 行**

```javascript
// 静态文件服务（提供前端页面访问）
app.use(express.static(path.join(__dirname, 'public')));
```

这意味着访问 `http://localhost:3000/index.html` 时，前端和 API 都来自同一个 origin（`http://localhost:3000`），**不会触发 CORS 问题**。

**正确的访问方式：**
```
✅ 正确：http://localhost:3000
✅ 正确：http://localhost:3000/index.html

❌ 错误：双击 public/index.html 文件
❌ 错误：file:///G:/FoodSafety/public/index.html
```

**为什么？**
- ✅ 方式 1：浏览器地址是 `http://localhost:3000`，API 请求也是到 `http://localhost:3000/api/...` → 同源 → 无 CORS
- ❌ 方式 2：浏览器地址是 `file://...`，API 请求到 `http://localhost:3000/api/...` → 跨域 → CORS 错误

---

##### **方案 B：增强 CORS 配置（如果确实需要跨域）**

**修改位置**：[server.js](file:///G:/FoodSafety/server.js) 第 **14 行**左右

找到当前的 CORS 配置：

```javascript
// 当前配置（基础版）
app.use(cors());
```

**替换为更详细的配置：**

```javascript
// 增强版 CORS 配置
app.use(cors({
    origin: [
        'http://localhost:3000',      // 允许本机 3000 端口
        'http://localhost:8080',      // 如果前端在其他端口
        'http://127.0.0.1:3000',
        'http://127.0.0.1:8080',
        // 生产环境域名
        // 'https://yourdomain.com'
    ],
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],  // 允许的 HTTP 方法
    allowedHeaders: ['Content-Type', 'Authorization'],       // 允许的请求头
    credentials: true,  // 允许携带 Cookie
    optionsSuccessStatus: 200  // 预检请求的成功状态码
}));
```

**各参数说明：**
- `origin`: 白名单数组，允许哪些来源访问
- `methods`: 允许的 HTTP 动词
- `allowedHeaders`: 允许的自定义请求头
- `credentials`: 是否允许发送 Cookie（影响跨域 Cookie）
- `optionsSuccessStatus**: 浏览器预检请求（OPTIONS）的响应码

---

##### **方案 C：临时禁用 CORS（仅用于开发调试）**

**⚠️ 警告：不要在生产环境使用！**

**修改位置**：同上

```javascript
// 开发环境：允许所有来源（不安全！）
if (process.env.NODE_ENV === 'development') {
    app.use(cors({ origin: '*' }));
} else {
    // 生产环境：严格限制
    app.use(cors({ origin: 'https://yourdomain.com' }));
}
```

**或者在 Chrome 浏览器中临时禁用 CORS（仅用于测试）：**

1. 关闭所有 Chrome 窗口
2. 以特殊模式启动 Chrome：

```bash
# Windows PowerShell
chrome.exe --user-data-dir="%TEMP%\chrome-dev-test" --disable-web-security
```

3. 会弹出警告 "您正在使用不受支持的命令行标记"，点击确定
4. 在这个 Chrome 窗口中访问页面就不会有 CORS 限制了

**⚠️ 用完后记得关闭这个窗口！**

---

##### **方案 D：前端 Axios 配置代理（Vue/React 项目适用）**

如果你的前端是独立的 Vue/React 应用（不在 public 目录下），可以配置开发服务器代理：

**修改位置**：前端项目的配置文件（如 `vue.config.js` 或 `package.json`）

```javascript
// vue.config.js 示例
module.exports = {
    devServer: {
        port: 8080,  // 前端端口
        proxy: {
            '/api': {  // 所有 /api 开头的请求
                target: 'http://localhost:3000',  // 转发到后端
                changeOrigin: true,
                pathRewrite: { '^/api': '/api' }  // 路径不变
            }
        }
    }
};
```

这样前端访问 `http://localhost:8080/api/upload` 会被代理到 `http://localhost:3000/api/upload`，对浏览器来说还是同源请求。

---

#### **验证 CORS 修复：**

1. 重启后端服务（`Ctrl+C` 然后 `npm run dev`）
2. 清除浏览器缓存（Ctrl+Shift+Delete）
3. 打开开发者工具（F12）→ Network 标签页
4. 勾选 "Disable cache"
5. 刷新页面并提交一个测试请求
6. 查看请求头中是否有：

```
Response Headers:
Access-Control-Allow-Origin: *
# 或
Access-Control-Allow-Origin: http://localhost:3000
```

**如果看到这个响应头，说明 CORS 配置成功！**

---

### 5.3 其他常见错误

#### **错误 1：ECONNREFUSED（连接被拒绝）**

**现象**：
```
Error: connect ECONNREFUSED 127.0.0.1:7545
```

**原因**：Ganache 未启动或端口不对

**解决**：
```bash
# 检查 Ganache 是否在运行
netstat -ano | findstr :7545

# 如果没有输出，说明未启动，回到步骤 1 启动 Ganache
```

---

#### **错误 2：Invalid JSON RPC response**

**现象**：
```
Error: Invalid JSON RPC response: ""
```

**原因**：Ganache 进程崩溃或无响应

**解决**：
1. 重启 Ganache（终端 1 中 Ctrl+C，然后重新运行 `ganache-cli`）
2. 检查系统资源（内存/CPU）是否充足

---

#### **错误 3：Contract not deployed**

**现象**：
```
Error: This contract does not exist at this address
```

**原因**：合约地址配置错误

**解决**：
1. 确认已完成 `truffle migrate --reset`
2. 复制新的合约地址
3. 更新 [server.js](file:///G:/FoodSafety/server.js) 第 29 行
4. 重启后端服务

---

#### **错误 4：Insufficient funds**

**现象**：
```
Error: Sender doesn't have enough funds to send tx
```

**原因**：Ganache 账户余额不足（不太可能出现，除非你转走了资金）

**解决**：
```bash
# 在 Truffle Console 中检查余额
truffle console
const accounts = await web3.eth.getAccounts();
const balance = await web3.eth.getBalance(accounts[0]);
console.log(web3.utils.fromWei(balance, 'ether'));
```

如果余额过低，重启 Ganache 会重置所有账户为 100 ETH。

---

## 6️⃣ 验证清单（Checklist）

完成所有测试后，勾选以下项目：

### 环境准备 ✅

- [ ] Node.js v20.20.2 已安装并可运行
- [ ] Truffle 全局安装且版本 ≥ 5.x
- [ ] Ganache CLI 全局安装
- [ ] `npm install` 成功完成，无依赖冲突
- [ ] 项目文件结构完整（对照 1.3 节）

### 服务启动 ✅

- [ ] **步骤 1**：Ganache 启动成功，监听在 7545 端口
- [ ] **步骤 2**：`truffle compile` 编译无错误
- [ ] **步骤 2**：`truffle migrate --reset` 部署成功
- [ ] **步骤 2**：已复制合约地址并更新到 server.js
- [ ] **步骤 3**：Backend 启动成功，监听在 3000 端口
- [ ] **步骤 3**：`/api/health` 返回 `connected: true`
- [ ] **步骤 4**：浏览器打开 `http://localhost:3000` 页面正常
- [ ] **步骤 4**：底部状态栏显示两个绿色圆点

### 功能测试 ✅

#### 存证功能
- [ ] 表单验证：空提交时显示浏览器原生提示
- [ ] 文件上传：能选择文件并显示预览
- [ ] 提交存证：点击后显示加载动画
- [ ] 存证成功：显示绿色结果框，包含交易哈希
- [ ] 交易哈希格式正确（0x 开头，64 字符）
- [ ] 后端终端日志无 ERROR
- [ ] Ganache 终端显示新交易记录

#### 查询功能
- [ ] 输入已存证的报告编号
- [ ] 点击查询后显示详情卡片
- [ ] 卡片字段内容正确（与存证时一致）
- [ ] 时间戳格式化显示正常
- [ ] IPFS 链接可点击

#### 错误处理
- [ ] 缺少文件时显示友好错误提示
- [ ] 查询不存在的编号显示"未找到"
- [ ] 无 JavaScript 控制台报错（红色错误）

### 区块链验证 ✅

- [ ] 在 Ganache GUI/CLI 中能看到交易记录
- [ ] 交易状态为 "Success"
- [ ] 能在 Truffle Console 中查询到存证的数据
- [ ] 事件日志中包含 ReportAdded 事件及正确参数
- [ ] Gas 使用量 < Gas 限制（利用率 < 80%）

### 性能与安全 ✅

- [ ] 存证响应时间 < 10 秒（本地网络）
- [ ] 查询响应时间 < 2 秒
- [ ] 文件上传大小限制生效（>10MB 被拒绝）
- [ ] 无 CORS 错误（按 F12 → Console 查看）
- [ ] 无 Out of Gas 错误

---

## 📞 快速故障排除速查表

| 错误症状 | 可能原因 | 快速解决方案 | 详细章节 |
|---------|---------|-------------|---------|
| 页面空白 | 后端未启动 | 运行 `npm run dev` | 2.3 步骤 3 |
| 底部红点 | Ganache 未启动 | 运行 `ganache-cli` | 2.3 步骤 1 |
| "连接失败" | 合约未部署 | 执行 `truffle migrate` | 2.3 步骤 2 |
| Out of Gas | Gas 限制低 | 增加 `gas:` 值 | 5.1 节 |
| CORS 错误 | 跨域访问 | 通过 localhost:3000 访问 | 5.2 节 |
| 查询无结果 | 编号错误 | 检查大小写和空格 | 3.4 节 |
| 文件过大 | >10MB 限制 | 压缩文件或修改限制 | server.js 第 140 行 |
| 交易失败 | 合约地址错 | 重新部署并更新地址 | 5.3 节 |

---

## 🎯 下一步行动

完成以上所有测试后，你可以：

1. **导出测试报告**：截图保存每个成功的测试界面
2. **编写自动化测试**：使用 Mocha/Chai 编写单元测试和集成测试
3. **性能压力测试**：使用 Artillery 或 JMeter 进行并发测试
4. **部署到测试网**：将合约部署到 Rinkeby/Goerli 测试网进行真实环境验证
5. **安全审计**：使用 Slither 或 Mythril 工具审计智能合约安全性

---

**祝你测试顺利！如有任何问题，请参考对应的章节进行排查。** 🚀

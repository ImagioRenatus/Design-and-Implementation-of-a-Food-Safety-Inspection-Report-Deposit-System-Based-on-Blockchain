const express = require('express');
const { Web3 } = require('web3'); // web3 v4.x 的正确导入方式
const multer = require('multer');
const cors = require('cors');
const path = require('path');
const fs = require('fs');
const axios = require('axios');
const FormData = require('form-data');
const crypto = require('crypto'); // Node自带，无需npm install
// ============================================
// 1. 初始化 Express 应用
// ============================================
const app = express();

// 中间件配置
app.use(cors()); // 允许跨域请求
app.use(express.json()); // 解析 JSON 格式的请求体
app.use(express.urlencoded({ extended: true })); // 解析 URL 编码的请求体

// 静态文件服务（提供前端页面访问）
app.use(express.static(path.join(__dirname, 'public')));

// 服务端口配置
const PORT = process.env.PORT || 3000;

// ============================================
// 2. 配置 Web3.js 连接区块链网络
// ============================================
// 连接到本地 Ganache 网络（默认端口 7545）
const web3 = new Web3('http://127.0.0.1:7545');

// 合约地址（部署后需要替换为实际地址，这里使用占位符）
// 注意：实际部署后请从 truffle 的部署输出中获取真实地址
const CONTRACT_ADDRESS = '0x254dffcd3277C0b1660F6d42EFbB754edaBAbC2B';

// 加载合约 ABI（应用程序二进制接口）
// ABI 定义了合约的所有方法和事件接口
const contractData = require('./build/contracts/FoodSafetyEvidence.json');
const contractABI = contractData.abi;

// 创建合约实例
const contractInstance = new web3.eth.Contract(contractABI, CONTRACT_ADDRESS);

// 获取 Ganache 提供的测试账户（用于发送交易）
let deployerAccount;
web3.eth.getAccounts()
    .then(accounts => {
        deployerAccount = accounts[0]; // 使用第一个账户作为默认部署者/调用者
        console.log('✅ 已连接到 Ganache 网络');
        console.log(`📝 使用账户地址: ${deployerAccount}`);
    })
    .catch(err => {
        console.error('❌ 无法连接到 Ganache 网络:', err.message);
        console.log('💡 请确保 Ganache 正在运行 (http://127.0.0.1:7545)');
    });

// 辅助函数：验证 Web3 连接（web3 v4.x 兼容）
async function checkWeb3Connection() {
    try {
        await web3.eth.getBlockNumber();
        return true;
    } catch {
        return false;
    }
}

// ============================================
// 3. 配置 Multer 文件上传中间件
// ============================================
// 设置文件存储配置
const storage = multer.diskStorage({
    // 指定文件存储目录
    destination: function (req, file, cb) {
        const uploadDir = './uploads';
        // 如果目录不存在则自动创建
        if (!fs.existsSync(uploadDir)) {
            fs.mkdirSync(uploadDir, { recursive: true });
        }
        cb(null, uploadDir);
    },
    // 自定义文件名格式：时间戳_原始文件名
    filename: function (req, file, cb) {
        // 修复中文文件名乱码：使用 Buffer 进行编码转换
        const originalName = Buffer.from(file.originalname, 'latin1').toString('utf8');
        const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
        // 清理文件名中的非法字符
        const safeName = originalName.replace(/[^a-zA-Z0-9\u4e00-\u9fa5.\-_]/g, '_');
        cb(null, uniqueSuffix + '-' + safeName);
    }
});

// 创建 multer 实例并应用存储配置
const upload = multer({ 
    storage: storage,
    // 文件大小限制：最大 10MB
    limits: { fileSize: 10 * 1024 * 1024 },
    // 文件过滤器：只允许特定格式的文件
    fileFilter: function (req, file, cb) {
        // 允许的文件类型（PDF、图片、Word文档等）
        const allowedTypes = [
            'application/pdf',
            'image/jpeg',
            'image/png',
            'image/gif',
            'application/msword',
            'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
        ];
        
        if (allowedTypes.includes(file.mimetype)) {
            cb(null, true); // 接受文件
        } else {
            cb(new Error('不支持的文件类型！仅支持 PDF、图片和 Word 文档'), false); // 拒绝文件
        }
    }
});

// ============================================
// 4. 辅助函数：IPFS 文件上传（仅真实上传）
// ============================================

/**
 * IPFS 文件上传功能 - 必须真实上传到 IPFS
 * 需要本地运行 IPFS Desktop（API 端口 5001）
 * @param {string} filePath - 本地文件路径
 * @returns {Promise<string>} - 返回真实 IPFS CID
 * @throws {Error} IPFS 不可用时抛出错误
 */
async function uploadToIPFS(filePath) {
    console.log(`📦 [IPFS] 正在上传文件到真实 IPFS...`);
    
    const IPFS_API_URL = 'http://localhost:5001/api/v0/add';
    
    // 创建 FormData
    const formData = new FormData();
    const fileStream = fs.createReadStream(filePath);
    formData.append('file', fileStream);
    
    // 调用 IPFS API
    const response = await axios.post(IPFS_API_URL, formData, {
        headers: {
            ...formData.getHeaders(),
        }
    });
    
    const ipfsHash = response.data.Hash;
    console.log(`📦 [IPFS] 真实上传成功！CID: ${ipfsHash}`);
    return ipfsHash;
}
// ============================================
// 5. API 路由定义
// ============================================

// 获取合约信息接口（供前端直接使用 MetaMask 签名时调用）
app.get('/api/contract-info', async (req, res) => {
    try {
        const networkId = await web3.eth.getChainId();
        const blockNumber = await web3.eth.getBlockNumber();
        
        res.status(200).json({
            success: true,
            contract: {
                address: CONTRACT_ADDRESS,
                abi: contractABI,
                networkId: networkId.toString()
            },
            blockchain: {
                connected: await checkWeb3Connection(),
                chainId: networkId.toString(),
                latestBlock: Number(blockNumber)
            },
            provider: 'http://127.0.0.1:7545'
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            error: error.message
        });
    }
});

// 健康检查接口
/**
 * POST /api/upload - 上传检测报告并存证到区块链
 * 
 * 请求格式：multipart/form-data
 * 参数说明：
 *   - file: 检测报告文件（必填）
 *   - reportId: 报告编号（必填）
 *   - enterprise: 企业名称（必填）
 *   - result: 检测结果（必填）
 */
app.post('/api/upload', upload.single('file'), async (req, res) => {
    try {
        console.log('\n📤 收到新的存证请求...');
        
        // 1. 验证必要参数是否存在
        const { reportId, enterprise, result } = req.body;
        const uploadedFile = req.file;
        
        if (!uploadedFile) {
            return res.status(400).json({
                success: false,
                message: '未接收到文件，请确保字段名为 "file"'
            });
        }
        
        if (!reportId || !enterprise || !result) {
            return res.status(400).json({
                success: false,
                message: '缺少必要参数：reportId、enterprise、result 都是必填项'
            });
        }

        console.log(`📋 报告编号: ${reportId}`);
        console.log(`🏢 企业名称: ${enterprise}`);
        console.log(`✅ 检测结果: ${result}`);
        console.log(`📄 文件名: ${uploadedFile.originalname}`);

        // 2. 将文件上传到 IPFS（必须真实上传成功）
        console.log('\n⏳ 正在上传文件到 IPFS...');
        const ipfsHash = await uploadToIPFS(uploadedFile.path);

        // 【新增逻辑】计算原文件的 SHA-256 哈希，用于前端验真
        const fileBuffer = fs.readFileSync(uploadedFile.path);
        const fileHash = crypto.createHash('sha256').update(fileBuffer).digest('hex');
        console.log(`🔐 原文件SHA-256哈希: ${fileHash}`);
        
        // 3. 准备调用智能合约的数据
        console.log('\n⛓️  正在将数据写入区块链...');
        
        // web3 v4.x 中直接传递字符串即可
        // 合约已经能直接处理 string 类型，不需要手动编码
        const reportIdParam = reportId;
        const ipfsHashParam = ipfsHash;
        const enterpriseParam = enterprise;
        const resultParam = result;

        // 4. 调用智能合约的 addReport 方法
        // 使用 send 方法发送交易（会改变链上状态，消耗 Gas）
        const receipt = await contractInstance.methods.addReport(
            reportIdParam,
            ipfsHashParam,
            fileHash,     // 【新增传入文件哈希】
            enterpriseParam,
            resultParam
        ).send({
            from: deployerAccount, // 使用部署者账户发送交易
            gas: 2000000,          // 增加 Gas 限制以确保成功
            gasPrice: web3.utils.toWei('20', 'gwei') // 设置 Gas 价格
        });

        // 5. 构建成功响应
        console.log('✅ 存证成功！');
        console.log(`🔗 交易哈希: ${receipt.transactionHash}`);
        console.log(`📍 区块号: ${receipt.blockNumber}`);

        res.status(200).json({
            success: true,
            message: '食品安全检测报告存证成功',
            data: {
                reportId: reportId,
                ipfsHash: ipfsHash,
                enterprise: enterprise,
                result: result,
                fileName: uploadedFile.originalname,
                filePath: uploadedFile.path,
                blockchainInfo: {
                    transactionHash: receipt.transactionHash,
                    blockNumber: Number(receipt.blockNumber), // BigInt → Number
                    from: receipt.from,
                    to: receipt.to,
                    gasUsed: Number(receipt.gasUsed) // BigInt → Number
                },
                timestamp: new Date().toISOString()
            }
        });

    } catch (error) {
        console.error('❌ 存证失败:', error);
        
        // 处理不同类型的错误
        let errorMessage = '存证过程中发生错误';
        let statusCode = 500;
        
        if (error.message.includes('Report ID cannot be empty')) {
            errorMessage = '报告编号不能为空';
            statusCode = 400;
        } else if (error.message.includes('IPFS hash cannot be empty')) {
            errorMessage = 'IPFS 哈希不能为空';
            statusCode = 400;
        } else if (error.code === 'LIMIT_FILE_SIZE') {
            errorMessage = '文件大小超过限制（最大 10MB）';
            statusCode = 413;
        } else if (error.message.includes('不支持的文件类型')) {
            errorMessage = error.message;
            statusCode = 400;
        }
        
        res.status(statusCode).json({
            success: false,
            message: errorMessage,
            error: process.env.NODE_ENV === 'development' ? error.message : undefined
        });
    }
});

/**
 * GET /api/report/:id - 根据报告编号查询链上存证信息
 * 
 * 路径参数：
 *   - id: 报告编号（reportId）
 */
app.get('/api/report/:id', async (req, res) => {
    try {
        const reportId = req.params.id;
        console.log(`\n🔍 收到查询请求，报告编号: ${reportId}`);
        
        if (!reportId || reportId.trim() === '') {
            return res.status(400).json({
                success: false,
                message: '报告编号不能为空'
            });
        }

        // web3 v4.x 中直接传递字符串即可
        // 调用智能合约的 getReport 方法（只读操作，使用 call）
        // call 方法不会改变链上状态，不消耗 Gas，立即返回结果
        const reportData = await contractInstance.methods.getReport(
            reportId
        ).call();

        // web3 v4.x 返回的是对象，需要用属性访问方式
        // 根据合约返回顺序提取数据
        const reportArray = Object.values(reportData);
        const storedReportId = reportArray[0] || '';
        const ipfsHash = reportArray[1] || '';
        const fileHash = reportArray[2] || ''; // 【新增】文件哈希
        const enterprise = reportArray[3] || '';
        const result = reportArray[4] || '';
        const timestamp = reportArray[5] || '0';
        const inspector = reportArray[6] || '';

        // 验证查询结果是否有效
        if (!storedReportId || storedReportId === '') {
            return res.status(404).json({
                success: false,
                message: '未找到该报告的存证记录',
                reportId: reportId
            });
        }

        // 将 Unix 时间戳转换为可读的时间格式
        const formattedTimestamp = new Date(Number(timestamp) * 1000).toLocaleString('zh-CN', {
            timeZone: 'Asia/Shanghai',
            year: 'numeric',
            month: '2-digit',
            day: '2-digit',
            hour: '2-digit',
            minute: '2-digit',
            second: '2-digit'
        });

        console.log('✅ 查询成功！');
        console.log(`🏢 企业: ${enterprise}`);
        console.log(`✅ 结果: ${result}`);

        // 返回完整的报告信息
        res.status(200).json({
            success: true,
            message: '查询成功',
            data: {
                reportId: storedReportId,
                ipfsHash: ipfsHash,
                fileHash: fileHash,  // 【新增】文件哈希
                enterprise: enterprise,
                result: result,
                timestamp: Number(timestamp),
                formattedTimestamp: formattedTimestamp,
                inspector: inspector,
                // 提供 IPFS 文件访问链接（示例格式）
                ipfsGatewayUrl: `http://localhost:8081/ipfs/${ipfsHash}`
            }
        });

    } catch (error) {
        console.error('❌ 查询失败:', error);
        
        let errorMessage = '查询过程中发生错误';
        let statusCode = 500;
        
        // 检查错误信息（包括 cause 里的错误）
        const errorText = JSON.stringify(error);
        if (errorText.includes('Report not found')) {
            errorMessage = '该报告编号不存在于区块链上，请先存证';
            statusCode = 404;
        }
        
        res.status(statusCode).json({
            success: false,
            message: errorMessage,
            error: process.env.NODE_ENV === 'development' ? error.message : undefined
        });
    }
});

/**
 * GET /api/health - 健康检查接口
 * 用于监控服务状态和区块链连接情况
 */
app.get('/api/health', async (req, res) => {
    try {
        // 检查区块链连接状态（web3 v4.x 兼容方式
        const isConnected = await checkWeb3Connection();
        const networkId = await web3.eth.getChainId();
        const blockNumber = await web3.eth.getBlockNumber();
        
        res.status(200).json({
            success: true,
            service: '食品安全检测报告存证系统后端服务',
            status: '运行正常',
            uptime: process.uptime(),
            blockchain: {
                connected: isConnected,
                networkId: networkId.toString(),
                latestBlock: Number(blockNumber),
                provider: 'http://127.0.0.1:7545'
            },
            contract: {
                address: CONTRACT_ADDRESS,
                status: '已加载'
            },
            timestamp: new Date().toISOString()
        });
    } catch (error) {
        res.status(503).json({
            success: false,
            service: '食品安全检测报告存证系统后端服务',
            status: '服务异常',
            error: error.message,
            timestamp: new Date().toISOString()
        });
    }
});

// ============================================
// 6. IPFS 文件上传接口（代理）
// ============================================

/**
 * POST /api/ipfs-upload - 通过后端代理上传文件到 IPFS
 * 解决前端直接调用 IPFS API 的跨域和权限问题
 */
app.post('/api/ipfs-upload', upload.single('file'), async (req, res) => {
    try {
        const file = req.file;
        
        if (!file) {
            return res.status(400).json({
                success: false,
                message: '请选择要上传的文件'
            });
        }
        
        // 修复中文文件名乱码
        const displayFileName = Buffer.from(file.originalname, 'latin1').toString('utf8');
        console.log('📤 收到 IPFS 上传请求:', displayFileName);
        
        // 调用 IPFS 上传函数（必须真实上传成功）
        const ipfsHash = await uploadToIPFS(file.path);
        
        res.status(200).json({
            success: true,
            hash: ipfsHash,
            message: '文件已上传到 IPFS'
        });
        
    } catch (error) {
        console.error('❌ IPFS 上传失败:', error.message);
        
        // IPFS 不可用，返回明确错误
        res.status(503).json({
            success: false,
            message: `IPFS 服务不可用：${error.message}。请先启动 IPFS Desktop！`,
            error: error.message
        });
    }
});

// ============================================
// 7. 错误处理中间件
// ============================================

// 404 未找到路由处理
app.use((req, res, next) => {
    res.status(404).json({
        success: false,
        message: `接口不存在: ${req.method} ${req.originalUrl}`,
        availableEndpoints: [
            'POST /api/upload - 上传报告并存证',
            'POST /api/ipfs-upload - IPFS文件上传',
            'GET /api/report/:id - 查询报告信息',
            'GET /api/health - 健康检查'
        ]
    });
});

// 全局错误处理中间件
app.use((err, req, res, next) => {
    console.error('💥 全局错误捕获:', err.stack);
    
    // 处理 Multer 特定错误
    if (err instanceof multer.MulterError) {
        return res.status(400).json({
            success: false,
            message: '文件上传错误',
            error: err.message
        });
    }
    
    res.status(500).json({
        success: false,
        message: '服务器内部错误',
        error: process.env.NODE_ENV === 'development' ? err.message : '未知错误'
    });
});



// ============================================
// 7. 启动 HTTP 服务器
// ============================================
app.listen(PORT, '127.0.0.1', () => {
    console.log('\n==========================================');
    console.log('🍎 食品安全检测报告存证系统 - 后端服务');
    console.log('==========================================');
    console.log(`✅ 服务器已启动`);
    console.log(`🌐 监听端口: http://localhost:${PORT}`);
    console.log(`\n📡 可用接口:`);
    console.log(`   POST http://localhost:${PORT}/api/upload  - 上传报告并存证`);
    console.log(`   GET  http://localhost:${PORT}/api/report/:id - 查询报告信息`);
    console.log(`   GET  http://localhost:${PORT}/api/health      - 健康检查`);
    console.log(`\n⛓️  区块链连接:`);
    console.log(`   Provider: http://127.0.0.1:7545 (Ganache)`);
    console.log(`   合约地址: ${CONTRACT_ADDRESS}`);
    console.log('==========================================\n');
    
    // 启动时进行健康检查
    setTimeout(async () => {
        try {
            const isConnected = await checkWeb3Connection();
            if (isConnected) {
                console.log('✅ 区块链连接正常\n');
            } else {
                console.warn('⚠️  无法连接到区块链网络，请检查 Ganache 是否启动\n');
            }
        } catch (error) {
            console.error('❌ 区块链连接失败:', error.message, '\n');
        }
    }, 1000);
});

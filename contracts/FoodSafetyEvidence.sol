// SPDX-License-Identifier: MIT
pragma solidity ^0.8.19;

contract FoodSafetyEvidence {
    address public admin; // 系统管理员（监管部门）
    mapping(address => bool) public isInspector; // 认证的检测机构名单
    string[] public allReportIds; // 存储所有报告ID，供监管部门全局检索

    struct Report {
        string reportId;
        string ipfsHash;
        string fileHash; // 【新增】文件的原文件SHA-256哈希，用于消费者前端本地防伪比对
        string enterprise;
        string result;
        uint256 timestamp;
        address inspector;
    }

    event ReportAdded(string reportId, string ipfsHash, string fileHash, string enterprise, string result, uint256 timestamp, address inspector);
    event InspectorAdded(address inspector);

    mapping(string => Report) private reports;

    // 权限修饰符：仅限监管部门
    modifier onlyAdmin() {
        require(msg.sender == admin, "Only admin can perform this action");
        _;
    }

    // 权限修饰符：仅限检测机构
    modifier onlyInspector() {
        require(isInspector[msg.sender], "Only certified inspectors can upload reports");
        _;
    }

    constructor() {
        admin = msg.sender; // 部署合约的账户默认为监管部门
        isInspector[msg.sender] = true; // 方便测试，默认把部署者也设为检测机构
    }

    // 监管部门授权新的检测机构
    function addInspector(address _inspector) public onlyAdmin {
        isInspector[_inspector] = true;
        emit InspectorAdded(_inspector);
    }

    // 检测机构上传存证（修改：增加了 onlyInspector 限制 和 fileHash 字段）
    function addReport(
        string memory _reportId,
        string memory _ipfsHash,
        string memory _fileHash,
        string memory _enterprise,
        string memory _result
    ) public onlyInspector {
        require(bytes(reports[_reportId].reportId).length == 0, "Report ID already exists");
        
        reports[_reportId] = Report({
            reportId: _reportId,
            ipfsHash: _ipfsHash,
            fileHash: _fileHash,
            enterprise: _enterprise,
            result: _result,
            timestamp: block.timestamp,
            inspector: msg.sender
        });
        
        allReportIds.push(_reportId); // 保存ID以便全局检索
        
        emit ReportAdded(_reportId, _ipfsHash, _fileHash, _enterprise, _result, block.timestamp, msg.sender);
    }

    // 普通查询接口（所有人可用）
    function getReport(string memory _reportId) public view returns (
        string memory, string memory, string memory, string memory, string memory, uint256, address
    ) {
        require(bytes(reports[_reportId].reportId).length > 0, "Report not found");
        Report storage report = reports[_reportId];
        return (
            report.reportId, report.ipfsHash, report.fileHash, report.enterprise, 
            report.result, report.timestamp, report.inspector
        );
    }

    // 获取所有报告总数（监管部门使用）
    function getTotalReports() public view returns (uint256) {
        return allReportIds.length;
    }

    // 根据索引获取报告ID（监管部门使用）
    function getReportIdByIndex(uint256 index) public view returns (string memory) {
        require(index < allReportIds.length, "Index out of bounds");
        return allReportIds[index];
    }
}
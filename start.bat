REM ============================================================
REM 文件名: start.bat
REM 说明: 芒果TV移动端网站一键启动脚本（首次运行自动装依赖）
REM 作者: zyt  学号: XXXXXXXX
REM 时间: 2026-12-05
REM ============================================================
@echo off
chcp 65001 >nul
title MangoTV Server (port 8225)

REM 依赖未安装时先执行 npm install
if not exist "%~dp0backend\node_modules" (
  echo [start.bat] 首次运行，正在安装依赖...
  pushd "%~dp0backend"
  call npm install
  popd
)

echo [start.bat] 启动后端服务: http://127.0.0.1:8225
node "%~dp0backend\server.js"
pause

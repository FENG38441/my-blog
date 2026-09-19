@echo off
chcp 65001 >nul
echo ========================================
echo   MyBlog 部署脚本
echo ========================================
echo.

cd /d "%~dp0"

echo [1/4] 添加所有修改的文件...
git add -A
if %errorlevel% neq 0 (
    echo ❌ git add 失败！
    pause
    exit /b %errorlevel%
)
echo ✅ 所有文件已添加

echo.
echo [2/4] 提交代码...
set "COMMIT_MSG=%~1"
if "%COMMIT_MSG%"=="" set "COMMIT_MSG=chore: update site %date%"
echo 提交信息: %COMMIT_MSG%
git commit -m "%COMMIT_MSG%"
if %errorlevel% neq 0 (
    echo ⚠️  可能没有新的更改需要提交，继续推送...
)

echo.
echo [3/4] 推送到 GitHub...
git push origin main
if %errorlevel% neq 0 (
    echo ❌ git push 失败！请检查网络或 GitHub 认证。
    pause
    exit /b %errorlevel%
)
echo ✅ 代码已推送到 GitHub

echo.
echo [4/4] 等待 Cloudflare Pages 自动部署...
echo.
echo ========================================
echo   ✅ 部署完成！
echo   网站地址: https://www.bfbrion.top
echo   部署大约需要 2-3 分钟，请稍候刷新页面
echo ========================================
echo.
pause

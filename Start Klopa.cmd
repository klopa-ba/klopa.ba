@echo off
where py >nul 2>nul
if errorlevel 1 (
    python "%~dp0start-klopa.py"
) else (
    py -3 "%~dp0start-klopa.py"
)
if errorlevel 1 pause

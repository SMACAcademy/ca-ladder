@echo off
rem Put CA Foundation live on GitHub Pages: every test runs here on this computer, then GitHub builds and uploads. Once a day at most.
rem   Deploy.bat --dry     test only, nothing goes live
rem   Deploy.bat --again   a second deploy within 24 hours
cd /d "%~dp0"
node scripts\release.mjs %*
pause

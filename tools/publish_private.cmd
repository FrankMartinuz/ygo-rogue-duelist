@echo off
rem Publishes the private copy of the game (hosting/README.md); double-click to publish or update.
cd /d "%~dp0.."
node tools\publish_private.mjs %*
pause

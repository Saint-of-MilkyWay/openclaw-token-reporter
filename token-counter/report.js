#!/usr/bin/env node

/**
 * Token Reporter - Clear metrics with explanations
 * 
 * Usage:
 *   node report.js --tools 5    # Report with 5 tool calls this turn
 *   node report.js --reset      # Reset tool counter
 */

const { execSync } = require('child_process');
const path = require('path');

const API_USAGE = path.join(__dirname, 'api-usage.js');
const STATE_FILE = path.join(__dirname, 'tool-count.json');

const fs = require('fs');

function loadState() {
  try {
    return JSON.parse(fs.readFileSync(STATE_FILE, 'utf-8'));
  } catch {
    return { sessionTools: 0, turnTools: 0 };
  }
}

function saveState(state) {
  fs.writeFileSync(STATE_FILE, JSON.stringify(state, null, 2));
}

function format(n) {
  return parseInt(n || 0).toLocaleString();
}

function main() {
  const args = process.argv.slice(2);
  const state = loadState();
  
  let toolCount = 0;
  
  for (let i = 0; i < args.length; i++) {
    if (args[i] === '--tools' || args[i] === '-t') {
      toolCount = parseInt(args[++i]) || 0;
    } else if (args[i] === '--reset') {
      state.sessionTools = 0;
      state.turnTools = 0;
      saveState(state);
      console.log('📊 Tool counter reset');
      return;
    }
  }
  
  // Update state
  state.turnTools = toolCount;
  state.sessionTools += toolCount;
  saveState(state);
  
  // Get last turn data
  let turnInput = '?', turnCache = '0', turnOutput = '?';
  try {
    const lastReport = execSync(`node "${API_USAGE}" --last`, { encoding: 'utf-8' }).trim();
    const match = lastReport.match(/Tokens: (\d+) in(?: \(\+(\d+) cached\))? \/ (\d+) out/);
    if (match) {
      turnInput = match[1];
      turnCache = match[2] || '0';
      turnOutput = match[3];
    }
  } catch (e) {}
  
  // Get session totals
  let sessionInput = 0, sessionOutput = 0, sessionCacheRead = 0, sessionTurns = 0;
  try {
    const fullReport = execSync(`node "${API_USAGE}"`, { encoding: 'utf-8' }).trim();
    const inputMatch = fullReport.match(/Input:\s*([\d,]+)/);
    const outputMatch = fullReport.match(/Output:\s*([\d,]+)/);
    const cacheMatch = fullReport.match(/Cache Read:\s*([\d,]+)/);
    const turnsMatch = fullReport.match(/Turns:\s*(\d+)/);
    if (inputMatch) sessionInput = parseInt(inputMatch[1].replace(/,/g, ''));
    if (outputMatch) sessionOutput = parseInt(outputMatch[1].replace(/,/g, ''));
    if (cacheMatch) sessionCacheRead = parseInt(cacheMatch[1].replace(/,/g, ''));
    if (turnsMatch) sessionTurns = parseInt(turnsMatch[1]);
  } catch (e) {}

  // Calculate derived metrics
  const contextSize = parseInt(turnCache) || 0;  // Current context = this turn's cache
  const sessionNew = sessionInput + sessionOutput;
  const totalProcessed = sessionNew + sessionCacheRead;
  
  // Output clear report
  console.log(`📊 **Turn #${sessionTurns}**`);
  console.log(`   New: ${format(turnInput)} in / ${format(turnOutput)} out`);
  console.log(`   Context: ${format(turnCache)} cached (system prompt + files + history)`);
  console.log(`   Tools: ${toolCount} calls`);
  console.log(`📊 **Session**`);
  console.log(`   New tokens: ${format(sessionNew)} (${format(sessionInput)} in / ${format(sessionOutput)} out)`);
  console.log(`   Total processed: ${format(totalProcessed)} (includes ${format(sessionCacheRead)} cache re-reads)`);
}

main();

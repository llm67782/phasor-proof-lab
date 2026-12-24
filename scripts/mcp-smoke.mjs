import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {readFile,writeFile} from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
const repoRoot=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
// stdio helpers below verbatim from vendor/knolo/pack-share-smoke.mjs.
function jsonLines(text) {
  return text
    .split('\n')
    .filter((line) => line.startsWith('{'))
    .map((line) => JSON.parse(line));
}

function waitFor(read, ready, timeoutMs) {
  const started = Date.now();
  return new Promise((resolve, reject) => {
    const timer = setInterval(() => {
      let found;
      try {
        found = read().find(ready);
      } catch (error) {
        clearInterval(timer);
        reject(error);
        return;
      }
      if (found) {
        clearInterval(timer);
        resolve(found);
        return;
      }
      if (Date.now() - started > timeoutMs) {
        clearInterval(timer);
        reject(new Error('timed out waiting for the server'));
      }
    }, 25);
  });
}

function startServer(body, env) {
  const child = spawn('bash', ['--noprofile', '--norc', '-c', body], {
    cwd: repoRoot,
    env,
    detached: true,
    stdio: ['pipe', 'pipe', 'pipe'],
  });
  let stdout = '';
  let stderr = '';
  child.stdout.setEncoding('utf8');
  child.stderr.setEncoding('utf8');
  child.stdout.on('data', (chunk) => {
    stdout += chunk;
  });
  child.stderr.on('data', (chunk) => {
    stderr += chunk;
  });
  const send = (message) => {
    child.stdin.write(`${JSON.stringify(message)}\n`);
  };
  return {
    child,
    send,
    read: () => jsonLines(stdout),
    output: () => ({ stdout, stderr }),
  };
}

function stopServer(child) {
  if (!child?.pid || child.killed) return;
  try {
    process.kill(-child.pid, 'SIGTERM');
  } catch {
    child.kill('SIGTERM');
  }
}

async function initialize(session, name) {
  session.send({
    jsonrpc: '2.0',
    id: 1,
    method: 'initialize',
    params: {
      protocolVersion: '2025-11-25',
      capabilities: {},
      clientInfo: { name, version: '0.0.0' },
    },
  });
  const initialized = await waitFor(
    session.read,
    (message) => message.id === 1,
    90000
  );
  assert.equal(initialized.result.protocolVersion, '2025-11-25');
  assert.equal(initialized.result.serverInfo.name, 'knolo');
  session.send({ jsonrpc: '2.0', method: 'notifications/initialized' });
  session.send({ jsonrpc: '2.0', id: 2, method: 'tools/list' });
  const listed = await waitFor(
    session.read,
    (message) => message.id === 2,
    20000
  );
  const names = listed.result.tools.map((tool) => tool.name);
  for (const toolName of [
    'knolo_search',
    'knolo_get',
    'knolo_verify',
    'knolo_status',
  ]) {
    assert.equal(names.includes(toolName), true, toolName);
  }
}


const [config, receiver, proof] = process.argv.slice(2);
if(!config||!receiver||!proof) throw Error('config receiver proof required');
const env={PATH:process.env.PATH, HOME:receiver, LANG:'C.UTF-8'};
const body='exec '+JSON.stringify(path.join(repoRoot,'node_modules/.bin/knolo-mcp'))+' --config '+JSON.stringify(config);
const session=startServer(body,env);
try {
  await initialize(session,'phasor-receiver');
  const cases=JSON.parse(await readFile(path.join(repoRoot,'fixtures/cases.json'),'utf8'));
  const reports=[];
  let id=2;
  async function call(name,args){const current=++id;session.send({jsonrpc:'2.0',id:current,method:'tools/call',params:{name,arguments:args}});const reply=await waitFor(session.read,m=>m.id===current,20000);assert.notEqual(reply.result?.isError,true,JSON.stringify(reply));assert.ok(reply.result?.structuredContent,JSON.stringify(reply));return reply.result.structuredContent;}
  for(const c of cases){
    const searched=await call('knolo_search',{query:c.query,imageIds:['skills']});
    const hit=searched.hits.find(h=>h.excerpt.includes(c.query));assert.ok(hit,JSON.stringify(searched));assert.equal(hit.imageId,'skills');
    const receipt=searched.receipts[0];assert.match(receipt.receiptId,/^qr_/);
    const audit=JSON.parse(await readFile(path.join(receiver,'audit',receipt.receiptId+'.json'),'utf8'));assert.equal(audit.version,'openclaw-knolo-query-v1');assert.equal(audit.queryResult.version,1);
    const loaded=await call('knolo_get',{imageId:hit.imageId,objectId:hit.objectId,stateRoot:hit.stateRoot});assert.match(loaded.content,new RegExp(c.query));
    const verified=await call('knolo_verify',{imageId:'skills'});assert.equal(verified.results[0].valid,true);assert.equal(verified.results[0].stateRoot,hit.stateRoot);
    const status=await call('knolo_status',{});assert.equal(status.mounts[0].stateRoot,hit.stateRoot);
    reports.push({id:c.id,query:c.query,receiptId:receipt.receiptId,hit,loaded,verified,status});
  }
  await writeFile(path.join(proof,'mcp-results.json'),JSON.stringify(reports,null,2)+'\n');
  console.log(JSON.stringify(reports.map(x=>({id:x.id,receiptId:x.receiptId,stateRoot:x.hit.stateRoot}))));
} catch(error){process.stderr.write(session.output().stderr);throw error;} finally {stopServer(session.child);}

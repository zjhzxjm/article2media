// VoiceStudio's local native API accepts the project's existing voice references.
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { setTimeout as delay } from 'node:timers/promises';

const endpoint = 'http://127.0.0.1:3900';
const app = process.platform === 'darwin' && [
  '/Applications/VoiceStudio.app',
  path.join(os.homedir(), 'Applications/VoiceStudio.app'),
].find((candidate) => fs.existsSync(candidate));

function request(args) {
  const token = process.env.VOICESTUDIO_API_KEY;
  const headers = token ? ['--header', '@-'] : [];
  return spawnSync('curl', ['--noproxy', '*', '-fsS', ...headers, ...args], {
    encoding: 'utf8',
    input: token ? `Authorization: Bearer ${token}\n` : undefined,
  });
}

function ready() {
  const reply = request(['--max-time', '2', `${endpoint}/health`]);
  try {
    return reply.status === 0 && JSON.parse(reply.stdout).status === 'ok';
  } catch {
    return false;
  }
}

export function detectVoiceStudio() {
  const running = ready();
  return running || app ? { running, app } : null;
}

export async function runVoiceStudio(backend, voice, items, convert) {
  if (!backend.running && !ready()) {
    const launch = spawnSync('open', [backend.app], { encoding: 'utf8' });
    if (launch.status !== 0) throw new Error(`VoiceStudio 无法启动：${launch.stderr || launch.error?.message}`);
    const deadline = Date.now() + 45_000;
    while (!ready()) {
      if (Date.now() >= deadline) throw new Error('VoiceStudio 已安装，等待本机配音服务超时。请在应用内检查后端状态。');
      await delay(1000);
    }
    backend.running = true;
  }
  for (const item of items) {
    const temp = fs.mkdtempSync(path.join(path.dirname(item.out), '.voicestudio-'));
    try {
      const raw = path.join(temp, 'take.wav');
      const converted = path.join(temp, 'normalized.wav');
      const transcript = fs.readFileSync(voice.reference_text, 'utf8').trim();
      const reply = request([
        '--max-time', '180', '-o', raw,
        '--form-string', 'engine=cosyvoice', '--form-string', 'language=zh',
        '--form-string', `text=${item.text}`, '--form-string', `seed=${item.seed}`,
        '-F', `ref_audio=@${voice.reference_audio}`, '--form-string', `ref_text=${transcript}`,
        ...(item.instruct ? ['--form-string', `emotion=${item.instruct}`] : []),
        `${endpoint}/generate`,
      ]);
      if (reply.status !== 0) throw new Error(`VoiceStudio 配音失败：${reply.stderr || reply.error?.message}`);
      convert(raw, converted);
      fs.renameSync(converted, item.out);
    } finally {
      fs.rmSync(temp, { recursive: true, force: true });
    }
  }
}

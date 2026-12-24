import { AGENT_INSTALL_PROMPT } from './agent-install-prompt.ts';
import { homeCopy } from './home-copy.ts';
import { introCopy } from './intro-copy.ts';
import type { TranslatedIntro } from './intro-locales.ts';
import { SYD_ICON_BODIES } from '../components/icons/syd-icons.ts';

export const homeInstallCommands = [
  ['pipx', 'pipx install bernstein'],
  ['brew', 'brew tap chernistry/tap && brew install bernstein'],
  ['uv', 'uv tool install bernstein'],
  ['docker', 'docker run --rm ghcr.io/sipyourdrink-ltd/bernstein'],
] as const;

const labels = {
  ru: {
    method: 'Способ установки', hidePrompt: 'Скрыть запрос', copyPrompt: 'Скопировать запрос',
    copyCommand: 'Скопировать команду', command: 'Команда установки', fullText: 'Полный текст для установки',
    initCommand: 'Команда инициализации после установки', copyInit: 'Скопировать команду bernstein init',
    initGuide: 'Инициализация после pipx, brew или uv', install: 'Установка', english: 'на английском',
  },
  'zh-hans': {
    method: '安装方式', hidePrompt: '收起提示词', copyPrompt: '复制提示词',
    copyCommand: '复制命令', command: '安装命令', fullText: '完整安装文本',
    initCommand: '安装后的初始化命令', copyInit: '复制 bernstein init 命令',
    initGuide: '通过 pipx、brew 或 uv 安装后初始化', install: '安装', english: '英文',
  },
  hi: {
    method: 'स्थापना का तरीका', hidePrompt: 'प्रॉम्प्ट छिपाएँ', copyPrompt: 'प्रॉम्प्ट कॉपी करें',
    copyCommand: 'कमांड कॉपी करें', command: 'स्थापना कमांड', fullText: 'स्थापना का पूरा टेक्स्ट',
    initCommand: 'स्थापना के बाद आरंभ करने का कमांड', copyInit: 'bernstein init कमांड कॉपी करें',
    initGuide: 'pipx, brew या uv से स्थापना के बाद आरंभ करें', install: 'स्थापना', english: 'अंग्रेज़ी में',
  },
} as const;

function escape(text: string): string {
  return text.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;').replaceAll("'", '&#39;');
}

function icon(name: 'copy' | 'check' | 'arrow-up-right', size: number, hidden = false): string {
  return `<svg class="home-install-icon" width="${size}" height="${size}" viewBox="0 0 256 256" fill="currentColor" aria-hidden="true" focusable="false"${hidden ? ' hidden' : ''}${name === 'arrow-up-right' ? '' : ` data-copy-symbol="${name}"`}>${SYD_ICON_BODIES[name]}</svg>`;
}

/** Same layout contract as QuickInstall.tsx; the English command and prompt sources remain opaque. */
export function homeInstall(id: TranslatedIntro['id']): string {
  const copy = homeCopy[id];
  const text = labels[id];
  const messages = escape(JSON.stringify({
    viewPrompt: copy.showPrompt, hidePrompt: text.hidePrompt,
    copied: copy.copied, unavailable: copy.copyUnavailable, unavailableHidden: copy.copyUnavailableHidden,
  }));
  function button(target: string, label: string, aria: string, prompt = false): string {
    return `<button type="button" class="${prompt ? 'quick-copy' : 'v2-install-copy'}" data-copy="${target}" data-idle-label="${escape(label)}" data-idle-aria="${escape(aria)}" aria-label="${escape(aria)}" aria-live="polite" hidden>${icon('copy', 16)}${icon('check', 16, true)}<span data-copy-label>${escape(label)}</span></button>`;
  }
  function row(method: string, command: string, init = false): string {
    return `<div class="install-line${init ? ' install-init' : ''}"${init ? '' : ` id="install-body-${method}"`} role="group" aria-label="${escape(init ? text.initCommand : method + ' · ' + text.command)}"><code id="${init ? 'home-init' : 'home-install-' + method}" lang="en" dir="ltr" translate="no" tabindex="-1">${escape(command)}</code>${button(init ? 'home-init' : 'home-install-' + method, init ? copy.copy : text.copyCommand, init ? text.copyInit : text.copyCommand + ': ' + command)}</div>`;
  }
  return `<section id="quick-install" class="bernstein-install" data-home-install="${id}" data-home-install-labels="${messages}" aria-labelledby="quick-heading">
<header class="install-title"><h2 id="quick-heading">${escape(introCopy[id].quickTitle)}</h2><a href="https://docs.bernstein.run/en/latest/getting-started/install/" hreflang="en">${escape(copy.guide)} ${icon('arrow-up-right', 14)}</a></header>
<div data-quick-install hidden>
<div class="quick-head"><div class="quick-options" role="radiogroup" aria-label="${escape(text.method)}">
<button type="button" role="radio" data-source="setup-prompt" data-kind="prompt" aria-checked="true" tabindex="0">${escape(copy.agentPrompt)}</button>
${homeInstallCommands.map(([method]) => `<button type="button" role="radio" data-source="setup-${method}" data-kind="commands" aria-checked="false" tabindex="-1" translate="no">${method}</button>`).join('')}
</div></div>
<div class="quick-row" data-hint="setup-prompt"><p>${escape(copy.agentHint)}</p><button type="button" class="quick-view" aria-controls="home-agent-prompt" aria-expanded="false">${escape(copy.showPrompt)}</button>${button('home-agent-prompt', text.copyPrompt, text.copyPrompt, true)}</div>
<span class="quick-status" role="status" data-copy-status></span>
<pre data-quick-text id="home-agent-prompt" role="region" lang="en" dir="ltr" translate="no" tabindex="0" aria-label="${escape(text.fullText)}" hidden></pre>
${homeInstallCommands.map(([method, command]) => `<div data-hint="setup-${method}" hidden>${row(method, command)}${method === 'docker' ? `<p class="install-note">${escape(copy.docker)}</p>` : ''}</div>`).join('')}
${row('init', 'bernstein init', true)}
</div>
<div class="install-guide">
<details><summary>${escape(copy.agentPrompt)} · ${escape(text.english)}</summary><p>${escape(copy.agentHint)}</p><pre id="setup-prompt" lang="en" dir="ltr" translate="no" tabindex="0">${escape(AGENT_INSTALL_PROMPT)}</pre></details>
${homeInstallCommands.map(([method, command]) => `<details><summary>${method} · ${escape(text.install)}</summary><pre id="setup-${method}" lang="en" dir="ltr" translate="no" tabindex="0">${escape(command)}</pre>${method === 'docker' ? `<p>${escape(copy.docker)}</p>` : ''}</details>`).join('')}
<details><summary>${escape(text.initGuide)}</summary><p>${escape(copy.init)}</p><pre lang="en" dir="ltr" translate="no" tabindex="0">bernstein init</pre></details>
</div></section>`;
}

import type { IntroLanguage } from './intro-locales.ts';

// The static translations and the React homepage use exactly the same markup.
// Only fixed strings from this module are rendered, never a URL or a response.
const copy = {
  en: {
    confirm: 'i’m 18 or older and agree to the',
    section: 'ask the docs', heading: 'browse the <em>docs</em>.',
    topics: ['getting started', 'configuration', 'API reference'],
    where: 'where’s the AI assistant?', paused: 'we’ve paused the assistant while we reorganize the service.',
    open: 'ask the AI assistant', link: 'open DeepWiki', label: 'your question about Bernstein',
    notice: 'DeepWiki (Cognition) receives your question and IP address directly from your browser. questions may be public and used for AI training. leave out personal data and secrets.',
    submit: 'ask DeepWiki', cancel: 'stop', privacy: 'privacy', terms: 'Cognition terms of service',
    waiting: 'waiting for DeepWiki…', rate: 'DeepWiki has reached its limit. please try later.',
    error: 'no answer from DeepWiki. try the documentation above.', stopped: 'stopped waiting. a sent question cannot be recalled.',
    done: 'DeepWiki’s AI may be out of date. check against the current repository.', sources: 'sources',
  },
  ru: {
    confirm: 'мне есть 18 лет, и я принимаю',
    section: 'документация', heading: 'найдите <em>ответ</em>.',
    topics: ['первые шаги', 'настройка', 'справочник API'],
    where: 'куда делся ИИ-ассистент?', paused: 'мы временно отключили ассистента, пока перестраиваем сервис.',
    open: 'спросить ИИ-ассистента', link: 'открыть DeepWiki', label: 'ваш вопрос о Bernstein',
    notice: 'DeepWiki (Cognition) получит вопрос и IP-адрес прямо из браузера. вопрос может стать публичным и использоваться для обучения ИИ. не указывайте личные данные и секреты.',
    submit: 'спросить DeepWiki', cancel: 'остановить', privacy: 'конфиденциальность', terms: 'условия Cognition',
    waiting: 'ждём ответа DeepWiki…', rate: 'достигнут лимит DeepWiki. попробуйте позже.',
    error: 'DeepWiki не ответил. воспользуйтесь документацией выше.', stopped: 'ожидание остановлено. уже отправленный вопрос отозвать нельзя.',
    done: 'вики может отставать от кода. сверьте ответ с текущей версией репозитория.', sources: 'источники',
  },
  'zh-hans': {
    confirm: '我已年满 18 岁，并同意',
    section: '文档问答', heading: '浏览<em>文档</em>。',
    topics: ['快速入门', '配置', 'API 参考'],
    where: 'AI 助手去哪儿了？', paused: '我们正在调整服务，已暂时停用助手。',
    open: '向 AI 助手提问', link: '打开 DeepWiki', label: '你对 Bernstein 有什么问题？',
    notice: '浏览器会将本次问题直接发送给 DeepWiki（Cognition）。该服务会看到你的 IP 地址。问题可能公开并用于模型训练。请勿输入个人数据或机密信息。',
    submit: '向 DeepWiki 提问', cancel: '停止', privacy: '隐私政策', terms: 'Cognition 条款',
    waiting: '正在等待 DeepWiki 的回复…', rate: '已达到 DeepWiki 的使用上限，请稍后再试。',
    error: 'DeepWiki 未回复。请查看上方文档。', stopped: '已停止等待。已发送的问题无法撤回。',
    done: 'DeepWiki 的 AI 回答可能已过时，请与最新仓库核对。', sources: '来源',
  },
  hi: {
    confirm: 'मेरी उम्र कम से कम 18 साल है और मैं इन शर्तों से सहमत हूँ —',
    section: 'दस्तावेज़', heading: '<em>दस्तावेज़</em> देखें।',
    topics: ['शुरुआत', 'कॉन्फ़िगरेशन', 'API संदर्भ'],
    where: 'AI सहायक कहाँ है?', paused: 'सेवा में बदलाव के दौरान हमने सहायक को कुछ समय के लिए बंद किया है।',
    open: 'AI सहायक से पूछें', link: 'DeepWiki खोलें', label: 'Bernstein के बारे में आपका सवाल',
    notice: 'आपका ब्राउज़र यह सवाल सीधे DeepWiki (Cognition) को भेजेगा। सेवा आपका IP पता देखेगी। आपका सवाल सार्वजनिक हो सकता है और मॉडल प्रशिक्षण में इस्तेमाल हो सकता है। निजी या गोपनीय जानकारी न दें।',
    submit: 'DeepWiki से पूछें', cancel: 'रोकें', privacy: 'गोपनीयता', terms: 'Cognition की शर्तें',
    waiting: 'DeepWiki के जवाब का इंतज़ार है…', rate: 'DeepWiki की सीमा पूरी हो गई है। बाद में कोशिश करें।',
    error: 'DeepWiki से जवाब नहीं मिला। ऊपर दिए गए दस्तावेज़ देखें।', stopped: 'इंतज़ार बंद कर दिया। भेजा गया सवाल वापस नहीं लिया जा सकता।',
    done: 'DeepWiki के AI का जवाब पुराना हो सकता है। मौजूदा रिपॉज़िटरी से जाँच लें।', sources: 'स्रोत',
  },
} as const;

const topics = ['getting-started/', 'operations/CONFIG/', 'reference/openapi-reference/'];
const external = 'target="_blank" rel="noopener noreferrer"';
const arrow = '<span aria-hidden="true">↗</span>';

export function homeAssistant(id: IntroLanguage['id']) {
  const ui = copy[id];
  const direct = process.env.BERNSTEIN_DEEPWIKI_CLIENT === 'approved';
  const privacy = id === 'en' ? '/privacy' : '/' + id + '/privacy';
  const links = ui.topics.map((label, i) =>
    `<a href="https://docs.bernstein.run/en/latest/${topics[i]}" hreflang="en" ${external}>${label} ${arrow}</a>`).join('');
  // The textarea has no name. No native submission can put a question in a URL.
  const client = `<form hidden>
    <label for="deepwiki-question">${ui.label}</label>
    <textarea id="deepwiki-question" rows="2" dir="auto" maxlength="500" required autocomplete="off" spellcheck="false" aria-describedby="deepwiki-privacy"></textarea>
    <p id="deepwiki-privacy">${ui.notice} <a href="${privacy}" ${external}>${ui.privacy}</a></p>
    <div class="ask-confirm">
      <input id="deepwiki-confirm" type="checkbox" autocomplete="off" required aria-labelledby="deepwiki-age deepwiki-terms">
      <span><label id="deepwiki-age" for="deepwiki-confirm">${ui.confirm}</label> <a id="deepwiki-terms" href="https://cognition.com/legal/platform-terms-of-service" ${external}>${ui.terms}</a></span>
    </div>
    <button type="submit">${ui.submit} ↑</button>
    <button type="button" data-cancel hidden>${ui.cancel}</button>
    <p role="status" data-waiting="${ui.waiting}" data-stopped="${ui.stopped}" data-done="${ui.done}" data-rate="${ui.rate}" data-error="${ui.error}"></p>
    <div data-answer dir="auto"></div>
    <ol data-sources aria-label="${ui.sources}"></ol>
  </form>`;
  return `<div class="v2-docs-kicker">${ui.section}</div>
  <h2 class="v2-ask-h" id="ask">${ui.heading}</h2>
  <div class="ask-topics">${links}</div>
  <bernstein-ask>
    <details>
      <summary><svg aria-hidden="true" width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"><circle cx="12" cy="12" r="9.5"/><path d="${direct ? 'M12 16v.1M9.4 9a2.6 2.6 0 1 1 3.7 2.4Q12 12 12 13.1' : 'M9.5 8.5v7M14.5 8.5v7'}"/></svg>${direct ? ui.open : ui.where}</summary>
      ${direct ? client : `<p>${ui.paused}</p>`}
      <a class="ask-external" href="https://deepwiki.com/sipyourdrink-ltd/bernstein" ${external}>${ui.link} ${arrow}</a>
    </details>
  </bernstein-ask>`;
}

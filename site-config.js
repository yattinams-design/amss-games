/**
 * 一覧ページなど、サイト全体の案内の設定。
 * お問い合わせ窓口の URL と表示の ON/OFF は、ここだけを直します。
 */
(function (root) {
  'use strict';

  root.AmssSite = {
    contact: {
      enabled: true,
      url: 'https://amss-ai-room.amss-team.workers.dev/voice?from=games',
      label: 'ご意見・お問い合わせ'
    }
  };
})(typeof window !== 'undefined' ? window : globalThis);

/**
 * Explicit opt-in synthetic demo/sample fixtures (RFC 2606 example.com ONLY).
 *
 * NEVER loaded on boot, NEVER persisted into OSDK storage, and ALWAYS tagged
 * isDemo: true so the UI clearly separates sample data from live decrypted mail.
 */

import { generateX25519Keypair } from "./crypto.ts";
import { assembleClientThreads, type ClientMailThread, type DecryptedMailView } from "./relayClient.ts";
import { classifyMailTriage } from "./triage.ts";

const SAMPLE_PDF_BYTES = new TextEncoder().encode(
  "%PDF-1.4\n1 0 obj<<>>endobj\n% Synthetic Otegami Demo Attachment\n%%EOF\n",
);

export interface DemoMailboxData {
  readonly messages: readonly DecryptedMailView[];
  readonly threads: readonly ClientMailThread[];
  readonly demoRecipientPubB64url: string;
}

export async function createDemoMailbox(): Promise<DemoMailboxData> {
  const kp = await generateX25519Keypair();
  const rawSamples = [
    {
      id: "demo-msg-action",
      threadId: "demo-thr-action",
      from: "tanaka@partner.example.com",
      to: ["inbox@email.awai.network"],
      subject: "【至急・要対応】契約書ドラフトのご確認と返信（#INV-2026-0142）",
      receivedAt: "2026-12-28T06:20:00.000Z",
      text: "お世話になっております。\n添付の会議資料・請求明細（¥128,000）をご確認のうえ、2026-12-30 までにご返信をお願いいたします。",
      isRead: false,
      attachments: [
        {
          filename: "会議資料.pdf",
          contentType: "application/pdf",
          size: SAMPLE_PDF_BYTES.length,
          bytes: SAMPLE_PDF_BYTES,
          body: null,
          cid: null,
          ciphertextSha256: null,
        },
      ],
    },
    {
      id: "demo-msg-travel",
      threadId: "demo-thr-travel",
      from: "booking@airline.example.com",
      to: ["inbox@email.awai.network"],
      subject: "航空券・ホテル予約確認（PNR: AWAI78）",
      receivedAt: "2026-12-27T11:45:00.000Z",
      text: "搭乗予定日: 2027-01-12\nホテルチェックイン: 2027-01-12\nお支払い合計: ¥46,500（領収書はマイページ参照）",
      isRead: false,
      attachments: [],
    },
    {
      id: "demo-msg-finance",
      threadId: "demo-thr-finance",
      from: "billing@cloud.example.com",
      to: ["inbox@email.awai.network"],
      subject: "12月分 領収書と請求明細のお知らせ",
      receivedAt: "2026-12-26T02:10:00.000Z",
      text: "いつもご利用ありがとうございます。\n今月の決済金額: USD 24.00\n発行日: 2026-12-26",
      isRead: true,
      attachments: [],
    },
  ];

  const messages: DecryptedMailView[] = rawSamples.map((sample) => ({
    id: sample.id,
    inbox: "demo-inbox",
    envelopeId: `mail:demo:${sample.id}:raw`,
    parsedEnvelopeId: `mail:demo:${sample.id}:parsed`,
    recipientId: kp.didKey,
    recipientPubFingerprint: kp.pubFingerprint,
    custody: "self",
    from: sample.from,
    to: sample.to,
    cc: [],
    subject: sample.subject,
    messageId: `<${sample.id}@example.com>`,
    date: sample.receivedAt,
    receivedAt: sample.receivedAt,
    text: sample.text,
    html: null,
    headers: {},
    spf: "pass",
    dkim: "pass",
    dmarc: "pass",
    signals: [],
    attachments: sample.attachments,
    rawPlaintextBytes: new TextEncoder().encode(sample.text).length,
    rawChunksCount: 1,
    parsedChunksCount: 1,
    plaintextDigest: "0".repeat(64),
    ciphertextDigest: "0".repeat(64),
    cid: "bafkreidemofixture0000000000000000000000000000000000000000",
    indexChecked: false,
    zeroLeakageChecked: false,
    receiptVerification: { present: false, valid: false, trustedRelay: null },
    threadId: sample.threadId,
    isRead: sample.isRead,
    isDemo: true,
    triage: classifyMailTriage(sample),
  }));

  return {
    messages,
    threads: assembleClientThreads(messages),
    demoRecipientPubB64url: kp.pubB64url,
  };
}

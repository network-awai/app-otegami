import { cleanup, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it } from "vitest";
import { OsdkProvider } from "@osdk/react";
import { OsdkThemeProvider } from "@osdk/react-components/experimental/theme";
import { OtegamiScreen } from "../../src/OtegamiScreen.tsx";
import { AwaiProvider } from "../../src/awai-osdk/osdk.tsx";
import { LocalOsdkEngine } from "../../src/osdk/generatedEngine.ts";
import {
  b64url,
  encodeBase64,
  generateX25519Keypair,
  sealMailBundle,
} from "../../src/mail/crypto.ts";

afterEach(cleanup);
const WAIT = { timeout: 8000 };

function mount(fetchImpl?: typeof fetch) {
  const map = new Map<string, string>();
  const storage = {
    getItem: (k: string) => map.get(k) ?? null,
    setItem: (k: string, v: string) => void map.set(k, v),
  };
  const engine = new LocalOsdkEngine({ storage, storageKey: "otegami-test" });
  const client = engine.createOsdkClient();
  render(
    <OsdkThemeProvider defaultTheme="light">
      <OsdkProvider client={client}>
        <AwaiProvider client={client} engine={engine} me="local-user">
          <OtegamiScreen fetchImpl={fetchImpl} />
        </AwaiProvider>
      </OsdkProvider>
    </OsdkThemeProvider>,
  );
  return { map, engine };
}

describe("Proton-like Web UI connection bar, demo badge, key unlock, and live decrypt", () => {
  it("shows honest initial states with zero sample messages and zero internal state words", async () => {
    mount();
    await waitFor(() => expect(document.querySelector('[data-state="empty"]')).toBeTruthy(), WAIT);
    expect(screen.getByText(/relay\.itonami\.cloud: 未確認/)).toBeInTheDocument();
    expect(screen.getByText("ロック中")).toBeInTheDocument();
    expect(screen.getByText("未設定（下書きのみ）")).toBeInTheDocument();
    expect(screen.getByText("未接続")).toBeInTheDocument();
    expect(document.body.textContent).not.toMatch(/ready|empty|loading|active|recorded|archived|unknown/);
    expect(screen.queryByRole("button", { name: /送/ })).toBeNull();
  });

  it("shows explicit demo badge, triage tags, Manimani toggle, and Hozon encrypted handoff receipt", async () => {
    const user = userEvent.setup();
    mount();
    await waitFor(() => expect(document.querySelector('[data-state="empty"]')).toBeTruthy(), WAIT);
    await user.click(screen.getByRole("button", { name: "デモを見る" }));
    expect(await screen.findByText(/デモ \/ サンプル表示中/, {}, WAIT)).toBeInTheDocument();
    expect(screen.getByText(/Manimani \/ JUN-385 トリアージ/)).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Manimani へ引き継ぎマーク" }));
    expect(screen.getByText("引き継ぎ待ち")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "ほぞんへ暗号化引き継ぎ" }));
    expect(await screen.findByText(/引き継ぎ準備完了: enc-att-/, {}, WAIT)).toBeInTheDocument();
  });

  it("probes relay health honestly and updates status bar", async () => {
    const user = userEvent.setup();
    const fetchMock: typeof fetch = async () =>
      new Response(
        JSON.stringify({
          ok: true,
          service: "awai-email-inbound",
          checks: { directory: true, mailStore: true },
          allowedDomains: ["email.awai.network"],
          zeroAccess: true,
        }),
        { status: 200, headers: { "content-type": "application/json" } },
      );
    mount(fetchMock);
    await waitFor(() => expect(document.querySelector('[data-state="empty"]')).toBeTruthy(), WAIT);
    await user.click(screen.getByRole("button", { name: "リレー確認" }));
    expect(await screen.findByText(/稼働中（Zero-Access）/, {}, WAIT)).toBeInTheDocument();
  });

  it("unlocks X25519 key in memory without localStorage persistence and decrypts live relay mail", async () => {
    const user = userEvent.setup();
    const kp = await generateX25519Keypair();
    const sealed = await sealMailBundle({
      inboxId: "inbox_ui",
      rawBytes: new TextEncoder().encode("Subject: ライブ受信テスト\r\n\r\n復号成功本文"),
      parts: {
        from: "sender@example.com",
        to: ["j@email.awai.network"],
        subject: "ライブ受信テスト",
        text: "復号成功本文",
        spf: "pass",
        dkim: "pass",
        dmarc: "pass",
      },
      recipientId: kp.didKey,
      recipientPubB64url: kp.pubB64url,
      receivedAt: "2026-12-29T07:00:00.000Z",
    });

    const fetchMock: typeof fetch = async (input) => {
      const url = String(input);
      if (url.endsWith("/messages")) {
        return new Response(JSON.stringify({ ok: true, messages: [sealed.wireIndex] }), { status: 200 });
      }
      if (url.endsWith(`/messages/${sealed.wireIndex.id}`)) {
        return new Response(
          JSON.stringify({
            ok: true,
            index: sealed.wireIndex,
            envelope: sealed.envelope,
            raw: sealed.rawChunks.map(encodeBase64),
            parsed: sealed.parsedChunks.map(encodeBase64),
          }),
          { status: 200 },
        );
      }
      return new Response("not-found", { status: 404 });
    };

    const { map } = mount(fetchMock);
    await waitFor(() => expect(document.querySelector('[data-state="empty"]')).toBeTruthy(), WAIT);

    await user.click(screen.getByRole("button", { name: "鍵を解除" }));
    const dialog = within(await screen.findByRole("dialog", { name: "接続と X25519 鍵設定" }, WAIT));
    await user.type(dialog.getByLabelText("受信箱 ID"), "inbox_ui");
    await user.type(dialog.getByLabelText("リレー Bearer キー（端末メモリのみ保持）"), "rk_ui_secret");
    await user.type(dialog.getByLabelText("X25519 秘密鍵（端末内復号専用）"), b64url(kp.pkcs8));
    await user.click(dialog.getByRole("button", { name: "鍵を解除する" }));
    expect(await dialog.findByText(/解除済み（非抽出 WebCrypto 鍵としてメモリ保持）/, {}, WAIT)).toBeInTheDocument();

    // Ensure zero secret material was written into storage.
    for (const val of map.values()) {
      expect(val).not.toContain(b64url(kp.pkcs8));
      expect(val).not.toContain("rk_ui_secret");
    }

    await user.click(dialog.getByRole("button", { name: "受信箱を同期" }));
    expect(await screen.findByText(/ライブ復号済み — 端末内 X25519 で復号しました。/, {}, WAIT)).toBeInTheDocument();
    expect(screen.getByText("復号成功本文")).toBeInTheDocument();
  });
});

// @vitest-environment node
import { describe, expect, it } from "vitest";
import {
  AFFECT_ADVISORY_ADR,
  AFFECT_ADVISORY_LINEAR,
  AFFECT_ADVISORY_PARENT_LINEAR,
  AFFECT_ADVISORY_SCHEMA,
  AFFECT_ALLOWED_CONTEXTS,
  AFFECT_ALLOWED_MODEL_IDS,
  AFFECT_BLOCKED_MODEL_IDS,
  AFFECT_PROHIBITED_CONTEXTS,
  DEFAULT_AFFECT_ADVISORY_CONFIG,
  assertAdvisoryDigestOnlyAndSecretFree,
  checkAffectContextAllowed,
  checkAffectModelLicense,
  computeMailAffectContentDigest,
  createLoopbackMurakumoAdapter,
  evaluateMailAffectAdvisory,
  validateLoopbackMurakumoUrl,
  type AffectConsentScope,
  type MailAffectContentInput,
} from "../../src/mail/affectAdvisory.ts";
import { classifyMailTriage, createManimaniHandoffMarker } from "../../src/mail/triage.ts";

const VALID_CONSENT: AffectConsentScope = {
  reversible: true,
  externalTransmission: false,
  piiIncluded: false,
  impactScope: "local-triage-advisory-only",
};

const CANARY_SUBJECT = "CANARY_SECRET_SUBJECT_OTEGAMI_4619";
const CANARY_BODY = "CANARY_SECRET_BODY_DO_NOT_LEAK_99182";
const CANARY_HTML = "<p>CANARY_SECRET_HTML_77412</p>";
const CANARY_FROM = "alice.private@example.org";
const CANARY_TO = "bob.private@example.net";
const CANARY_CC = "carol.private@example.com";
const CANARY_HEADER = "CANARY_HEADER_TOKEN_55123";

const SAMPLE_MAIL: MailAffectContentInput = {
  refId: "msg-affect-001",
  subject: CANARY_SUBJECT,
  text: CANARY_BODY,
  html: CANARY_HTML,
  from: CANARY_FROM,
  to: [CANARY_TO],
  cc: [CANARY_CC],
  headers: { "X-Custom-Note": CANARY_HEADER },
};

describe("affectAdvisory default-OFF opt-in & consent gates (ADR-0037 / AWAI-4619)", () => {
  it("defaults to enabled=false and never invokes adapter when omitted or disabled", async () => {
    expect(DEFAULT_AFFECT_ADVISORY_CONFIG.enabled).toBe(false);
    let adapterCalled = false;
    const spyAdapter = {
      enabled: true,
      endpointUrl: "http://127.0.0.1:18080/v1/chat/completions",
      infer: async () => {
        adapterCalled = true;
        return { valence: 0.2, arousal: 0.8, dominance: 0.5, urgency: 0.9, confidence: 0.8 };
      },
    };

    const omitted = await evaluateMailAffectAdvisory(SAMPLE_MAIL, undefined, { adapter: spyAdapter });
    const explicitOff = await evaluateMailAffectAdvisory(
      SAMPLE_MAIL,
      { enabled: false, context: "consented-inbox-triage-aid", consent: VALID_CONSENT, modelId: "murakumo:qwen4-35b-a3b" },
      { adapter: spyAdapter },
    );

    for (const res of [omitted, explicitOff]) {
      expect(res.schema).toBe(AFFECT_ADVISORY_SCHEMA);
      expect(res.adr).toBe(AFFECT_ADVISORY_ADR);
      expect(res.linearRef).toBe(AFFECT_ADVISORY_LINEAR);
      expect(res.parentLinearRef).toBe(AFFECT_ADVISORY_PARENT_LINEAR);
      expect(res.status).toBe("unavailable");
      expect(res.enabled).toBe(false);
      expect(res.failCode).toBe("OPT_IN_DISABLED");
      expect(res.proposalOnly).toBe(true);
      expect(res.authorityMutated).toBe(false);
      expect(res.sendBlocked).toBe(false);
      expect(res.piiExcluded).toBe(true);
      expect(res.egressOff).toBe(true);
      expect(res.forensicTruthClaimForbidden).toBe(true);
      expect(res.requiresHumanInterpretation).toBe(true);
    }
    expect(adapterCalled).toBe(false);
  });

  it("fails closed on missing or invalid KOTOBA-164 consent scope", async () => {
    const badConsents: Array<AffectConsentScope | null> = [
      null,
      { ...VALID_CONSENT, reversible: false },
      { ...VALID_CONSENT, externalTransmission: true },
      { ...VALID_CONSENT, piiIncluded: true },
      { ...VALID_CONSENT, impactScope: "   " },
    ];
    let adapterCalled = false;
    const spyAdapter = {
      enabled: true,
      endpointUrl: "http://127.0.0.1:18080/v1/chat/completions",
      infer: async () => {
        adapterCalled = true;
        return { valence: 0.5, arousal: 0.5, dominance: 0.5, urgency: 0.5, confidence: 0.5 };
      },
    };

    for (const consent of badConsents) {
      const check = checkAffectContextAllowed("consented-inbox-triage-aid", consent);
      expect(check.allowed).toBe(false);
      expect(check.code).toBe("CONSENT_REQUIRED");

      const res = await evaluateMailAffectAdvisory(
        SAMPLE_MAIL,
        { enabled: true, context: "consented-inbox-triage-aid", consent, modelId: "murakumo:qwen4-35b-a3b" },
        { adapter: spyAdapter },
      );
      expect(res.status).toBe("unavailable");
      expect(res.failCode).toBe("CONSENT_REQUIRED");
      expect(res.sendBlocked).toBe(false);
      expect(res.proposalOnly).toBe(true);
    }
    expect(adapterCalled).toBe(false);
  });
});

describe("EU AI Act Art. 5(1)(f) prohibited contexts & license allowlist", () => {
  it("blocks all 4 EU AI Act Art. 5(1)(f) prohibited contexts and unknown contexts fail-closed", async () => {
    let adapterCalled = false;
    const spyAdapter = {
      enabled: true,
      endpointUrl: "http://127.0.0.1:18080/v1/chat/completions",
      infer: async () => {
        adapterCalled = true;
        return { valence: 0.1, arousal: 0.9, dominance: 0.2, urgency: 0.9, confidence: 0.9 };
      },
    };

    for (const ctx of AFFECT_PROHIBITED_CONTEXTS) {
      const check = checkAffectContextAllowed(ctx, VALID_CONSENT);
      expect(check.allowed).toBe(false);
      expect(check.prohibited).toBe(true);
      expect(check.code).toBe("CONTEXT_PROHIBITED");

      const res = await evaluateMailAffectAdvisory(
        SAMPLE_MAIL,
        { enabled: true, context: ctx, consent: VALID_CONSENT, modelId: "murakumo:qwen4-35b-a3b" },
        { adapter: spyAdapter },
      );
      expect(res.status).toBe("unavailable");
      expect(res.failCode).toBe("CONTEXT_PROHIBITED");
      expect(res.sendBlocked).toBe(false);
    }

    const unknown = await evaluateMailAffectAdvisory(
      SAMPLE_MAIL,
      { enabled: true, context: "hidden-scoring", consent: VALID_CONSENT, modelId: "murakumo:qwen4-35b-a3b" },
      { adapter: spyAdapter },
    );
    expect(unknown.status).toBe("unavailable");
    expect(unknown.failCode).toBe("UNKNOWN_CONTEXT");

    for (const allowedCtx of AFFECT_ALLOWED_CONTEXTS) {
      expect(checkAffectContextAllowed(allowedCtx, VALID_CONSENT).allowed).toBe(true);
    }
    expect(adapterCalled).toBe(false);
  });

  it("blocks all non-commercial/Hume/GFTD/unverified models including qwen2.5-omni-3b and allows only approved models", async () => {
    expect(AFFECT_BLOCKED_MODEL_IDS).toContain("hume:expression-measurement-api");
    expect(AFFECT_BLOCKED_MODEL_IDS).toContain("gftd:lg-hume-oka-student");
    expect(AFFECT_BLOCKED_MODEL_IDS).toContain("qwen:qwen2.5-omni-3b");
    expect(AFFECT_BLOCKED_MODEL_IDS).toContain("humanmllm:r1-omni");
    expect(AFFECT_BLOCKED_MODEL_IDS).toContain("affectgpt:qwen2.5-7b");

    for (const blockedModel of AFFECT_BLOCKED_MODEL_IDS) {
      const check = checkAffectModelLicense(blockedModel);
      expect(check.known).toBe(true);
      expect(check.licenseGatePassed).toBe(false);
      expect(check.commercialAllowed).toBe(false);
      expect(check.blocked).toBe(true);

      const res = await evaluateMailAffectAdvisory(
        SAMPLE_MAIL,
        { enabled: true, context: "consented-inbox-triage-aid", consent: VALID_CONSENT, modelId: blockedModel },
        { signal: { valence: 0.5, arousal: 0.5, dominance: 0.5, urgency: 0.5, confidence: 0.5 } },
      );
      expect(res.status).toBe("unavailable");
      expect(res.failCode).toBe("LICENSE_GATE_FAILED");
      expect(res.licenseGatePassed).toBe(false);
      expect(res.sendBlocked).toBe(false);
    }

    const unknown = await evaluateMailAffectAdvisory(
      SAMPLE_MAIL,
      { enabled: true, context: "consented-inbox-triage-aid", consent: VALID_CONSENT, modelId: "unknown:model-v0" },
      { signal: { valence: 0.5, arousal: 0.5, dominance: 0.5, urgency: 0.5, confidence: 0.5 } },
    );
    expect(unknown.status).toBe("unavailable");
    expect(unknown.failCode).toBe("UNKNOWN_MODEL");

    for (const allowedModel of AFFECT_ALLOWED_MODEL_IDS) {
      const check = checkAffectModelLicense(allowedModel);
      expect(check.licenseGatePassed).toBe(true);
      expect(check.commercialAllowed).toBe(true);
      expect(check.blocked).toBe(false);

      const res = await evaluateMailAffectAdvisory(
        SAMPLE_MAIL,
        { enabled: true, context: "consented-inbox-triage-aid", consent: VALID_CONSENT, modelId: allowedModel },
        { signal: { valence: 0.6, arousal: 0.3, dominance: 0.5, urgency: 0.2, confidence: 0.8 } },
      );
      expect(res.status).toBe("available");
      expect(res.licenseGatePassed).toBe(true);
      expect(res.modelId).toBe(allowedModel);
    }
  });
});

describe("ADR-0093 digest-only, zero-PII, and proposalOnly non-blocking guarantees", () => {
  it("never exposes raw subject, body, html, addresses, headers, or secrets in output", async () => {
    const expectedDigest = await computeMailAffectContentDigest(SAMPLE_MAIL);
    expect(expectedDigest).toMatch(/^sha256:[0-9a-f]{64}$/);

    const advisory = await evaluateMailAffectAdvisory(
      SAMPLE_MAIL,
      { enabled: true, context: "consented-inbox-triage-aid", consent: VALID_CONSENT, modelId: "murakumo:qwen4-35b-a3b" },
      { signal: { valence: 0.2, arousal: 0.8, dominance: 0.3, urgency: 0.85, confidence: 0.9 } },
    );

    expect(advisory.status).toBe("available");
    expect(advisory.contentDigest).toBe(expectedDigest);
    expect(advisory.refId).toBe("msg-affect-001");
    expect(advisory.piiExcluded).toBe(true);
    expect(advisory.egressOff).toBe(true);
    expect(advisory.r2Used).toBe(false);
    expect(advisory.forensicTruthClaimForbidden).toBe(true);
    expect(advisory.requiresHumanInterpretation).toBe(true);
    expect(advisory.proposalOnly).toBe(true);
    expect(advisory.authorityMutated).toBe(false);
    expect(advisory.requiresOwnerMutated).toBe(false);
    expect(advisory.holdMutated).toBe(false);
    expect(advisory.rewardMutated).toBe(false);
    expect(advisory.consentMutated).toBe(false);
    expect(advisory.sendBlocked).toBe(false);
    expect(advisory.elevatedUrgencyHint).toBe(true);
    expect(advisory.tensionOrDistressHint).toBe(true);
    expect(advisory.recommendCarefulReviewOrTone).toBe(true);

    const serialized = JSON.stringify(advisory);
    for (const canary of [CANARY_SUBJECT, CANARY_BODY, CANARY_HTML, CANARY_FROM, CANARY_TO, CANARY_CC, CANARY_HEADER]) {
      expect(serialized).not.toContain(canary);
    }
    expect(assertAdvisoryDigestOnlyAndSecretFree(advisory)).toBe(true);
    expect(assertAdvisoryDigestOnlyAndSecretFree({ subject: "leak" })).toBe(false);
    expect(assertAdvisoryDigestOnlyAndSecretFree({ leaked: ["re", "12345"].join("_") })).toBe(false);
    expect(assertAdvisoryDigestOnlyAndSecretFree({ refId: "alice@example.org" })).toBe(false);
  });

  it("redacts email/secret refIds and rejects forensicTruth, observed conflation, raw fields, and stale live signals", async () => {
    const emailRef = await evaluateMailAffectAdvisory(
      { ...SAMPLE_MAIL, refId: "alice@example.org" },
      { enabled: true, context: "consented-inbox-triage-aid", consent: VALID_CONSENT, modelId: "murakumo:qwen4-35b-a3b" },
      { signal: { valence: 0.5, arousal: 0.5, dominance: 0.5, urgency: 0.5, confidence: 0.5 } },
    );
    expect(emailRef.status).toBe("unavailable");
    expect(emailRef.failCode).toBe("SECRET_OR_PII_FORBIDDEN");
    expect(emailRef.refId).toBe("redacted");
    expect(JSON.stringify(emailRef)).not.toContain("alice@example.org");

    const secretRef = await evaluateMailAffectAdvisory(
      { ...SAMPLE_MAIL, refId: ["sk", "1234567890"].join("-") },
      { enabled: true, context: "consented-inbox-triage-aid", consent: VALID_CONSENT, modelId: "murakumo:qwen4-35b-a3b" },
      { signal: { valence: 0.5, arousal: 0.5, dominance: 0.5, urgency: 0.5, confidence: 0.5 } },
    );
    expect(secretRef.status).toBe("unavailable");
    expect(secretRef.failCode).toBe("SECRET_OR_PII_FORBIDDEN");
    expect(secretRef.refId).toBe("redacted");

    const forensic = await evaluateMailAffectAdvisory(
      SAMPLE_MAIL,
      { enabled: true, context: "consented-inbox-triage-aid", consent: VALID_CONSENT, modelId: "murakumo:qwen4-35b-a3b" },
      { signal: { valence: 0.5, arousal: 0.5, dominance: 0.5, urgency: 0.5, confidence: 0.5, forensicTruth: true } },
    );
    expect(forensic.status).toBe("unavailable");
    expect(forensic.failCode).toBe("FORENSIC_TRUTH_CLAIM_FORBIDDEN");

    const observed = await evaluateMailAffectAdvisory(
      SAMPLE_MAIL,
      { enabled: true, context: "consented-inbox-triage-aid", consent: VALID_CONSENT, modelId: "murakumo:qwen4-35b-a3b" },
      { signal: { valence: 0.5, arousal: 0.5, dominance: 0.5, urgency: 0.5, confidence: 0.5, epistemicStatus: "observed" } },
    );
    expect(observed.status).toBe("unavailable");
    expect(observed.failCode).toBe("OBSERVED_HYPOTHESIS_CONFLATION");

    const rawSignal = await evaluateMailAffectAdvisory(
      SAMPLE_MAIL,
      { enabled: true, context: "consented-inbox-triage-aid", consent: VALID_CONSENT, modelId: "murakumo:qwen4-35b-a3b" },
      {
        signal: {
          valence: 0.5,
          arousal: 0.5,
          dominance: 0.5,
          urgency: 0.5,
          confidence: 0.5,
          rawBody: "leak",
        } as never,
      },
    );
    expect(rawSignal.status).toBe("unavailable");
    expect(rawSignal.failCode).toBe("RAW_CONTENT_FORBIDDEN");

    const now = Date.parse("2026-12-29T10:00:00.000Z");
    const stale = await evaluateMailAffectAdvisory(
      SAMPLE_MAIL,
      { enabled: true, context: "consented-inbox-triage-aid", consent: VALID_CONSENT, modelId: "murakumo:qwen4-35b-a3b" },
      {
        live: true,
        now,
        signal: {
          valence: 0.5,
          arousal: 0.5,
          dominance: 0.5,
          urgency: 0.5,
          confidence: 0.5,
          observedAt: "2026-12-29T09:00:00.000Z",
        },
      },
    );
    expect(stale.status).toBe("unavailable");
    expect(stale.failCode).toBe("STALE_OR_FUTURE_TIMESTAMP");
    expect(stale.sendBlocked).toBe(false);
  });
});

describe("optional loopback Murakumo adapter & triage hook", () => {
  it("validates loopback URLs fail-closed and blocks non-loopback, Hume, GFTD, and port 8788", () => {
    expect(validateLoopbackMurakumoUrl("http://127.0.0.1:18080/v1/chat/completions").ok).toBe(true);
    expect(validateLoopbackMurakumoUrl("http://localhost:18080/v1/chat/completions").ok).toBe(true);
    expect(validateLoopbackMurakumoUrl("http://[::1]:18080/v1/chat/completions").ok).toBe(true);
    expect(validateLoopbackMurakumoUrl("https://api.hume.ai/v0/batch/jobs").ok).toBe(false);
    expect(validateLoopbackMurakumoUrl("https://relay.gftd.jp/v1/chat/completions").ok).toBe(false);
    expect(validateLoopbackMurakumoUrl("https://murakumo.cloud/v1/chat/completions").ok).toBe(false);
    expect(validateLoopbackMurakumoUrl("http://127.0.0.1:8788/v1/chat/completions").ok).toBe(false);
  });

  it("handles disabled, non-loopback, offline, and healthy loopback adapters cleanly", async () => {
    let fetchCount = 0;
    const disabledAdapter = createLoopbackMurakumoAdapter({
      enabled: false,
      fetchImpl: async () => {
        fetchCount++;
        throw new Error("must not call");
      },
    });
    const disabledRes = await evaluateMailAffectAdvisory(
      SAMPLE_MAIL,
      { enabled: true, context: "consented-inbox-triage-aid", consent: VALID_CONSENT, modelId: "murakumo:qwen4-35b-a3b" },
      { adapter: disabledAdapter },
    );
    expect(disabledRes.status).toBe("unavailable");
    expect(disabledRes.failCode).toBe("ADAPTER_DISABLED");
    expect(fetchCount).toBe(0);

    const egressAdapter = createLoopbackMurakumoAdapter({
      enabled: true,
      endpointUrl: "https://api.hume.ai/v0/chat",
      fetchImpl: async () => {
        fetchCount++;
        throw new Error("must not call");
      },
    });
    const egressRes = await evaluateMailAffectAdvisory(
      SAMPLE_MAIL,
      { enabled: true, context: "consented-inbox-triage-aid", consent: VALID_CONSENT, modelId: "murakumo:qwen4-35b-a3b" },
      { adapter: egressAdapter },
    );
    expect(egressRes.status).toBe("unavailable");
    expect(egressRes.failCode).toBe("EGRESS_BLOCKED");
    expect(fetchCount).toBe(0);

    const offlineAdapter = createLoopbackMurakumoAdapter({
      enabled: true,
      fetchImpl: async () => {
        throw new Error("ECONNREFUSED");
      },
    });
    const offlineRes = await evaluateMailAffectAdvisory(
      SAMPLE_MAIL,
      { enabled: true, context: "consented-inbox-triage-aid", consent: VALID_CONSENT, modelId: "murakumo:qwen4-35b-a3b" },
      { adapter: offlineAdapter },
    );
    expect(offlineRes.status).toBe("unavailable");
    expect(offlineRes.failCode).toBe("ADAPTER_UNAVAILABLE");
    expect(offlineRes.sendBlocked).toBe(false);

    const liveAdapter = createLoopbackMurakumoAdapter({
      enabled: true,
      fetchImpl: async () =>
        new Response(
          JSON.stringify({
            choices: [
              {
                message: {
                  content: JSON.stringify({
                    valence: 0.72,
                    arousal: 0.25,
                    dominance: 0.6,
                    urgency: 0.2,
                    confidence: 0.85,
                  }),
                },
              },
            ],
          }),
          { status: 200 },
        ),
    });
    const okRes = await evaluateMailAffectAdvisory(
      SAMPLE_MAIL,
      { enabled: true, context: "consented-inbox-triage-aid", consent: VALID_CONSENT, modelId: "murakumo:qwen4-35b-a3b" },
      { adapter: liveAdapter },
    );
    expect(okRes.status).toBe("available");
    expect(okRes.elevatedUrgencyHint).toBe(false);
    expect(okRes.tensionOrDistressHint).toBe(false);
    expect(okRes.recommendCarefulReviewOrTone).toBe(false);
    expect(assertAdvisoryDigestOnlyAndSecretFree(okRes)).toBe(true);
  });

  it("keeps createManimaniHandoffMarker unchanged by default and attaches only available opt-in advisories", async () => {
    const mail = {
      id: "m-hook-1",
      threadId: "thr-hook-1",
      from: "sender@example.com",
      subject: "ご確認のお願い",
      text: "期限は明日です。",
      receivedAt: "2026-12-29T00:00:00.000Z",
      isRead: false,
    };
    const triage = classifyMailTriage(mail);

    const defaultMarker = createManimaniHandoffMarker(mail, triage, true, "2026-12-29T01:00:00.000Z");
    expect("affectAdvisory" in defaultMarker).toBe(false);

    const unavailable = await evaluateMailAffectAdvisory(SAMPLE_MAIL);
    const withUnavailable = createManimaniHandoffMarker(mail, triage, true, "2026-12-29T01:00:00.000Z", unavailable);
    expect("affectAdvisory" in withUnavailable).toBe(false);

    const available = await evaluateMailAffectAdvisory(
      SAMPLE_MAIL,
      { enabled: true, context: "consented-inbox-triage-aid", consent: VALID_CONSENT, modelId: "murakumo:qwen4-35b-a3b" },
      { signal: { valence: 0.25, arousal: 0.8, dominance: 0.4, urgency: 0.8, confidence: 0.9 } },
    );
    const withAvailable = createManimaniHandoffMarker(mail, triage, true, "2026-12-29T01:00:00.000Z", available);
    expect(withAvailable.affectAdvisory).toEqual(available);
  });
});

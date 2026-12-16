import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { cp, mkdir, mkdtemp, readdir, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { generateClientSdkVersionTwoPointZero } from "@osdk/generator";
import { OntologyIrToFullMetadataConverter } from "@osdk/generator-converters.ontologyir";
import {
  ONTOLOGY_API_NAME,
  ONTOLOGY_DISPLAY_NAME,
  ONTOLOGY_RID,
  ONTOLOGY_SUMMARY,
  REPO_META_DISPLAY_NAME,
  REPO_META_ONTOLOGY_API_NAME,
  REPO_META_ONTOLOGY_RID,
  REPO_META_SUMMARY,
} from "./constants.mts";
import { toQueryTypeMetadata } from "./oac-kit.mts";
import { USER_MODEL } from "./user-model.mts";

type OntologyIr = Parameters<typeof OntologyIrToFullMetadataConverter.getFullMetadataFromIr>[0];

interface Target {
  readonly name: string;
  readonly entry: string;
  /** Output directory relative to osdk/ ("" = osdk/ itself). */
  readonly outDir: string;
  readonly rid: string;
  readonly apiName: string;
  readonly displayName: string;
  readonly description: string;
  readonly queryTypes: Record<string, unknown>;
}

const TARGETS: readonly Target[] = [
  {
    name: "user",
    entry: "ontology.mts",
    outDir: "",
    rid: ONTOLOGY_RID,
    apiName: ONTOLOGY_API_NAME,
    displayName: ONTOLOGY_DISPLAY_NAME,
    description: ONTOLOGY_SUMMARY,
    queryTypes: toQueryTypeMetadata(USER_MODEL, ONTOLOGY_RID),
  },
  {
    name: "repo-meta",
    entry: "repo-meta.mts",
    outDir: "repo-meta",
    rid: REPO_META_ONTOLOGY_RID,
    apiName: REPO_META_ONTOLOGY_API_NAME,
    displayName: REPO_META_DISPLAY_NAME,
    description: REPO_META_SUMMARY,
    queryTypes: {},
  },
];

/** Imported (cross-app / governance) entities are merged so the generator can resolve cross links. */
function mergeImportedIntoOntologyIr(raw: { ontology: OntologyIr; importedOntology?: Partial<OntologyIr> }): OntologyIr {
  const ont = structuredClone(raw.ontology);
  const imp = raw.importedOntology;
  if (!imp) return ont;
  return {
    ...ont,
    objectTypes: { ...(imp.objectTypes ?? {}), ...(ont.objectTypes ?? {}) },
    interfaceTypes: { ...(imp.interfaceTypes ?? {}), ...(ont.interfaceTypes ?? {}) },
    sharedPropertyTypes: { ...(imp.sharedPropertyTypes ?? {}), ...(ont.sharedPropertyTypes ?? {}) },
    linkTypes: { ...(imp.linkTypes ?? {}), ...(ont.linkTypes ?? {}) },
    actionTypes: { ...(imp.actionTypes ?? {}), ...(ont.actionTypes ?? {}) },
  };
}

const osdkDir = import.meta.dirname;
const repoRoot = resolve(osdkDir, "..");
const writeMode = process.argv.includes("--write");
const makerBin = join(repoRoot, "node_modules", ".bin", "maker");

async function generateInto(directory: string, target: Target) {
  const ontologyPath = join(directory, "ontology.json");
  execFileSync(
    makerBin,
    [
      "--input",
      join(osdkDir, target.entry),
      "--output",
      ontologyPath,
      "--lockfile",
      join(directory, "schema-lock.json"),
    ],
    { cwd: directory, stdio: "inherit" },
  );

  const rawOntologyJson = await readFile(ontologyPath, "utf8");
  const parsed = JSON.parse(rawOntologyJson) as { ontology: OntologyIr; importedOntology?: Partial<OntologyIr> };
  const metadata = OntologyIrToFullMetadataConverter.getFullMetadataFromIr(mergeImportedIntoOntologyIr(parsed));
  metadata.ontology = {
    ...metadata.ontology,
    rid: target.rid,
    apiName: target.apiName,
    displayName: target.displayName,
    description: target.description,
  };
  (metadata as { queryTypes: Record<string, unknown> }).queryTypes = {
    ...((metadata as { queryTypes?: Record<string, unknown> }).queryTypes ?? {}),
    ...target.queryTypes,
  };

  const metadataJson = `${JSON.stringify(metadata, null, 2)}\n`;
  const sdkDir = join(directory, "sdk");

  await generateClientSdkVersionTwoPointZero(
    metadata,
    `${target.apiName}/1`,
    {
      async mkdir(dirPath, options) {
        await mkdir(dirPath, options);
      },
      readdir,
      writeFile,
    },
    sdkDir,
    "module",
  );

  return { ontologyPath, rawOntologyJson, metadataJson, sdkDir };
}

async function listFiles(directory: string) {
  const entries = (await readdir(directory, { recursive: true, withFileTypes: true }))
    .filter((entry) => entry.isFile())
    .map((entry) => {
      const relDir = entry.parentPath.slice(directory.length).replace(/^\/+/, "");
      return (relDir ? join(relDir, entry.name) : entry.name).replaceAll("\\", "/");
    })
    .filter((rel) => rel !== "dist" && !rel.startsWith("dist/"))
    .sort((a, b) => (a < b ? -1 : a > b ? 1 : 0));
  return Promise.all(
    entries.map(async (rel) => ({ path: rel, bytes: await readFile(join(directory, rel)) })),
  );
}

function digestArtifacts(
  sdkFiles: Awaited<ReturnType<typeof listFiles>>,
  rawOntologyJson: string,
  metadataJson: string,
): string {
  const hash = createHash("sha256");
  const extraEntries: Array<{ path: string; bytes: Buffer }> = [
    { path: "ontology.json", bytes: Buffer.from(rawOntologyJson, "utf8") },
    { path: "ontology-metadata.json", bytes: Buffer.from(metadataJson, "utf8") },
    ...sdkFiles.map(({ path, bytes }) => ({ path: `sdk/${path}`, bytes })),
  ].sort((a, b) => (a.path < b.path ? -1 : a.path > b.path ? 1 : 0));

  for (const { path, bytes } of extraEntries) {
    hash.update(`${path}\0${bytes.length}\0`).update(bytes);
  }
  return hash.digest("hex");
}

async function processTarget(target: Target) {
  const workRoot = await mkdtemp(join(tmpdir(), `mailer-osdk-${target.name}-`));
  const firstDir = join(workRoot, "first");
  const secondDir = join(workRoot, "second");
  await mkdir(firstDir, { recursive: true });
  await mkdir(secondDir, { recursive: true });

  try {
    const first = await generateInto(firstDir, target);
    const second = await generateInto(secondDir, target);
    const firstFiles = await listFiles(first.sdkDir);
    const secondFiles = await listFiles(second.sdkDir);
    const firstDigest = digestArtifacts(firstFiles, first.rawOntologyJson, first.metadataJson);
    const secondDigest = digestArtifacts(secondFiles, second.rawOntologyJson, second.metadataJson);

    console.log(`[${target.name}] SDK SHA-256 first  ${firstDigest}`);
    console.log(`[${target.name}] SDK SHA-256 second ${secondDigest}`);

    if (
      first.rawOntologyJson !== second.rawOntologyJson ||
      first.metadataJson !== second.metadataJson ||
      firstFiles.length !== secondFiles.length ||
      firstFiles.some(
        ({ path, bytes }, idx) =>
          path !== secondFiles[idx].path || !bytes.equals(secondFiles[idx].bytes),
      )
    ) {
      throw new Error(`[${target.name}] Isolated SDK outputs differ between runs`);
    }

    const sdkManifestJson = `${JSON.stringify(
      {
        ontologyRid: target.rid,
        ontologyApiName: target.apiName,
        sdkSha256: firstDigest,
        fileCount: firstFiles.length,
        ontologyJsonSha256: createHash("sha256").update(first.rawOntologyJson, "utf8").digest("hex"),
        ontologyMetadataSha256: createHash("sha256").update(first.metadataJson, "utf8").digest("hex"),
        files: firstFiles.map(({ path, bytes }) => ({
          path: `sdk/${path}`,
          sha256: createHash("sha256").update(bytes).digest("hex"),
        })),
      },
      null,
      2,
    )}\n`;

    const outDir = join(osdkDir, target.outDir);
    await mkdir(outDir, { recursive: true });
    const targetOntologyJson = join(outDir, "ontology.json");
    const targetMetadataJson = join(outDir, "ontology-metadata.json");
    const targetManifestJson = join(outDir, "sdk-manifest.json");
    const targetSdkDir = join(outDir, "sdk");

    if (writeMode) {
      await writeFile(targetOntologyJson, first.rawOntologyJson, "utf8");
      await writeFile(targetMetadataJson, first.metadataJson, "utf8");
      await writeFile(targetManifestJson, sdkManifestJson, "utf8");
      await rm(targetSdkDir, { recursive: true, force: true });
      await cp(first.sdkDir, targetSdkDir, { recursive: true });
      console.log(
        `[${target.name}] Wrote ontology.json, ontology-metadata.json, sdk-manifest.json, and ${firstFiles.length} SDK files to ${targetSdkDir}`,
      );
    } else {
      const committedOntology = await readFile(targetOntologyJson, "utf8").catch(() => undefined);
      if (committedOntology !== first.rawOntologyJson) {
        throw new Error(
          "Checked-in osdk/ontology.json differs from Maker output; run pnpm run generate:sdk",
        );
      }
      const committedMetadata = await readFile(targetMetadataJson, "utf8").catch(() => undefined);
      if (committedMetadata !== first.metadataJson) {
        throw new Error(
          "Checked-in osdk/ontology-metadata.json differs from generated metadata; run pnpm run generate:sdk",
        );
      }
      const committedManifest = await readFile(targetManifestJson, "utf8").catch(() => undefined);
      if (committedManifest !== sdkManifestJson) {
        throw new Error(
          "Checked-in osdk/sdk-manifest.json differs from generated manifest; run pnpm run generate:sdk",
        );
      }
      const committedFiles = await listFiles(targetSdkDir).catch(() => []);
      if (
        committedFiles.length !== firstFiles.length ||
        firstFiles.some(
          ({ path, bytes }, idx) =>
            path !== committedFiles[idx].path || !bytes.equals(committedFiles[idx].bytes),
        )
      ) {
        throw new Error(
          "Checked-in osdk/sdk differs from generated output; run pnpm run generate:sdk",
        );
      }
      console.log(
        `[${target.name}] Verified ${committedFiles.length} checked-in SDK files + ontology.json + ontology-metadata.json match byte-for-byte (${firstDigest})`,
      );
    }
  } finally {
    await rm(workRoot, { recursive: true, force: true });
  }
}

for (const target of TARGETS) {
  await processTarget(target);
}

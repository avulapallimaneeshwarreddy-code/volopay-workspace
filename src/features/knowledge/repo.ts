import { createFixtureRepo } from "./fixture-repo";
import type { KnowledgeRepo } from "./types";

export type { KnowledgeRepo } from "./types";

export function shouldUseFixtureRepo(): boolean {
  return (
    process.env.AUTH_MODE === "fixture" ||
    !process.env.NEXT_PUBLIC_SUPABASE_URL ||
    !process.env.SUPABASE_SERVICE_ROLE_KEY
  );
}

const g = globalThis as unknown as { __knowledgeRepo?: KnowledgeRepo };

/** Fixture/file-backed repo under .data/ (or KNOWLEDGE_DATA_DIR), else Supabase. */
export async function getRepo(): Promise<KnowledgeRepo> {
  if (g.__knowledgeRepo) return g.__knowledgeRepo;
  if (shouldUseFixtureRepo()) {
    g.__knowledgeRepo = createFixtureRepo(process.env.KNOWLEDGE_DATA_DIR ?? ".data/knowledge");
  } else {
    const { createSupabaseRepo } = await import("./supabase-repo");
    g.__knowledgeRepo = createSupabaseRepo();
  }
  return g.__knowledgeRepo;
}

/** Test hook. */
export function setRepo(repo: KnowledgeRepo | undefined): void {
  g.__knowledgeRepo = repo;
}

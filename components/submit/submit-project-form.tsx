"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowUpRight,
  Check,
  CheckCircle2,
  ChevronUp,
  Clock,
  FolderGit2,
  ImagePlus,
  Loader2,
  Plus,
  ShieldCheck,
  Sparkles,
  Star,
  Upload,
  Users,
  X,
} from "lucide-react";
import {
  CONTRIBUTOR_ROLES,
  PROJECT_CATEGORIES,
  UNIVERSITIES,
  getUniversityShort,
  type ContributorRole,
  type ProjectCategory,
  type UniversityId,
} from "@/config/constants";
import { createClient } from "@/lib/supabase/client";
import {
  compressThumbnailToWebP,
  formatBytes,
  type CompressedImageResult,
} from "@/lib/utils/image-compress";
import { generateSlug } from "@/lib/utils/slug";
import { submitProjectAction } from "@/app/submit/actions";
import type { GitHubRepoSummary } from "@/app/api/github/repos/route";
import { cn } from "@/lib/utils";

interface SubmitProjectFormProps {
  userId: string;
  username: string;
  defaultUniversity: string;
  githubUsername: string | null;
}

interface SubmittedResult {
  id: string;
  slug: string;
  title: string;
}

function GithubIcon({ className }: { className?: string }) {
  return (
    <svg
      xmlns="http://w3.org"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
    >
      <path d="M15 22v-4a4.8 4.8 0 0 0-1-3.5c3 0 6-2 6-5.5.08-1.25-.27-2.48-1-3.5.28-1.15.28-2.35 0-3.5 0 0-1 0-3 1.5-2.64-.5-5.36-.5-8 0C6 2 5 2 5 2c-.3 1.15-.3 2.35 0 3.5A5.403 5.403 0 0 0 4 9c0 3.5 3 5.5 6 5.5-.39.49-.68 1.05-.85 1.65-.17.6-.22 1.23-.15 1.85v4" />
      <path d="M9 18c-4.51 2-5-2-7-2" />
    </svg>
  );
}


export function SubmitProjectForm({
  userId,
  username,
  defaultUniversity,
  githubUsername,
}: SubmitProjectFormProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // GitHub Import States
  const [githubInputUrl, setGithubInputUrl] = useState("");
  const [userRepos, setUserRepos] = useState<GitHubRepoSummary[]>([]);
  const [loadingUserRepos, setLoadingUserRepos] = useState(
    Boolean(githubUsername)
  );
  const [fetchingRepo, setFetchingRepo] = useState(false);
  const [importFeedback, setImportFeedback] = useState<{
    type: "success" | "error";
    message: string;
  } | null>(null);

  // Core Project Fields
  const [title, setTitle] = useState("");
  const [tagline, setTagline] = useState("");
  const [description, setDescription] = useState("");
  const [repoUrl, setRepoUrl] = useState("");
  const [liveUrl, setLiveUrl] = useState("");
  const [university, setUniversity] = useState<UniversityId>(
    (UNIVERSITIES.some((u) => u.id === defaultUniversity)
      ? defaultUniversity
      : "independent") as UniversityId
  );
  const [category, setCategory] = useState<ProjectCategory>("Web");

  // Tech Stack
  const [techStack, setTechStack] = useState<string[]>([]);
  const [techInput, setTechInput] = useState("");
  const [githubStars, setGithubStars] = useState(0);
  const [license, setLicense] = useState<string | null>(null);

  // Collaboration
  const [lookingForContributors, setLookingForContributors] = useState(false);
  const [neededRoles, setNeededRoles] = useState<ContributorRole[]>([]);
  const [contactChannel, setContactChannel] = useState("");

  // Thumbnail & Compression
  const [compressedImage, setCompressedImage] =
    useState<CompressedImageResult | null>(null);
  const [compressing, setCompressing] = useState(false);
  const [dragActive, setDragActive] = useState(false);

  // Submission State
  const [submitting, setSubmitting] = useState(false);
  const [submitStep, setSubmitStep] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [submitted, setSubmitted] = useState<SubmittedResult | null>(null);

  // Cleanup object URL on unmount or replace
  useEffect(() => {
    return () => {
      if (compressedImage?.previewUrl) {
        URL.revokeObjectURL(compressedImage.previewUrl);
      }
    };
  }, [compressedImage]);

  // Auto-load user's GitHub repos if signed in via GitHub
  useEffect(() => {
    if (!githubUsername) return;

    let cancelled = false;
    async function loadRepos() {
      setLoadingUserRepos(true);
      try {
        const res = await fetch("/api/github/repos");
        if (!res.ok) return;
        const data = (await res.json()) as { repos?: GitHubRepoSummary[] };
        if (!cancelled && Array.isArray(data.repos)) {
          setUserRepos(data.repos);
        }
      } catch {
        // Silent fail — manual URL import remains available
      } finally {
        if (!cancelled) setLoadingUserRepos(false);
      }
    }

    loadRepos();
    return () => {
      cancelled = true;
    };
  }, [githubUsername]);

  async function importFromGitHub(targetUrl: string) {
    const trimmed = targetUrl.trim();
    if (!trimmed) {
      setImportFeedback({
        type: "error",
        message: "Paste a public GitHub repository URL first.",
      });
      return;
    }

    setFetchingRepo(true);
    setImportFeedback(null);
    setFieldErrors({});

    try {
      const res = await fetch(
        `/api/github/repo?url=${encodeURIComponent(trimmed)}`
      );
      const data = await res.json();

      if (!res.ok) {
        setImportFeedback({
          type: "error",
          message: data.error || "Could not fetch repository details.",
        });
        return;
      }

      if (data.title) setTitle(data.title);
      if (data.tagline) setTagline(data.tagline);
      if (data.description) setDescription(data.description);
      if (data.repo_url) {
        setRepoUrl(data.repo_url);
        setGithubInputUrl(data.repo_url);
      }
      if (data.live_url) setLiveUrl(data.live_url);
      if (Array.isArray(data.tech_stack) && data.tech_stack.length > 0) {
        setTechStack(data.tech_stack.slice(0, 12));
      }
      setGithubStars(typeof data.github_stars === "number" ? data.github_stars : 0);
      setLicense(data.license || null);

      setImportFeedback({
        type: "success",
        message: `Synced ${data.full_name}${
          data.license ? ` · ${data.license}` : ""
        }. Review details & add a thumbnail.`,
      });
    } catch {
      setImportFeedback({
        type: "error",
        message: "Network error while fetching from GitHub.",
      });
    } finally {
      setFetchingRepo(false);
    }
  }

  async function handleThumbnailFile(file: File) {
    setFormError(null);
    setFieldErrors((prev) => {
      const next = { ...prev };
      delete next.thumbnail_url;
      return next;
    });
    setCompressing(true);

    try {
      const result = await compressThumbnailToWebP(file);
      setCompressedImage((prev) => {
        if (prev?.previewUrl) URL.revokeObjectURL(prev.previewUrl);
        return result;
      });
    } catch (err) {
      setFormError(
        err instanceof Error ? err.message : "Failed to process image."
      );
    } finally {
      setCompressing(false);
    }
  }

  function addTechTag(raw: string) {
    const items = raw
      .split(",")
      .map((s) => s.trim())
      .filter((s) => s.length > 0 && s.length <= 32);

    if (items.length === 0) return;

    setTechStack((prev) => {
      const existingLower = new Set(prev.map((t) => t.toLowerCase()));
      const merged = [...prev];
      for (const item of items) {
        if (!existingLower.has(item.toLowerCase()) && merged.length < 12) {
          existingLower.add(item.toLowerCase());
          merged.push(item);
        }
      }
      return merged;
    });

    setTechInput("");
    setFieldErrors((prev) => {
      const next = { ...prev };
      delete next.tech_stack;
      return next;
    });
  }

  function removeTechTag(tag: string) {
    setTechStack((prev) => prev.filter((item) => item !== tag));
  }

  function toggleRole(role: ContributorRole) {
    setNeededRoles((prev) => {
      if (prev.includes(role)) {
        return prev.filter((r) => r !== role);
      }
      if (prev.length >= 8) return prev;
      return [...prev, role];
    });
    setFieldErrors((prev) => {
      const next = { ...prev };
      delete next.needed_roles;
      return next;
    });
  }

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setFormError(null);
    setFieldErrors({});

    if (!compressedImage) {
      setFieldErrors({ thumbnail_url: "Please upload a 16:9 project cover image." });
      setFormError("A project thumbnail is required before submitting.");
      return;
    }

    // Flush any unsaved text sitting in techInput
    const finalTechStack = [...techStack];
    if (techInput.trim() && finalTechStack.length < 12) {
      const pendingTag = techInput.trim().replace(/,$/, "");
      if (
        pendingTag &&
        !finalTechStack.some(
          (t) => t.toLowerCase() === pendingTag.toLowerCase()
        )
      ) {
        finalTechStack.push(pendingTag);
      }
    }

    setSubmitting(true);
    let uploadedStoragePath: string | null = null;
    const supabase = createClient();

    try {
      // 1. Upload compressed WebP directly to Supabase Storage under user's own RLS folder
      setSubmitStep("Uploading compressed WebP thumbnail...");
      const ext =
        compressedImage.file.type === "image/webp" ? "webp" : "jpg";
      const fileSlug = generateSlug(title || "build").slice(0, 32);
      const storagePath = `${userId}/${fileSlug}-${Date.now()}.${ext}`;

      const { error: uploadError } = await supabase.storage
        .from("project-thumbnails")
        .upload(storagePath, compressedImage.file, {
          contentType: compressedImage.file.type,
          cacheControl: "31536000",
          upsert: false,
        });

      if (uploadError) {
        throw new Error(
          `Thumbnail upload failed: ${uploadError.message}`
        );
      }

      uploadedStoragePath = storagePath;

      const {
        data: { publicUrl },
      } = supabase.storage
        .from("project-thumbnails")
        .getPublicUrl(storagePath);

      // 2. Submit validated payload via Server Action
      setSubmitStep("Submitting to BDFL review queue...");
      const result = await submitProjectAction({
        title,
        tagline,
        description,
        thumbnail_url: publicUrl,
        repo_url: repoUrl,
        live_url: liveUrl,
        university,
        category,
        tech_stack: finalTechStack,
        github_stars: githubStars,
        license,
        looking_for_contributors: lookingForContributors,
        needed_roles: lookingForContributors ? neededRoles : [],
        contact_channel: lookingForContributors ? contactChannel : "",
      });

      if (!result.success) {
        // Rollback orphan storage image on validation/DB failure
        if (uploadedStoragePath) {
          await supabase.storage
            .from("project-thumbnails")
            .remove([uploadedStoragePath]);
        }
        setFormError(result.error || "Submission failed. Please review your inputs.");
        if (result.fieldErrors) setFieldErrors(result.fieldErrors);
        return;
      }

      if (result.project) {
        setSubmitted(result.project);
        window.scrollTo({ top: 0, behavior: "smooth" });
      }
    } catch (err) {
      if (uploadedStoragePath) {
        await supabase.storage
          .from("project-thumbnails")
          .remove([uploadedStoragePath]);
      }
      setFormError(
        err instanceof Error
          ? err.message
          : "Something went wrong while submitting your project."
      );
    } finally {
      setSubmitting(false);
      setSubmitStep(null);
    }
  }

  // Crisp Post-Submission Confirmation View
  if (submitted) {
    return (
      <div className="mx-auto max-w-xl rounded-md border border-border bg-card p-8 sm:p-10 text-center">
        <div className="mx-auto mb-5 flex size-12 items-center justify-center rounded-md border border-border bg-background">
          <CheckCircle2 className="size-6 text-primary" />
        </div>

        <p className="font-mono text-[11px] tracking-[0.2em] uppercase text-muted-foreground">
          Submission Received · Pending Review
        </p>

        <h2 className="mt-2 font-serif text-2xl font-medium tracking-[0.04em] text-foreground">
          {submitted.title}
        </h2>

        <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
          Your build has entered the Project Lyceum moderation queue (
          <span className="font-mono text-foreground">is_approved: false</span>
          ). Once verified by the maintainer, it will appear live in the public
          Archive.
        </p>

        <div className="mt-6 rounded-md border border-border bg-background px-4 py-3 text-left font-mono text-xs text-muted-foreground">
          <div className="flex items-center justify-between">
            <span>Status</span>
            <span className="inline-flex items-center gap-1.5 text-foreground">
              <Clock className="size-3" />
              Awaiting BDFL Approval
            </span>
          </div>
          <div className="mt-2 flex items-center justify-between border-t border-border pt-2">
            <span>Permanent Slug</span>
            <span className="text-foreground">/p/{submitted.slug}</span>
          </div>
        </div>

        <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
          <Link
            href="/"
            className="inline-flex h-10 items-center justify-center gap-2 rounded-md bg-primary px-5 text-sm font-medium text-primary-foreground transition-opacity hover:opacity-90"
          >
            <ArrowLeft className="size-4" />
            <span>Back to Archive</span>
          </Link>
          <button
            type="button"
            onClick={() => {
              setSubmitted(null);
              setTitle("");
              setTagline("");
              setDescription("");
              setRepoUrl("");
              setLiveUrl("");
              setGithubInputUrl("");
              setTechStack([]);
              setGithubStars(0);
              setLicense(null);
              setLookingForContributors(false);
              setNeededRoles([]);
              setContactChannel("");
              setCompressedImage(null);
              setImportFeedback(null);
            }}
            className="inline-flex h-10 items-center justify-center rounded-md border border-border bg-background px-5 text-sm font-medium text-foreground transition-colors hover:bg-accent"
          >
            Submit Another Build
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-12">
      {/* LEFT COLUMN: GitHub Import + Structured Form */}
      <div className="space-y-6 lg:col-span-7 xl:col-span-8">
        {/* 0. GITHUB AUTO-IMPORT COMMAND BAR */}
        <section className="rounded-md border border-border bg-card p-5 sm:p-6">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="space-y-1">
              <div className="inline-flex items-center gap-2 font-mono text-[11px] tracking-[0.16em] uppercase text-muted-foreground">
                <Sparkles className="size-3.5 text-foreground" />
                <span>Fast Track · GitHub Sync</span>
              </div>
              <h2 className="text-sm font-medium text-foreground">
                Auto-fill from a Public GitHub Repository
              </h2>
            </div>

            {githubUsername && (
              <span className="inline-flex items-center gap-1.5 rounded-sm border border-border bg-background px-2.5 py-1 font-mono text-[11px] text-muted-foreground">
                <GithubIcon className="size-3 text-foreground" />@{githubUsername}
              </span>
            )}
          </div>

          {/* 1-Click Repo Picker for GitHub OAuth Users */}
          {githubUsername && (
            <div className="mt-4">
              {loadingUserRepos ? (
                <div className="flex items-center gap-2 rounded-md border border-border bg-background px-3.5 py-2.5 text-xs text-muted-foreground">
                  <Loader2 className="size-3.5 animate-spin" />
                  <span>Loading your public GitHub repositories...</span>
                </div>
              ) : userRepos.length > 0 ? (
                <div className="space-y-2">
                  <p className="text-xs text-muted-foreground">
                    Select one of your repositories to import instantly:
                  </p>
                  <div className="grid max-h-44 grid-cols-1 gap-2 overflow-y-auto pr-1 sm:grid-cols-2">
                    {userRepos.map((repo) => {
                      const isSelected =
                        repoUrl.toLowerCase() === repo.html_url.toLowerCase();
                      return (
                        <button
                          key={repo.id}
                          type="button"
                          disabled={fetchingRepo}
                          onClick={() => importFromGitHub(repo.html_url)}
                          className={cn(
                            "flex items-center justify-between gap-2 rounded-md border px-3 py-2 text-left transition-colors disabled:opacity-50",
                            isSelected
                              ? "border-primary bg-secondary text-foreground"
                              : "border-border bg-background text-muted-foreground hover:border-foreground/30 hover:text-foreground"
                          )}
                        >
                          <div className="min-w-0">
                            <p className="truncate font-mono text-xs font-medium text-foreground">
                              {repo.name}
                            </p>
                            <p className="truncate text-[11px] text-muted-foreground">
                              {repo.language || "Repository"} · ★{" "}
                              {repo.stargazers_count}
                            </p>
                          </div>
                          {isSelected ? (
                            <Check className="size-3.5 shrink-0 text-primary" />
                          ) : (
                            <ArrowUpRight className="size-3.5 shrink-0 opacity-50" />
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>
              ) : null}
            </div>
          )}

          {/* Universal Paste-URL Importer (Works for Google & GitHub Users) */}
          <div className="mt-4 flex flex-col gap-2.5 sm:flex-row">
            <div className="relative flex-1">
              <FolderGit2 className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
              <input
                type="url"
                value={githubInputUrl}
                onChange={(e) => setGithubInputUrl(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    importFromGitHub(githubInputUrl);
                  }
                }}
                placeholder="https://github.com/username/project-name"
                className="h-10 w-full rounded-md border border-border bg-background pl-9 pr-3 font-mono text-xs text-foreground placeholder:text-muted-foreground/60 transition-colors focus:border-foreground/40 focus:outline-none"
              />
            </div>
            <button
              type="button"
              disabled={fetchingRepo}
              onClick={() => importFromGitHub(githubInputUrl)}
              className="inline-flex h-10 shrink-0 items-center justify-center gap-2 rounded-md border border-border bg-secondary px-4 text-xs font-medium text-foreground transition-colors hover:border-foreground/30 hover:bg-accent disabled:opacity-50"
            >
              {fetchingRepo ? (
                <>
                  <Loader2 className="size-3.5 animate-spin" />
                  <span>Syncing...</span>
                </>
              ) : (
                <>
                  <GithubIcon className="size-3.5" />
                  <span>Fetch Repo</span>
                </>
              )}
            </button>
          </div>

          {importFeedback && (
            <p
              className={cn(
                "mt-3 rounded-md border px-3 py-2 text-xs",
                importFeedback.type === "success"
                  ? "border-border bg-background text-foreground"
                  : "border-destructive/60 bg-destructive/15 text-foreground"
              )}
            >
              {importFeedback.message}
            </p>
          )}
        </section>

        {/* MAIN SUBMISSION FORM */}
        <form onSubmit={handleSubmit} className="space-y-6">
          {formError && (
            <div className="rounded-md border border-destructive/70 bg-destructive/15 px-4 py-3 text-xs text-foreground">
              {formError}
            </div>
          )}

          {/* SECTION 1: CORE IDENTITY */}
          <section className="rounded-md border border-border bg-card p-5 sm:p-6 space-y-5">
            <div className="border-b border-border pb-3">
              <p className="font-mono text-[11px] tracking-[0.16em] uppercase text-muted-foreground">
                01 · Identity
              </p>
              <h3 className="mt-0.5 text-sm font-medium text-foreground">
                Project Basics &amp; Affiliation
              </h3>
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <label
                  htmlFor="title"
                  className="text-xs font-medium text-foreground"
                >
                  Project Title <span className="text-muted-foreground">*</span>
                </label>
                <span className="font-mono text-[11px] text-muted-foreground">
                  {title.length}/80
                </span>
              </div>
              <input
                id="title"
                type="text"
                required
                maxLength={80}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g., LankaTransit GTFS Engine"
                className="h-10 w-full rounded-md border border-border bg-background px-3 text-sm text-foreground placeholder:text-muted-foreground/60 transition-colors focus:border-foreground/40 focus:outline-none"
              />
              {fieldErrors.title && (
                <p className="text-xs text-red-400">{fieldErrors.title}</p>
              )}
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <label
                  htmlFor="tagline"
                  className="text-xs font-medium text-foreground"
                >
                  One-Line Tagline{" "}
                  <span className="text-muted-foreground">*</span>
                </label>
                <span className="font-mono text-[11px] text-muted-foreground">
                  {tagline.length}/140
                </span>
              </div>
              <input
                id="tagline"
                type="text"
                required
                maxLength={140}
                value={tagline}
                onChange={(e) => setTagline(e.target.value)}
                placeholder="What does it solve in one crisp sentence?"
                className="h-10 w-full rounded-md border border-border bg-background px-3 text-sm text-foreground placeholder:text-muted-foreground/60 transition-colors focus:border-foreground/40 focus:outline-none"
              />
              {fieldErrors.tagline && (
                <p className="text-xs text-red-400">{fieldErrors.tagline}</p>
              )}
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <label
                  htmlFor="university"
                  className="text-xs font-medium text-foreground"
                >
                  University / Track{" "}
                  <span className="text-muted-foreground">*</span>
                </label>
                <select
                  id="university"
                  value={university}
                  onChange={(e) =>
                    setUniversity(e.target.value as UniversityId)
                  }
                  className="h-10 w-full rounded-md border border-border bg-background px-3 text-sm text-foreground transition-colors focus:border-foreground/40 focus:outline-none"
                >
                  {UNIVERSITIES.map((uni) => (
                    <option key={uni.id} value={uni.id}>
                      {uni.label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="category"
                  className="text-xs font-medium text-foreground"
                >
                  Discipline / Category{" "}
                  <span className="text-muted-foreground">*</span>
                </label>
                <select
                  id="category"
                  value={category}
                  onChange={(e) =>
                    setCategory(e.target.value as ProjectCategory)
                  }
                  className="h-10 w-full rounded-md border border-border bg-background px-3 text-sm text-foreground transition-colors focus:border-foreground/40 focus:outline-none"
                >
                  {PROJECT_CATEGORIES.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </section>

          {/* SECTION 2: VISUAL ARTIFACT (CLIENT-SIDE WEBP COMPRESSION) */}
          <section className="rounded-md border border-border bg-card p-5 sm:p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-border pb-3">
              <div>
                <p className="font-mono text-[11px] tracking-[0.16em] uppercase text-muted-foreground">
                  02 · Visual Artifact
                </p>
                <h3 className="mt-0.5 text-sm font-medium text-foreground">
                  Project Thumbnail (Auto-Optimized 16:9 WebP)
                </h3>
              </div>
              {compressedImage && (
                <span className="rounded-sm border border-border bg-background px-2 py-0.5 font-mono text-[11px] text-muted-foreground">
                  {formatBytes(compressedImage.originalSize)} →{" "}
                  <span className="text-foreground">
                    {formatBytes(compressedImage.compressedSize)}
                  </span>{" "}
                  WebP
                </span>
              )}
            </div>

            <input
              ref={fileInputRef}
              type="file"
              accept="image/png,image/jpeg,image/webp"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) handleThumbnailFile(file);
              }}
            />

            <div
              role="button"
              tabIndex={0}
              onClick={() => fileInputRef.current?.click()}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  fileInputRef.current?.click();
                }
              }}
              onDragOver={(e) => {
                e.preventDefault();
                setDragActive(true);
              }}
              onDragLeave={() => setDragActive(false)}
              onDrop={(e) => {
                e.preventDefault();
                setDragActive(false);
                const file = e.dataTransfer.files?.[0];
                if (file) handleThumbnailFile(file);
              }}
              className={cn(
                "relative flex flex-col items-center justify-center rounded-md border border-dashed transition-colors",
                compressedImage ? "p-3" : "px-6 py-10",
                dragActive
                  ? "border-primary bg-accent/60"
                  : "border-border bg-background hover:border-foreground/35"
              )}
            >
              {compressing ? (
                <div className="flex flex-col items-center gap-2 py-6 text-xs text-muted-foreground">
                  <Loader2 className="size-5 animate-spin text-foreground" />
                  <span>Compressing to 1200×675 WebP locally...</span>
                </div>
              ) : compressedImage ? (
                <div className="w-full space-y-2.5">
                  <div className="relative aspect-[16/9] w-full overflow-hidden rounded-sm border border-border">
                    <Image
                      src={compressedImage.previewUrl}
                      alt="Thumbnail preview"
                      fill
                      unoptimized
                      className="object-cover"
                    />
                  </div>
                  <div className="flex items-center justify-between px-1 text-xs text-muted-foreground">
                    <span className="font-mono text-[11px]">
                      1200×675 · Ready for upload
                    </span>
                    <span className="inline-flex items-center gap-1 text-foreground">
                      <Upload className="size-3" />
                      Click or drop to replace
                    </span>
                  </div>
                </div>
              ) : (
                <div className="flex flex-col items-center text-center">
                  <div className="mb-3 flex size-10 items-center justify-center rounded-md border border-border bg-card">
                    <ImagePlus className="size-4 text-muted-foreground" />
                  </div>
                  <p className="text-sm font-medium text-foreground">
                    Drop a screenshot or click to upload
                  </p>
                  <p className="mt-1 text-xs text-muted-foreground">
                    PNG, JPG, or WebP · Automatically center-cropped &amp;
                    compressed to lightweight 16:9 WebP
                  </p>
                </div>
              )}
            </div>

            {fieldErrors.thumbnail_url && (
              <p className="text-xs text-red-400">
                {fieldErrors.thumbnail_url}
              </p>
            )}
          </section>

          {/* SECTION 3: LINKS, TECH STACK & TECHNICAL STORY */}
          <section className="rounded-md border border-border bg-card p-5 sm:p-6 space-y-5">
            <div className="border-b border-border pb-3">
              <p className="font-mono text-[11px] tracking-[0.16em] uppercase text-muted-foreground">
                03 · Architecture &amp; Source
              </p>
              <h3 className="mt-0.5 text-sm font-medium text-foreground">
                Repositories, Tech Stack &amp; Build Notes
              </h3>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <label
                  htmlFor="repo_url"
                  className="text-xs font-medium text-foreground"
                >
                  Source Repository URL{" "}
                  <span className="text-muted-foreground">*</span>
                </label>
                <input
                  id="repo_url"
                  type="url"
                  required
                  value={repoUrl}
                  onChange={(e) => setRepoUrl(e.target.value)}
                  placeholder="https://github.com/user/repo"
                  className="h-10 w-full rounded-md border border-border bg-background px-3 font-mono text-xs text-foreground placeholder:text-muted-foreground/60 transition-colors focus:border-foreground/40 focus:outline-none"
                />
                {fieldErrors.repo_url && (
                  <p className="text-xs text-red-400">{fieldErrors.repo_url}</p>
                )}
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="live_url"
                  className="text-xs font-medium text-foreground"
                >
                  Live Demo URL{" "}
                  <span className="text-muted-foreground">(Optional)</span>
                </label>
                <input
                  id="live_url"
                  type="url"
                  value={liveUrl}
                  onChange={(e) => setLiveUrl(e.target.value)}
                  placeholder="https://your-project.pages.dev"
                  className="h-10 w-full rounded-md border border-border bg-background px-3 font-mono text-xs text-foreground placeholder:text-muted-foreground/60 transition-colors focus:border-foreground/40 focus:outline-none"
                />
                {fieldErrors.live_url && (
                  <p className="text-xs text-red-400">{fieldErrors.live_url}</p>
                )}
              </div>
            </div>

            {/* Interactive Tech Stack Chips */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <label
                  htmlFor="tech_input"
                  className="text-xs font-medium text-foreground"
                >
                  Tech Stack <span className="text-muted-foreground">*</span>
                </label>
                <span className="font-mono text-[11px] text-muted-foreground">
                  {techStack.length}/12
                </span>
              </div>

              <div className="flex gap-2">
                <input
                  id="tech_input"
                  type="text"
                  value={techInput}
                  onChange={(e) => setTechInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === ",") {
                      e.preventDefault();
                      addTechTag(techInput);
                    }
                  }}
                  placeholder="Type a tech (e.g., Next.js, Rust, PyTorch) and press Enter"
                  className="h-10 flex-1 rounded-md border border-border bg-background px-3 text-sm text-foreground placeholder:text-muted-foreground/60 transition-colors focus:border-foreground/40 focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => addTechTag(techInput)}
                  className="inline-flex h-10 items-center justify-center gap-1 rounded-md border border-border bg-secondary px-3 text-xs font-medium text-foreground transition-colors hover:bg-accent"
                >
                  <Plus className="size-3.5" />
                  <span>Add</span>
                </button>
              </div>

              {techStack.length > 0 && (
                <div className="flex flex-wrap gap-1.5 pt-1">
                  {techStack.map((tag) => (
                    <span
                      key={tag}
                      className="inline-flex items-center gap-1.5 rounded-sm border border-border bg-background px-2.5 py-1 font-mono text-[11px] text-foreground"
                    >
                      <span>{tag}</span>
                      <button
                        type="button"
                        onClick={() => removeTechTag(tag)}
                        aria-label={`Remove ${tag}`}
                        className="text-muted-foreground transition-colors hover:text-foreground"
                      >
                        <X className="size-3" />
                      </button>
                    </span>
                  ))}
                </div>
              )}

              {fieldErrors.tech_stack && (
                <p className="text-xs text-red-400">{fieldErrors.tech_stack}</p>
              )}
            </div>

            {/* Markdown Description */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <label
                  htmlFor="description"
                  className="text-xs font-medium text-foreground"
                >
                  Project Overview &amp; Technical Details{" "}
                  <span className="text-muted-foreground">*</span>
                </label>
                <span className="font-mono text-[11px] text-muted-foreground">
                  {description.trim().length} chars (min 20) · Markdown
                  supported
                </span>
              </div>
              <textarea
                id="description"
                required
                rows={7}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Explain the problem you tackled, architecture highlights, and how others can run or contribute to your repo..."
                className="w-full rounded-md border border-border bg-background p-3 text-sm leading-relaxed text-foreground placeholder:text-muted-foreground/60 transition-colors focus:border-foreground/40 focus:outline-none"
              />
              {fieldErrors.description && (
                <p className="text-xs text-red-400">
                  {fieldErrors.description}
                </p>
              )}
            </div>
          </section>

          {/* SECTION 4: COLLABORATION & RECRUITING */}
          <section className="rounded-md border border-border bg-card p-5 sm:p-6 space-y-5">
            <div className="flex items-center justify-between gap-4">
              <div>
                <p className="font-mono text-[11px] tracking-[0.16em] uppercase text-muted-foreground">
                  04 · Collaboration
                </p>
                <h3 className="mt-0.5 text-sm font-medium text-foreground">
                  Looking for Contributors?
                </h3>
                <p className="mt-0.5 text-xs text-muted-foreground">
                  Highlight your project in the Collaborate filter to recruit
                  teammates across Sri Lankan campuses.
                </p>
              </div>

              <button
                type="button"
                role="switch"
                aria-checked={lookingForContributors}
                onClick={() => setLookingForContributors((prev) => !prev)}
                className={cn(
                  "relative inline-flex h-6 w-11 shrink-0 items-center rounded-full border transition-colors",
                  lookingForContributors
                    ? "border-primary bg-primary"
                    : "border-border bg-background"
                )}
              >
                <span
                  className={cn(
                    "inline-block size-4 rounded-full transition-transform",
                    lookingForContributors
                      ? "translate-x-5.5 bg-primary-foreground"
                      : "translate-x-1 bg-muted-foreground"
                  )}
                />
              </button>
            </div>

            {lookingForContributors && (
              <div className="space-y-4 border-t border-border pt-4">
                <div className="space-y-2">
                  <label className="text-xs font-medium text-foreground">
                    Roles Needed <span className="text-muted-foreground">*</span>
                  </label>
                  <div className="flex flex-wrap gap-2">
                    {CONTRIBUTOR_ROLES.map((role) => {
                      const active = neededRoles.includes(role);
                      return (
                        <button
                          key={role}
                          type="button"
                          onClick={() => toggleRole(role)}
                          className={cn(
                            "rounded-md border px-2.5 py-1.5 text-xs transition-colors",
                            active
                              ? "border-primary bg-primary text-primary-foreground font-medium"
                              : "border-border bg-background text-muted-foreground hover:border-foreground/30 hover:text-foreground"
                          )}
                        >
                          {role}
                        </button>
                      );
                    })}
                  </div>
                  {fieldErrors.needed_roles && (
                    <p className="text-xs text-red-400">
                      {fieldErrors.needed_roles}
                    </p>
                  )}
                </div>

                <div className="space-y-1.5">
                  <label
                    htmlFor="contact_channel"
                    className="text-xs font-medium text-foreground"
                  >
                    Where should contributors reach you?
                  </label>
                  <input
                    id="contact_channel"
                    type="text"
                    maxLength={200}
                    value={contactChannel}
                    onChange={(e) => setContactChannel(e.target.value)}
                    placeholder="e.g., Discord invite, GitHub Discussions link, or email"
                    className="h-10 w-full rounded-md border border-border bg-background px-3 text-sm text-foreground placeholder:text-muted-foreground/60 transition-colors focus:border-foreground/40 focus:outline-none"
                  />
                </div>
              </div>
            )}
          </section>

          {/* SUBMIT ACTION BAR */}
          <div className="flex flex-col-reverse items-stretch justify-between gap-3 sm:flex-row sm:items-center">
            <Link
              href="/"
              className="inline-flex h-10 items-center justify-center rounded-md border border-border bg-card px-4 text-xs font-medium text-muted-foreground transition-colors hover:text-foreground"
            >
              Cancel
            </Link>

            <button
              type="submit"
              disabled={submitting || compressing}
              className="inline-flex h-10 items-center justify-center gap-2 rounded-md bg-primary px-6 text-sm font-medium text-primary-foreground transition-opacity hover:opacity-90 disabled:opacity-50"
            >
              {submitting ? (
                <>
                  <Loader2 className="size-4 animate-spin" />
                  <span>{submitStep || "Submitting..."}</span>
                </>
              ) : (
                <span>Submit for Review</span>
              )}
            </button>
          </div>
        </form>
      </div>

      {/* RIGHT COLUMN: STICKY LIVE ARCHIVE CARD PREVIEW */}
      <aside className="space-y-4 lg:sticky lg:top-24 lg:col-span-5 xl:col-span-4">
        <div className="flex items-center justify-between">
          <p className="font-mono text-[11px] tracking-[0.16em] uppercase text-muted-foreground">
            Live Archive Preview
          </p>
          <span className="font-mono text-[11px] text-muted-foreground/70">
            16:9 Card
          </span>
        </div>

        {/* Exact Mirror of ArchiveExplorer Card */}
        <article className="overflow-hidden rounded-md border border-border bg-card">
          <div className="relative aspect-[16/9] w-full overflow-hidden border-b border-border bg-background">
            {compressedImage ? (
              <Image
                src={compressedImage.previewUrl}
                alt="Live card thumbnail"
                fill
                unoptimized
                className="object-cover"
              />
            ) : (
              <div className="flex h-full flex-col items-center justify-center gap-2 text-muted-foreground/50">
                <ImagePlus className="size-6" />
                <span className="font-mono text-[11px]">
                  THUMBNAIL PREVIEW
                </span>
              </div>
            )}

            {lookingForContributors && (
              <span className="absolute left-3 top-3 inline-flex items-center gap-1.5 rounded-sm border border-foreground/20 bg-background/90 px-2 py-0.5 font-mono text-[10px] tracking-wide uppercase text-foreground backdrop-blur-sm">
                <span className="size-1.5 rounded-full bg-primary" />
                Seeking Contributors
              </span>
            )}
          </div>

          <div className="p-5">
            <div className="mb-2 flex items-center justify-between gap-2">
              <span className="font-mono text-[11px] tracking-wider uppercase text-muted-foreground">
                {getUniversityShort(university)} · {category}
              </span>
              <span className="inline-flex items-center gap-0.5 rounded-sm border border-border bg-background px-1.5 py-0.5 font-mono text-[11px] text-muted-foreground">
                <ChevronUp className="size-3" />0
              </span>
            </div>

            <h4 className="text-base font-medium tracking-tight text-foreground">
              {title.trim() || "Untitled Build"}
            </h4>

            <p className="mt-1.5 line-clamp-2 text-sm leading-relaxed text-muted-foreground">
              {tagline.trim() ||
                "Your crisp one-line summary will appear right here on the main archive grid."}
            </p>

            {/* Tech Stack Preview */}
            <div className="mt-4 flex flex-wrap gap-1.5">
              {(techStack.length > 0
                ? techStack.slice(0, 4)
                : ["Next.js", "TypeScript"]
              ).map((tech) => (
                <span
                  key={tech}
                  className={cn(
                    "rounded-sm border border-border bg-background px-2 py-0.5 font-mono text-[10px]",
                    techStack.length > 0
                      ? "text-muted-foreground"
                      : "text-muted-foreground/40"
                  )}
                >
                  {tech}
                </span>
              ))}
            </div>

            {/* Roles Preview */}
            {lookingForContributors && neededRoles.length > 0 && (
              <div className="mt-3 flex flex-wrap items-center gap-1.5 border-t border-border pt-3">
                <Users className="size-3 text-muted-foreground" />
                {neededRoles.slice(0, 3).map((role) => (
                  <span
                    key={role}
                    className="rounded-sm bg-secondary px-1.5 py-0.5 font-mono text-[10px] text-foreground"
                  >
                    {role}
                  </span>
                ))}
              </div>
            )}

            <div className="mt-5 flex items-center justify-between border-t border-border pt-4 text-xs text-muted-foreground">
              <span className="truncate font-mono text-[11px]">@{username}</span>
              <div className="flex items-center gap-3">
                {githubStars > 0 && (
                  <span className="inline-flex items-center gap-1 font-mono text-[11px]">
                    <Star className="size-3" />
                    {githubStars}
                  </span>
                )}
                <span className="inline-flex items-center gap-1 text-foreground/80">
                  Source
                  <ArrowUpRight className="size-3.5" />
                </span>
              </div>
            </div>
          </div>
        </article>

        {/* BDFL Moderation Policy Card */}
        <div className="rounded-md border border-border bg-card p-4 text-xs text-muted-foreground space-y-2">
          <div className="flex items-center gap-2 font-medium text-foreground">
            <ShieldCheck className="size-4 text-primary" />
            <span>Curated Quality Gate</span>
          </div>
          <p className="leading-relaxed">
            Every submission enters a short moderation review before appearing
            publicly. Working prototypes, coursework builds, and early-stage
            open-source experiments are all welcome—start before you’re ready.
          </p>
        </div>
      </aside>
    </div>
  );
}
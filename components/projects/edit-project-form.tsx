"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  Check,
  ImagePlus,
  Loader2,
  Plus,
  Trash2,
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
  updateProjectAction,
  withdrawProjectAction,
} from "@/app/p/[slug]/edit/actions";
import { projectSubmissionSchema } from "@/lib/validations/project";
import {
  compressThumbnailToWebP,
  formatBytes,
  type CompressedImageResult,
} from "@/lib/utils/image-compress";
import type { Project } from "@/types/database";

const INPUT_CLASS =
  "h-10 w-full rounded-md border border-border bg-background px-3 text-sm text-foreground placeholder:text-muted-foreground/60 transition-colors focus:border-foreground/40 focus:outline-none";
const TEXTAREA_CLASS =
  "w-full resize-y rounded-md border border-border bg-background px-3 py-2.5 text-sm leading-relaxed text-foreground placeholder:text-muted-foreground/60 transition-colors focus:border-foreground/40 focus:outline-none";

interface EditProjectFormProps {
  project: Project;
  userId: string;
  username: string;
}

function getUniversity(value: string): UniversityId {
  return UNIVERSITIES.some((item) => item.id === value)
    ? (value as UniversityId)
    : "independent";
}

function getCategory(value: string): ProjectCategory {
  return (PROJECT_CATEGORIES as readonly string[]).includes(value)
    ? (value as ProjectCategory)
    : "Web";
}

function getRoles(values: string[]): ContributorRole[] {
  return values.filter((value): value is ContributorRole =>
    (CONTRIBUTOR_ROLES as readonly string[]).includes(value)
  );
}

export function EditProjectForm({
  project,
  userId,
  username,
}: EditProjectFormProps) {
  const router = useRouter();
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [form, setForm] = useState({
    title: project.title,
    tagline: project.tagline,
    description: project.description,
    thumbnail_url: project.thumbnail_url,
    repo_url: project.repo_url,
    live_url: project.live_url || "",
    university: getUniversity(project.university),
    category: getCategory(project.category),
    tech_stack: project.tech_stack,
    github_stars: project.github_stars,
    license: project.license,
    looking_for_contributors: project.looking_for_contributors,
    needed_roles: getRoles(project.needed_roles),
    contact_channel: project.contact_channel || "",
  });
  const [techInput, setTechInput] = useState("");
  const [compressedImage, setCompressedImage] =
    useState<CompressedImageResult | null>(null);
  const [compressing, setCompressing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [withdrawing, setWithdrawing] = useState(false);
  const [confirmWithdraw, setConfirmWithdraw] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [isPending, startTransition] = useTransition();

  useEffect(() => {
    return () => {
      if (compressedImage?.previewUrl) {
        URL.revokeObjectURL(compressedImage.previewUrl);
      }
    };
  }, [compressedImage]);

  function updateField<K extends keyof typeof form>(
    field: K,
    value: (typeof form)[K]
  ) {
    setForm((current) => ({ ...current, [field]: value }));
    setFieldErrors((current) => {
      if (!current[field]) return current;
      const next = { ...current };
      delete next[field];
      return next;
    });
  }

  async function handleThumbnailChange(file?: File) {
    if (!file) return;
    setCompressing(true);
    setFormError(null);
    try {
      const result = await compressThumbnailToWebP(file);
      setCompressedImage(result);
    } catch (error) {
      setFormError(
        error instanceof Error ? error.message : "Could not process that image."
      );
    } finally {
      setCompressing(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  }

  function addTechnology() {
    const technology = techInput.trim();
    if (
      !technology ||
      form.tech_stack.length >= 12 ||
      form.tech_stack.some(
        (item) => item.toLowerCase() === technology.toLowerCase()
      )
    ) {
      return;
    }
    updateField("tech_stack", [...form.tech_stack, technology]);
    setTechInput("");
  }

  function toggleRole(role: ContributorRole) {
    const next = form.needed_roles.includes(role)
      ? form.needed_roles.filter((item) => item !== role)
      : [...form.needed_roles, role];
    updateField("needed_roles", next);
  }

  async function handleSave(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError(null);
    setFieldErrors({});

    const parsed = projectSubmissionSchema.safeParse(form);
    if (!parsed.success) {
      const errors: Record<string, string> = {};
      for (const issue of parsed.error.issues) {
        const key = String(issue.path[0] || "form");
        if (!errors[key]) errors[key] = issue.message;
      }
      setFieldErrors(errors);
      setFormError(parsed.error.issues[0]?.message || "Review the highlighted fields.");
      return;
    }

    setSaving(true);
    let uploadedPath: string | null = null;
    try {
      let thumbnailUrl = form.thumbnail_url;
      if (compressedImage) {
        const supabase = createClient();
        const extension =
          compressedImage.file.type === "image/webp" ? "webp" : "jpg";
        const fileName = `${crypto.randomUUID()}.${extension}`;
        uploadedPath = `${userId}/${fileName}`;
        const { error: uploadError } = await supabase.storage
          .from("project-thumbnails")
          .upload(uploadedPath, compressedImage.file, {
            contentType: compressedImage.file.type,
            upsert: false,
          });
        if (uploadError) {
          uploadedPath = null;
          throw uploadError;
        }
        thumbnailUrl = supabase.storage
          .from("project-thumbnails")
          .getPublicUrl(uploadedPath).data.publicUrl;
      }

      const result = await updateProjectAction(project.id, {
        ...parsed.data,
        thumbnail_url: thumbnailUrl,
      });
      if (!result.success) {
        if (uploadedPath) {
          const { error } = await createClient()
            .storage.from("project-thumbnails").remove([uploadedPath]);
          if (error) console.error("[project-edit] failed to clean up replacement image", error);
        }
        setFormError(result.error || "Could not save this project.");
        setFieldErrors(result.fieldErrors || {});
        return;
      }

      startTransition(() => {
        router.push(`/p/${result.slug}`);
        router.refresh();
      });
    } catch (error) {
      if (uploadedPath) {
        const { error: cleanupError } = await createClient()
          .storage.from("project-thumbnails").remove([uploadedPath]);
        if (cleanupError) {
          console.error("[project-edit] failed to clean up replacement image", cleanupError);
        }
      }
      setFormError(
        error instanceof Error ? error.message : "Could not save this project."
      );
    } finally {
      setSaving(false);
    }
  }

  async function handleWithdraw() {
    setWithdrawing(true);
    setFormError(null);
    try {
      const result = await withdrawProjectAction(project.id);
      if (!result.success) {
        setFormError(result.error || "Could not withdraw this submission.");
        setConfirmWithdraw(false);
        return;
      }
      router.replace(`/@${username}`);
      router.refresh();
    } catch (error) {
      setFormError(
        error instanceof Error
          ? error.message
          : "Could not withdraw this submission."
      );
    } finally {
      setWithdrawing(false);
    }
  }

  const thumbnailPreview =
    compressedImage?.previewUrl || form.thumbnail_url || null;

  return (
    <div className="space-y-6">
      <section
        className="rounded-md border border-border bg-card p-4 sm:p-5"
        aria-live="polite"
      >
        <p className="font-mono text-[11px] tracking-[0.16em] uppercase text-muted-foreground">
          {project.moderation_status === "rejected"
            ? "Reviewer feedback · Needs revision"
            : project.moderation_status === "approved"
              ? "Published build · Editing rules"
              : "Pending review · Editing rules"}
        </p>
        {project.moderation_status === "rejected" ? (
          <>
            <p className="mt-2 text-sm leading-relaxed text-foreground">
              {project.rejection_reason ||
                "This submission needs changes before it can be published."}
            </p>
            <p className="mt-2 text-xs text-muted-foreground">
              Saving your changes automatically resubmits this build to the
              moderation queue.
            </p>
          </>
        ) : project.is_approved ? (
          <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
            Collaboration status and roles stay live immediately. Changes to
            the title, tagline, description, repository or demo links,
            technology stack, category, campus, or thumbnail send the build for
            quick re-verification.
          </p>
        ) : (
          <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
            This build is awaiting review. Your edits update the pending
            submission in place without creating a new project link.
          </p>
        )}
      </section>

      <form
        onSubmit={handleSave}
        className="grid grid-cols-1 items-start gap-8 lg:grid-cols-12"
      >
        <div className="space-y-6 lg:col-span-7 xl:col-span-8">
          {formError && (
            <div
              role="alert"
              className="rounded-md border border-destructive/60 bg-destructive/10 px-4 py-3 text-sm text-foreground"
            >
              {formError}
            </div>
          )}

          <section className="space-y-5 rounded-md border border-border bg-card p-5 sm:p-6">
            <div>
              <p className="font-mono text-[11px] tracking-[0.16em] uppercase text-muted-foreground">
                Project identity
              </p>
              <p className="mt-1 text-xs text-muted-foreground">
                The permanent project URL remains unchanged when you edit.
              </p>
            </div>

            <Field label="Project title" htmlFor="title" error={fieldErrors.title}>
              <input
                id="title"
                required
                maxLength={80}
                value={form.title}
                onChange={(event) => updateField("title", event.target.value)}
                className={INPUT_CLASS}
              />
            </Field>
            <Field label="Tagline" htmlFor="tagline" error={fieldErrors.tagline}>
              <input
                id="tagline"
                required
                maxLength={140}
                value={form.tagline}
                onChange={(event) => updateField("tagline", event.target.value)}
                className={INPUT_CLASS}
              />
            </Field>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Field
                label="University or track"
                htmlFor="university"
                error={fieldErrors.university}
              >
                <select
                  id="university"
                  value={form.university}
                  onChange={(event) =>
                    updateField("university", event.target.value as UniversityId)
                  }
                  className={INPUT_CLASS}
                >
                  {UNIVERSITIES.map((university) => (
                    <option key={university.id} value={university.id}>
                      {university.label}
                    </option>
                  ))}
                </select>
              </Field>
              <Field label="Category" htmlFor="category" error={fieldErrors.category}>
                <select
                  id="category"
                  value={form.category}
                  onChange={(event) =>
                    updateField("category", event.target.value as ProjectCategory)
                  }
                  className={INPUT_CLASS}
                >
                  {PROJECT_CATEGORIES.map((category) => (
                    <option key={category} value={category}>
                      {category}
                    </option>
                  ))}
                </select>
              </Field>
            </div>

            <Field
              label="Project description"
              htmlFor="description"
              error={fieldErrors.description}
            >
              <textarea
                id="description"
                required
                maxLength={5000}
                rows={9}
                value={form.description}
                onChange={(event) =>
                  updateField("description", event.target.value)
                }
                className={TEXTAREA_CLASS}
              />
            </Field>
          </section>

          <section className="space-y-5 rounded-md border border-border bg-card p-5 sm:p-6">
            <div>
              <p className="font-mono text-[11px] tracking-[0.16em] uppercase text-muted-foreground">
                Source &amp; stack
              </p>
            </div>
            <Field label="Repository URL" htmlFor="repo_url" error={fieldErrors.repo_url}>
              <input
                id="repo_url"
                type="url"
                required
                value={form.repo_url}
                onChange={(event) => updateField("repo_url", event.target.value)}
                className={`${INPUT_CLASS} font-mono text-xs`}
              />
            </Field>
            <Field
              label="Live demo URL (optional)"
              htmlFor="live_url"
              error={fieldErrors.live_url}
            >
              <input
                id="live_url"
                type="url"
                value={form.live_url}
                onChange={(event) => updateField("live_url", event.target.value)}
                className={`${INPUT_CLASS} font-mono text-xs`}
              />
            </Field>
            <Field
              label="Technology stack"
              htmlFor="tech_stack"
              error={fieldErrors.tech_stack}
            >
              <div className="flex gap-2">
                <input
                  id="tech_stack"
                  aria-label="Add technology"
                  value={techInput}
                  onChange={(event) => setTechInput(event.target.value)}
                  onKeyDown={(event) => {
                    if (event.key === "Enter") {
                      event.preventDefault();
                      addTechnology();
                    }
                  }}
                  className={INPUT_CLASS}
                  placeholder="Type a technology and press Enter"
                />
                <button
                  type="button"
                  onClick={addTechnology}
                  className="inline-flex h-10 shrink-0 items-center gap-1 rounded-md border border-border bg-background px-3 text-xs text-foreground hover:bg-accent"
                >
                  <Plus className="size-3.5" />
                  Add
                </button>
              </div>
              <div className="mt-2 flex flex-wrap gap-2">
                {form.tech_stack.map((technology) => (
                  <span
                    key={technology}
                    className="inline-flex items-center gap-1 rounded-sm border border-border bg-background px-2 py-1 font-mono text-[11px] text-foreground"
                  >
                    {technology}
                    <button
                      type="button"
                      aria-label={`Remove ${technology}`}
                      onClick={() =>
                        updateField(
                          "tech_stack",
                          form.tech_stack.filter((item) => item !== technology)
                        )
                      }
                      className="text-muted-foreground hover:text-foreground"
                    >
                      <X className="size-3" />
                    </button>
                  </span>
                ))}
              </div>
            </Field>
          </section>

          <section className="space-y-5 rounded-md border border-border bg-card p-5 sm:p-6">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="font-mono text-[11px] tracking-[0.16em] uppercase text-muted-foreground">
                  Open collaboration
                </p>
                <p className="mt-1 text-xs text-muted-foreground">
                  Recruit contributors to help move this build forward.
                </p>
              </div>
              <button
                type="button"
                role="switch"
                aria-label="Looking for contributors"
                aria-checked={form.looking_for_contributors}
                onClick={() => {
                  const next = !form.looking_for_contributors;
                  updateField("looking_for_contributors", next);
                  if (!next) {
                    updateField("needed_roles", []);
                    updateField("contact_channel", "");
                  }
                }}
                className={`relative h-6 w-11 rounded-full border transition-colors ${
                  form.looking_for_contributors
                    ? "border-primary bg-primary"
                    : "border-border bg-background"
                }`}
              >
                <span
                  className={`absolute top-0.5 size-4 rounded-full bg-background transition-transform ${
                    form.looking_for_contributors
                      ? "translate-x-5"
                      : "translate-x-0.5"
                  }`}
                />
              </button>
            </div>

            {form.looking_for_contributors && (
              <>
                <Field label="Contributor roles" error={fieldErrors.needed_roles}>
                  <div className="flex flex-wrap gap-2">
                    {CONTRIBUTOR_ROLES.map((role) => {
                      const selected = form.needed_roles.includes(role);
                      return (
                        <button
                          key={role}
                          type="button"
                          aria-pressed={selected}
                          onClick={() => toggleRole(role)}
                          className={`inline-flex h-8 items-center gap-1.5 rounded-md border px-2.5 text-xs transition-colors ${
                            selected
                              ? "border-foreground/40 bg-secondary text-foreground"
                              : "border-border bg-background text-muted-foreground hover:text-foreground"
                          }`}
                        >
                          {selected && <Check className="size-3" />}
                          {role}
                        </button>
                      );
                    })}
                  </div>
                </Field>
                <Field
                  label="Contact channel (optional)"
                  htmlFor="contact_channel"
                  error={fieldErrors.contact_channel}
                >
                  <input
                    id="contact_channel"
                    maxLength={200}
                    value={form.contact_channel}
                    onChange={(event) =>
                      updateField("contact_channel", event.target.value)
                    }
                    className={INPUT_CLASS}
                    placeholder="Discord invite, discussions link, or email"
                  />
                </Field>
              </>
            )}
          </section>

          {!project.is_approved && (
            <section className="rounded-md border border-destructive/50 bg-destructive/5 p-5 sm:p-6">
              <div className="flex items-start gap-3">
                <AlertTriangle className="mt-0.5 size-4 shrink-0 text-destructive" />
                <div className="flex-1">
                  <p className="font-mono text-[11px] tracking-[0.16em] uppercase text-foreground">
                    Danger zone · Withdraw submission
                  </p>
                  <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                    Permanently remove this unapproved submission from your
                    queue. This cannot be undone.
                  </p>
                  {confirmWithdraw ? (
                    <div className="mt-4 flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        disabled={withdrawing}
                        onClick={handleWithdraw}
                        className="inline-flex h-9 items-center gap-2 rounded-md bg-destructive px-3.5 text-xs font-medium text-foreground disabled:opacity-50"
                      >
                        {withdrawing && <Loader2 className="size-3.5 animate-spin" />}
                        Confirm withdrawal
                      </button>
                      <button
                        type="button"
                        disabled={withdrawing}
                        onClick={() => setConfirmWithdraw(false)}
                        className="inline-flex h-9 items-center rounded-md border border-border bg-background px-3.5 text-xs text-foreground"
                      >
                        Cancel
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirmWithdraw(true)}
                      className="mt-4 inline-flex h-9 items-center gap-2 rounded-md border border-destructive/50 bg-background px-3.5 text-xs font-medium text-foreground hover:bg-destructive/10"
                    >
                      <Trash2 className="size-3.5" />
                      Withdraw Submission
                    </button>
                  )}
                </div>
              </div>
            </section>
          )}

          <div className="flex flex-wrap items-center justify-between gap-3">
            <Link
              href={`/p/${project.slug}`}
              className="inline-flex h-10 items-center rounded-md border border-border bg-background px-4 text-xs font-medium text-foreground transition-colors hover:bg-accent"
            >
              Cancel
            </Link>
            <button
              type="submit"
              disabled={saving || compressing || isPending}
              className="inline-flex h-10 items-center gap-2 rounded-md bg-primary px-5 text-xs font-medium text-primary-foreground transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {saving || isPending ? (
                <Loader2 className="size-3.5 animate-spin" />
              ) : (
                <Check className="size-3.5" />
              )}
              {project.moderation_status === "rejected"
                ? "Save & Resubmit"
                : "Save Changes"}
            </button>
          </div>
        </div>

        <aside className="space-y-4 lg:sticky lg:top-24 lg:col-span-5 xl:col-span-4">
          <div className="flex items-center justify-between">
            <p className="font-mono text-[11px] tracking-[0.16em] uppercase text-muted-foreground">
              Live Archive Card Preview
            </p>
            <span className="font-mono text-[11px] text-muted-foreground">
              16:9
            </span>
          </div>
          <article className="overflow-hidden rounded-md border border-border bg-card">
            <div className="relative aspect-[16/9] w-full overflow-hidden border-b border-border bg-background">
              {thumbnailPreview ? (
                <Image
                  src={thumbnailPreview}
                  alt={`${form.title || "Project"} thumbnail preview`}
                  fill
                  unoptimized
                  className="object-cover"
                />
              ) : (
                <div className="flex h-full items-center justify-center">
                  <ImagePlus className="size-7 text-muted-foreground/50" />
                </div>
              )}
              {form.looking_for_contributors && (
                <span className="absolute left-3 top-3 inline-flex items-center gap-1.5 rounded-sm border border-border bg-background/90 px-2 py-1 font-mono text-[10px] uppercase text-foreground">
                  <Users className="size-3" />
                  Seeking Contributors
                </span>
              )}
            </div>
            <div className="space-y-2 p-5">
              <p className="font-mono text-[11px] tracking-wider uppercase text-muted-foreground">
                {getUniversityShort(form.university)} · {form.category}
              </p>
              <h2 className="font-medium text-foreground">
                {form.title || "Untitled Build"}
              </h2>
              <p className="line-clamp-2 text-xs leading-relaxed text-muted-foreground">
                {form.tagline || "Your project tagline appears here."}
              </p>
              <div className="flex flex-wrap gap-1.5 pt-1">
                {form.tech_stack.slice(0, 4).map((technology) => (
                  <span
                    key={technology}
                    className="rounded-sm border border-border bg-background px-2 py-1 font-mono text-[10px] text-muted-foreground"
                  >
                    {technology}
                  </span>
                ))}
              </div>
            </div>
          </article>

          <input
            ref={fileInputRef}
            type="file"
            accept="image/png,image/jpeg,image/webp"
            className="hidden"
            onChange={(event) =>
              void handleThumbnailChange(event.target.files?.[0])
            }
          />
          <button
            type="button"
            disabled={compressing || saving}
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-md border border-border bg-card px-4 text-xs font-medium text-foreground transition-colors hover:bg-accent disabled:opacity-50"
          >
            {compressing ? (
              <Loader2 className="size-3.5 animate-spin" />
            ) : (
              <Upload className="size-3.5" />
            )}
            {compressedImage ? "Replace selected thumbnail" : "Replace thumbnail (optional)"}
          </button>
          {compressedImage && (
            <p className="text-center font-mono text-[10px] text-muted-foreground">
              {formatBytes(compressedImage.originalSize)} →{" "}
              {formatBytes(compressedImage.compressedSize)} WebP
            </p>
          )}
          {fieldErrors.thumbnail_url && (
            <p className="text-center text-xs text-destructive">
              {fieldErrors.thumbnail_url}
            </p>
          )}
        </aside>
      </form>
    </div>
  );
}

function Field({
  label,
  htmlFor,
  error,
  children,
}: {
  label: string;
  htmlFor?: string;
  error?: string;
  children: React.ReactNode;
}) {
  return (
    <div className="space-y-1.5">
      <label
        htmlFor={htmlFor}
        className="block text-xs font-medium text-foreground"
      >
        {label}
      </label>
      {children}
      {error && <p className="text-xs text-destructive">{error}</p>}
    </div>
  );
}

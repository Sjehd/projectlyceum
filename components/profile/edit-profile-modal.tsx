"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Edit3, Loader2, X } from "lucide-react";
import { UNIVERSITIES, type UniversityId } from "@/config/constants";
import { updateProfileAction } from "@/app/[handle]/actions";
import type { Profile } from "@/types/database";

interface EditProfileModalProps {
  profile: Profile;
}

export function EditProfileModal({ profile }: EditProfileModalProps) {
  const router = useRouter();
  const [open, setOpen] = useState(false);

  const [username, setUsername] = useState(profile.username);
  const [fullName, setFullName] = useState(profile.full_name || "");
  const [bio, setBio] = useState(profile.bio || "");
  const [university, setUniversity] = useState<UniversityId>(
    (UNIVERSITIES.some((u) => u.id === profile.university)
      ? profile.university
      : "independent") as UniversityId
  );
  const [githubUrl, setGithubUrl] = useState(profile.github_url || "");
  const [linkedinUrl, setLinkedinUrl] = useState(profile.linkedin_url || "");
  const [websiteUrl, setWebsiteUrl] = useState(profile.website_url || "");

  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    if (!open) return;

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape" && !saving) setOpen(false);
    }

    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [open, saving]);

  function openModal() {
    setUsername(profile.username);
    setFullName(profile.full_name || "");
    setBio(profile.bio || "");
    setUniversity(
      (UNIVERSITIES.some((u) => u.id === profile.university)
        ? profile.university
        : "independent") as UniversityId
    );
    setGithubUrl(profile.github_url || "");
    setLinkedinUrl(profile.linkedin_url || "");
    setWebsiteUrl(profile.website_url || "");
    setErrorMsg(null);
    setFieldErrors({});
    setOpen(true);
  }

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setSaving(true);
    setErrorMsg(null);
    setFieldErrors({});

    try {
      const result = await updateProfileAction({
        username,
        full_name: fullName,
        bio,
        university,
        github_url: githubUrl,
        linkedin_url: linkedinUrl,
        website_url: websiteUrl,
      });

      if (!result.success) {
        setErrorMsg(result.error || "Could not save changes.");
        if (result.fieldErrors) setFieldErrors(result.fieldErrors);
        return;
      }

      setOpen(false);

      if (result.usernameChanged && result.username) {
        router.replace(`/@${result.username}`);
      } else {
        router.refresh();
      }
    } catch {
      setErrorMsg("Unexpected error while saving profile.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <>
      <button
        type="button"
        onClick={openModal}
        className="inline-flex h-9 items-center justify-center gap-1.5 rounded-md border border-border bg-secondary px-3.5 text-xs font-medium text-foreground transition-colors hover:border-foreground/30 hover:bg-accent"
      >
        <Edit3 className="size-3.5" />
        <span>Edit Profile</span>
      </button>

      {open && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Edit Builder Profile"
        >
          {/* Backdrop */}
          <div
            onClick={() => {
              if (!saving) setOpen(false);
            }}
            className="fixed inset-0 bg-background/80 backdrop-blur-sm"
          />

          {/* Modal Sheet */}
          <div className="relative z-10 flex max-h-[90vh] w-full max-w-lg flex-col overflow-hidden rounded-md border border-border bg-card shadow-2xl">
            <div className="flex items-center justify-between border-b border-border px-6 py-4">
              <div>
                <p className="font-mono text-[10px] tracking-[0.18em] uppercase text-muted-foreground">
                  Builder Identity
                </p>
                <h2 className="mt-0.5 font-serif text-base font-medium tracking-[0.06em] uppercase text-foreground">
                  Edit Profile
                </h2>
              </div>
              <button
                type="button"
                disabled={saving}
                onClick={() => setOpen(false)}
                aria-label="Close modal"
                className="inline-flex size-8 items-center justify-center rounded-md border border-border bg-background text-muted-foreground hover:text-foreground disabled:opacity-50"
              >
                <X className="size-4" />
              </button>
            </div>

            <form
              onSubmit={handleSubmit}
              className="flex-1 space-y-4 overflow-y-auto p-6"
            >
              {errorMsg && (
                <div className="rounded-md border border-destructive/70 bg-destructive/15 px-3.5 py-2.5 text-xs text-foreground">
                  {errorMsg}
                </div>
              )}

              {/* Username */}
              <div className="space-y-1.5">
                <label
                  htmlFor="edit-username"
                  className="text-xs font-medium text-foreground"
                >
                  Handle / Username
                </label>
                <div className="relative">
                  <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 font-mono text-xs text-muted-foreground">
                    @
                  </span>
                  <input
                    id="edit-username"
                    type="text"
                    required
                    maxLength={40}
                    value={username}
                    onChange={(e) =>
                      setUsername(e.target.value.toLowerCase().trim())
                    }
                    className="h-10 w-full rounded-md border border-border bg-background pl-7 pr-3 font-mono text-xs text-foreground transition-colors focus:border-foreground/40 focus:outline-none"
                  />
                </div>
                {fieldErrors.username && (
                  <p className="text-xs text-red-400">{fieldErrors.username}</p>
                )}
              </div>

              {/* Full Name */}
              <div className="space-y-1.5">
                <label
                  htmlFor="edit-fullname"
                  className="text-xs font-medium text-foreground"
                >
                  Display Name
                </label>
                <input
                  id="edit-fullname"
                  type="text"
                  required
                  maxLength={80}
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Your full name"
                  className="h-10 w-full rounded-md border border-border bg-background px-3 text-sm text-foreground placeholder:text-muted-foreground/60 transition-colors focus:border-foreground/40 focus:outline-none"
                />
                {fieldErrors.full_name && (
                  <p className="text-xs text-red-400">
                    {fieldErrors.full_name}
                  </p>
                )}
              </div>

              {/* University */}
              <div className="space-y-1.5">
                <label
                  htmlFor="edit-university"
                  className="text-xs font-medium text-foreground"
                >
                  University / Track
                </label>
                <select
                  id="edit-university"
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

              {/* Bio */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <label
                    htmlFor="edit-bio"
                    className="text-xs font-medium text-foreground"
                  >
                    Bio
                  </label>
                  <span className="font-mono text-[11px] text-muted-foreground">
                    {bio.length}/280
                  </span>
                </div>
                <textarea
                  id="edit-bio"
                  rows={3}
                  maxLength={280}
                  value={bio}
                  onChange={(e) => setBio(e.target.value)}
                  placeholder="What are you building, studying, or exploring?"
                  className="w-full rounded-md border border-border bg-background p-3 text-sm leading-relaxed text-foreground placeholder:text-muted-foreground/60 transition-colors focus:border-foreground/40 focus:outline-none"
                />
                {fieldErrors.bio && (
                  <p className="text-xs text-red-400">{fieldErrors.bio}</p>
                )}
              </div>

              {/* Links */}
              <div className="space-y-3 border-t border-border pt-4">
                <p className="font-mono text-[11px] tracking-[0.14em] uppercase text-muted-foreground">
                  External Links
                </p>

                <div className="space-y-1.5">
                  <label
                    htmlFor="edit-github"
                    className="text-xs text-muted-foreground"
                  >
                    GitHub URL
                  </label>
                  <input
                    id="edit-github"
                    type="url"
                    value={githubUrl}
                    onChange={(e) => setGithubUrl(e.target.value)}
                    placeholder="https://github.com/username"
                    className="h-9 w-full rounded-md border border-border bg-background px-3 font-mono text-xs text-foreground placeholder:text-muted-foreground/50 focus:border-foreground/40 focus:outline-none"
                  />
                  {fieldErrors.github_url && (
                    <p className="text-xs text-red-400">
                      {fieldErrors.github_url}
                    </p>
                  )}
                </div>

                <div className="space-y-1.5">
                  <label
                    htmlFor="edit-linkedin"
                    className="text-xs text-muted-foreground"
                  >
                    LinkedIn URL
                  </label>
                  <input
                    id="edit-linkedin"
                    type="url"
                    value={linkedinUrl}
                    onChange={(e) => setLinkedinUrl(e.target.value)}
                    placeholder="https://linkedin.com/in/username"
                    className="h-9 w-full rounded-md border border-border bg-background px-3 font-mono text-xs text-foreground placeholder:text-muted-foreground/50 focus:border-foreground/40 focus:outline-none"
                  />
                  {fieldErrors.linkedin_url && (
                    <p className="text-xs text-red-400">
                      {fieldErrors.linkedin_url}
                    </p>
                  )}
                </div>

                <div className="space-y-1.5">
                  <label
                    htmlFor="edit-website"
                    className="text-xs text-muted-foreground"
                  >
                    Portfolio / Website URL
                  </label>
                  <input
                    id="edit-website"
                    type="url"
                    value={websiteUrl}
                    onChange={(e) => setWebsiteUrl(e.target.value)}
                    placeholder="https://yourdomain.dev"
                    className="h-9 w-full rounded-md border border-border bg-background px-3 font-mono text-xs text-foreground placeholder:text-muted-foreground/50 focus:border-foreground/40 focus:outline-none"
                  />
                  {fieldErrors.website_url && (
                    <p className="text-xs text-red-400">
                      {fieldErrors.website_url}
                    </p>
                  )}
                </div>
              </div>

              <div className="flex items-center justify-end gap-2.5 border-t border-border pt-4">
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => setOpen(false)}
                  className="inline-flex h-9 items-center justify-center rounded-md border border-border bg-background px-4 text-xs font-medium text-muted-foreground transition-colors hover:text-foreground"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="inline-flex h-9 items-center justify-center gap-2 rounded-md bg-primary px-5 text-xs font-medium text-primary-foreground transition-opacity hover:opacity-90 disabled:opacity-50"
                >
                  {saving ? (
                    <>
                      <Loader2 className="size-3.5 animate-spin" />
                      <span>Saving...</span>
                    </>
                  ) : (
                    <span>Save Changes</span>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
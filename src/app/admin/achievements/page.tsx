"use client";

import {
  useCallback,
  useEffect,
  useState,
  type ChangeEvent,
  type FormEvent,
} from "react";
import Link from "next/link";
import Image from "next/image";
import {
  AlertCircle,
  ArrowLeft,
  Award,
  CalendarDays,
  CheckCircle2,
  Eye,
  EyeOff,
  GripVertical,
  LoaderCircle,
  Pencil,
  Plus,
  Save,
  Trash2,
  X,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import {
  cleanupStorageUrls,
  getStorageCleanupWarning,
} from "@/lib/supabase/storage-cleanup";
import type { AchievementItem } from "@/types/database";

interface AchievementForm {
  title: string;
  organization: string;
  date_or_year: string;
  description: string;
  badge_url: string;
  is_visible: boolean;
}

const emptyForm: AchievementForm = {
  title: "",
  organization: "",
  date_or_year: "",
  description: "",
  badge_url: "",
  is_visible: true,
};

const ALLOWED_IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp"];
const MAX_IMAGE_SIZE = 5 * 1024 * 1024;

export default function AdminAchievementsPage() {
  const supabase = createClient();
  const [achievements, setAchievements] = useState<AchievementItem[]>([]);
  const [form, setForm] = useState<AchievementForm>(emptyForm);
  const [selectedImage, setSelectedImage] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [draggingId, setDraggingId] = useState<string | null>(null);
  const [reordering, setReordering] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const getAuthorizedClient = useCallback(async () => {
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      window.location.replace("/admin/login");
      throw new Error("Your session has expired. Please sign in again.");
    }

    const { data: admin, error: adminError } = await supabase
      .from("admin_users")
      .select("user_id")
      .eq("user_id", user.id)
      .maybeSingle();

    if (adminError) throw adminError;
    if (!admin) throw new Error("You are not authorized to manage achievements.");

    return supabase;
  }, [supabase]);

  const loadAchievements = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const client = await getAuthorizedClient();
      const { data, error: queryError } = await client
        .from("achievements")
        .select("*")
        .order("display_order", { ascending: true });

      if (queryError) throw queryError;
      setAchievements((data ?? []) as AchievementItem[]);
    } catch (err) {
      console.error("[Admin Achievements] Load failed:", err);
      setError(
        err instanceof Error ? err.message : "Unable to load achievements."
      );
    } finally {
      setLoading(false);
    }
  }, [getAuthorizedClient]);

  useEffect(() => {
    const timeoutId = window.setTimeout(() => {
      void loadAchievements();
    }, 0);

    return () => window.clearTimeout(timeoutId);
  }, [loadAchievements]);

  function clearSelectedImage() {
    if (imagePreview?.startsWith("blob:")) {
      URL.revokeObjectURL(imagePreview);
    }
    setSelectedImage(null);
    setImagePreview(null);
  }

  function openNewForm() {
    clearSelectedImage();
    setEditingId(null);
    setForm(emptyForm);
    setShowForm(true);
    setError("");
    setSuccess("");
  }

  function openEditForm(item: AchievementItem) {
    clearSelectedImage();
    setEditingId(item.id);
    setForm({
      title: item.title,
      organization: item.organization,
      date_or_year: item.date_or_year,
      description: item.description ?? "",
      badge_url: item.badge_url ?? "",
      is_visible: item.is_visible,
    });
    setShowForm(true);
    setError("");
    setSuccess("");
  }

  function closeForm() {
    clearSelectedImage();
    setShowForm(false);
    setEditingId(null);
    setForm(emptyForm);
  }

  function handleImageSelection(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;

    setError("");
    if (!ALLOWED_IMAGE_TYPES.includes(file.type)) {
      setError("Please select a JPEG, PNG or WebP image.");
      event.target.value = "";
      return;
    }

    if (file.size > MAX_IMAGE_SIZE) {
      setError("Image size must not exceed 5 MB.");
      event.target.value = "";
      return;
    }

    clearSelectedImage();
    setSelectedImage(file);
    setImagePreview(URL.createObjectURL(file));
    event.target.value = "";
  }

  async function uploadBadgeImage(): Promise<string | null> {
    if (!selectedImage) return form.badge_url || null;

    setUploadingImage(true);
    try {
      const extension =
        selectedImage.name.split(".").pop()?.toLowerCase() || "jpg";
      const filePath = `achievements/badge-${Date.now()}.${extension}`;
      const { error: uploadError } = await supabase.storage
        .from("portfolio-media")
        .upload(filePath, selectedImage, {
          cacheControl: "3600",
          contentType: selectedImage.type,
          upsert: false,
        });

      if (uploadError) throw uploadError;

      const { data } = supabase.storage
        .from("portfolio-media")
        .getPublicUrl(filePath);
      return data.publicUrl;
    } finally {
      setUploadingImage(false);
    }
  }

  async function handleSave(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setSuccess("");

    if (
      !form.title.trim() ||
      !form.organization.trim() ||
      !form.date_or_year.trim()
    ) {
      setError("Enter a title, organization, and date or year.");
      return;
    }

    setSaving(true);

    let uploadedBadgeUrl: string | null = null;
    try {
      const client = await getAuthorizedClient();
      const badgeUrl = await uploadBadgeImage();
      if (selectedImage) uploadedBadgeUrl = badgeUrl;
      const currentItem = achievements.find((item) => item.id === editingId);
      const payload = {
        title: form.title.trim(),
        organization: form.organization.trim(),
        date_or_year: form.date_or_year.trim(),
        description: form.description.trim() || null,
        badge_url: badgeUrl,
        display_order:
          currentItem?.display_order ??
          Math.max(0, ...achievements.map((item) => item.display_order)) + 1,
        is_visible: form.is_visible,
      };

      if (editingId) {
        const { data, error: updateError } = await client
          .from("achievements")
          .update(payload)
          .eq("id", editingId)
          .select("id")
          .maybeSingle();

        if (updateError) throw updateError;
        if (!data) throw new Error("Achievement was not updated.");

        const cleanup = await cleanupStorageUrls(client, [
          currentItem?.badge_url !== badgeUrl ? currentItem?.badge_url : null,
        ]);
        uploadedBadgeUrl = null;
        const cleanupWarning = getStorageCleanupWarning(cleanup);
        setSuccess(
          cleanupWarning
            ? `Achievement updated successfully. ${cleanupWarning}`
            : "Achievement updated successfully."
        );
      } else {
        const { error: insertError } = await client
          .from("achievements")
          .insert(payload);

        if (insertError) throw insertError;
        uploadedBadgeUrl = null;
        setSuccess("Achievement added successfully.");
      }

      closeForm();
      await loadAchievements();
    } catch (err) {
      console.error("[Admin Achievements] Save failed:", err);
      let message =
        err instanceof Error ? err.message : "Unable to save achievement.";
      if (uploadedBadgeUrl) {
        const cleanup = await cleanupStorageUrls(supabase, [uploadedBadgeUrl]);
        const cleanupWarning = getStorageCleanupWarning(cleanup);
        if (cleanupWarning) {
          message += ` The new upload could not be removed. ${cleanupWarning}`;
        }
      }
      setError(message);
    } finally {
      setSaving(false);
    }
  }

  async function handleReorder(draggedId: string, targetId: string) {
    if (draggedId === targetId || reordering) return;
    const fromIndex = achievements.findIndex((item) => item.id === draggedId);
    const toIndex = achievements.findIndex((item) => item.id === targetId);
    if (fromIndex < 0 || toIndex < 0) return;

    const reordered = [...achievements];
    const [moved] = reordered.splice(fromIndex, 1);
    reordered.splice(toIndex, 0, moved);
    const previous = achievements;
    setAchievements(
      reordered.map((item, index) => ({ ...item, display_order: index + 1 }))
    );
    setReordering(true);
    setError("");
    setSuccess("");

    try {
      const client = await getAuthorizedClient();
      const temporaryUpdates = await Promise.all(
        reordered.map((item, index) =>
          client
            .from("achievements")
            .update({ display_order: 100000 + index })
            .eq("id", item.id)
        )
      );
      const temporaryError = temporaryUpdates.find(
        (result) => result.error
      )?.error;
      if (temporaryError) throw temporaryError;

      const finalUpdates = await Promise.all(
        reordered.map((item, index) =>
          client
            .from("achievements")
            .update({ display_order: index + 1 })
            .eq("id", item.id)
        )
      );
      const finalError = finalUpdates.find((result) => result.error)?.error;
      if (finalError) throw finalError;
      setSuccess("Achievement order updated.");
    } catch (err) {
      console.error("[Admin Achievements] Reorder failed:", err);
      setAchievements(previous);
      const message =
        err instanceof Error ? err.message : "Unable to save the new order.";
      await loadAchievements();
      setError(message);
    } finally {
      setReordering(false);
      setDraggingId(null);
    }
  }

  async function toggleVisibility(item: AchievementItem) {
    setUpdatingId(item.id);
    setError("");
    setSuccess("");

    try {
      const client = await getAuthorizedClient();
      const { data, error: updateError } = await client
        .from("achievements")
        .update({ is_visible: !item.is_visible })
        .eq("id", item.id)
        .select("id")
        .maybeSingle();

      if (updateError) throw updateError;
      if (!data) throw new Error("Achievement visibility was not updated.");

      setSuccess(
        item.is_visible ? "Achievement hidden." : "Achievement is now visible."
      );
      await loadAchievements();
    } catch (err) {
      console.error("[Admin Achievements] Visibility update failed:", err);
      setError(
        err instanceof Error
          ? err.message
          : "Unable to update achievement visibility."
      );
    } finally {
      setUpdatingId(null);
    }
  }

  async function deleteAchievement(item: AchievementItem) {
    if (
      !window.confirm(
        `Delete "${item.title}" permanently? This cannot be undone.`
      )
    ) {
      return;
    }

    setUpdatingId(item.id);
    setError("");
    setSuccess("");

    try {
      const client = await getAuthorizedClient();
      const { data: deletedItem, error: deleteError } = await client
        .from("achievements")
        .delete()
        .eq("id", item.id)
        .select("id")
        .maybeSingle();

      if (deleteError) throw deleteError;
      if (!deletedItem) throw new Error("Achievement was not deleted.");

      const cleanup = await cleanupStorageUrls(client, [item.badge_url]);
      const cleanupWarning = getStorageCleanupWarning(cleanup);
      setSuccess(
        cleanupWarning
          ? `Achievement deleted. ${cleanupWarning}`
          : "Achievement deleted successfully."
      );
      await loadAchievements();
    } catch (err) {
      console.error("[Admin Achievements] Delete failed:", err);
      setError(
        err instanceof Error ? err.message : "Unable to delete achievement."
      );
    } finally {
      setUpdatingId(null);
    }
  }

  return (
    <main className="min-h-screen bg-slate-950 px-4 py-8 text-slate-100 sm:px-6 lg:px-10">
      <div className="mx-auto max-w-5xl">
        <header className="mb-8 flex flex-wrap items-center justify-between gap-4 border-b border-white/10 pb-6">
          <div>
            <Link
              href="/admin"
              className="mb-4 inline-flex items-center gap-2 text-sm text-slate-400 transition hover:text-cyan-300"
            >
              <ArrowLeft size={16} />
              Back to Dashboard
            </Link>
            <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
              Achievements &amp; Honors
            </h1>
            <p className="mt-2 text-sm text-slate-400">
              Manage the achievements displayed on your portfolio.
            </p>
          </div>

          <button
            type="button"
            onClick={openNewForm}
            className="inline-flex items-center gap-2 rounded-xl bg-cyan-500 px-4 py-2.5 text-sm font-semibold text-slate-950 transition hover:bg-cyan-400"
          >
            <Plus size={17} />
            Add Achievement
          </button>
        </header>

        {error && (
          <div
            role="alert"
            className="mb-5 flex items-start gap-3 rounded-xl border border-red-500/20 bg-red-500/10 p-4 text-sm text-red-300"
          >
            <AlertCircle size={18} className="mt-0.5 shrink-0" />
            <p>{error}</p>
          </div>
        )}

        {success && (
          <div
            role="status"
            className="mb-5 flex items-center gap-3 rounded-xl border border-emerald-500/20 bg-emerald-500/10 p-4 text-sm text-emerald-300"
          >
            <CheckCircle2 size={18} />
            {success}
          </div>
        )}

        {showForm && (
          <form
            onSubmit={handleSave}
            className="mb-6 space-y-5 rounded-2xl border border-slate-800 bg-slate-900/80 p-5 shadow-xl sm:p-7"
          >
            <div className="flex items-center justify-between gap-4">
              <h2 className="font-semibold text-white">
                {editingId ? "Edit Achievement" : "New Achievement"}
              </h2>
              <button
                type="button"
                onClick={closeForm}
                aria-label="Close achievement form"
                className="rounded-lg p-2 text-slate-400 transition hover:bg-white/5 hover:text-white"
              >
                <X size={18} />
              </button>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <label className="text-sm text-slate-300">
                Title *
                <input
                  required
                  maxLength={150}
                  value={form.title}
                  onChange={(event) =>
                    setForm((current) => ({ ...current, title: event.target.value }))
                  }
                  className="mt-2 w-full rounded-xl border border-slate-700 bg-slate-950 px-4 py-3 text-white outline-none focus:border-cyan-400"
                />
              </label>
              <label className="text-sm text-slate-300">
                Organization *
                <input
                  required
                  maxLength={150}
                  value={form.organization}
                  onChange={(event) =>
                    setForm((current) => ({
                      ...current,
                      organization: event.target.value,
                    }))
                  }
                  className="mt-2 w-full rounded-xl border border-slate-700 bg-slate-950 px-4 py-3 text-white outline-none focus:border-cyan-400"
                />
              </label>
              <label className="text-sm text-slate-300">
                Date or year *
                <input
                  required
                  maxLength={80}
                  value={form.date_or_year}
                  onChange={(event) =>
                    setForm((current) => ({
                      ...current,
                      date_or_year: event.target.value,
                    }))
                  }
                  className="mt-2 w-full rounded-xl border border-slate-700 bg-slate-950 px-4 py-3 text-white outline-none focus:border-cyan-400"
                />
              </label>
              <label className="text-sm text-slate-300">
                Badge image
                <input
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  onChange={handleImageSelection}
                  className="mt-2 block w-full text-sm text-slate-400 file:mr-4 file:rounded-lg file:border-0 file:bg-white/10 file:px-4 file:py-2 file:text-white hover:file:bg-white/20"
                />
                <span className="mt-1 block text-xs text-slate-500">
                  JPEG, PNG or WebP; maximum 5 MB.
                </span>
              </label>
              <label className="flex items-center gap-3 self-end pb-3 text-sm text-slate-300">
                <input
                  type="checkbox"
                  checked={form.is_visible}
                  onChange={(event) =>
                    setForm((current) => ({
                      ...current,
                      is_visible: event.target.checked,
                    }))
                  }
                  className="h-4 w-4 accent-cyan-400"
                />
                Visible on portfolio
              </label>
            </div>

            {(imagePreview || form.badge_url) && (
              <div className="flex items-center gap-4">
                <div className="relative h-20 w-20 overflow-hidden rounded-xl border border-slate-700 bg-slate-950">
                  <Image
                    src={imagePreview ?? form.badge_url}
                    alt="Badge preview"
                    fill
                    sizes="80px"
                    className="object-contain"
                    unoptimized
                  />
                </div>
                <button
                  type="button"
                  onClick={() => {
                    clearSelectedImage();
                    setForm((current) => ({ ...current, badge_url: "" }));
                  }}
                  className="text-sm text-red-400 transition hover:text-red-300"
                >
                  Remove badge image
                </button>
              </div>
            )}

            <label className="block text-sm text-slate-300">
              Description
              <textarea
                rows={4}
                maxLength={2000}
                value={form.description}
                onChange={(event) =>
                  setForm((current) => ({
                    ...current,
                    description: event.target.value,
                  }))
                }
                className="mt-2 w-full resize-y rounded-xl border border-slate-700 bg-slate-950 px-4 py-3 text-white outline-none focus:border-cyan-400"
              />
            </label>

            <div className="flex flex-col-reverse justify-end gap-3 sm:flex-row">
              <button
                type="button"
                onClick={closeForm}
                disabled={saving}
                className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-700 px-5 py-3 text-sm font-semibold text-slate-300 transition hover:bg-slate-800 disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving || uploadingImage}
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-cyan-500 px-5 py-3 text-sm font-bold text-slate-950 transition hover:bg-cyan-400 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {saving || uploadingImage ? (
                  <LoaderCircle size={17} className="animate-spin" />
                ) : (
                  <Save size={17} />
                )}
                {uploadingImage
                  ? "Uploading image..."
                  : saving
                    ? "Saving..."
                    : "Save Achievement"}
              </button>
            </div>
          </form>
        )}

        {loading ? (
          <div className="flex items-center justify-center gap-3 py-16 text-slate-400">
            <LoaderCircle size={20} className="animate-spin" />
            Loading achievements...
          </div>
        ) : achievements.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-700 p-10 text-center text-sm text-slate-400">
            No achievements added yet.
          </div>
        ) : (
          <>
            <p className="mb-4 flex items-center gap-2 text-xs text-slate-500">
              <GripVertical size={15} />
              Drag and drop achievement cards to change their order. Changes save automatically.
            </p>
            <div className="space-y-3">
              {achievements.map((item) => (
                <article
                  key={item.id}
                  draggable={!reordering}
                  onDragStart={(event) => {
                    setDraggingId(item.id);
                    event.dataTransfer.effectAllowed = "move";
                    event.dataTransfer.setData("text/plain", item.id);
                  }}
                  onDragOver={(event) => {
                    event.preventDefault();
                    event.dataTransfer.dropEffect = "move";
                  }}
                  onDrop={(event) => {
                    event.preventDefault();
                    const sourceId =
                      event.dataTransfer.getData("text/plain") || draggingId;
                    if (sourceId) void handleReorder(sourceId, item.id);
                  }}
                  onDragEnd={() => setDraggingId(null)}
                  className={`flex flex-col gap-4 rounded-2xl border bg-slate-900/70 p-5 transition sm:flex-row sm:items-center sm:justify-between ${
                    draggingId === item.id
                      ? "border-cyan-400 opacity-50"
                      : "border-slate-800"
                  } ${reordering ? "cursor-wait" : "cursor-grab active:cursor-grabbing"}`}
                >
                  <div className="flex min-w-0 items-start gap-3">
                    <Award className="mt-1 shrink-0 text-cyan-300" size={20} />
                    <div className="min-w-0">
                      <h2 className="font-semibold text-white">{item.title}</h2>
                      <p className="mt-1 text-sm text-slate-300">
                        {item.organization}
                      </p>
                      <p className="mt-1 inline-flex items-center gap-1.5 text-xs text-slate-400">
                        <CalendarDays size={14} />
                        {item.date_or_year}
                      </p>
                      <span
                        className={`mt-2 inline-flex rounded-full px-2.5 py-1 text-xs font-medium ${
                          item.is_visible
                            ? "bg-emerald-400/10 text-emerald-400"
                            : "bg-slate-700/50 text-slate-400"
                        }`}
                      >
                        {item.is_visible ? "Visible" : "Hidden"}
                      </span>
                    </div>
                  </div>

                  <div className="flex shrink-0 items-center gap-2">
                    <button
                      type="button"
                      onClick={() => void toggleVisibility(item)}
                      disabled={updatingId === item.id}
                      aria-label={
                        item.is_visible ? "Hide achievement" : "Show achievement"
                      }
                      className="rounded-lg border border-slate-700 p-2 text-slate-300 transition hover:border-cyan-400 hover:text-cyan-400 disabled:opacity-50"
                    >
                      {updatingId === item.id ? (
                        <LoaderCircle size={17} className="animate-spin" />
                      ) : item.is_visible ? (
                        <Eye size={17} />
                      ) : (
                        <EyeOff size={17} />
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() => openEditForm(item)}
                      disabled={Boolean(updatingId)}
                      className="rounded-lg border border-slate-700 p-2 text-slate-300 transition hover:border-cyan-400 hover:text-cyan-400 disabled:opacity-50"
                    >
                      <span className="sr-only">Edit {item.title}</span>
                      <Pencil size={17} />
                    </button>
                    <button
                      type="button"
                      onClick={() => void deleteAchievement(item)}
                      disabled={updatingId === item.id}
                      aria-label={`Delete ${item.title}`}
                      className="rounded-lg border border-red-500/20 p-2 text-red-400 transition hover:border-red-500 hover:bg-red-500/10 disabled:opacity-50"
                    >
                      {updatingId === item.id ? (
                        <LoaderCircle size={17} className="animate-spin" />
                      ) : (
                        <Trash2 size={17} />
                      )}
                    </button>
                  </div>
                </article>
              ))}
            </div>
          </>
        )}
      </div>
    </main>
  );
}

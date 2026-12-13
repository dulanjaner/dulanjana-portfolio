
"use client";

import {
    ChangeEvent,
    DragEvent,
    FormEvent,
    useCallback,
    useEffect,
    useState,
} from "react";
import Link from "next/link";
import Image from "next/image";
import {
    ArrowLeft,
    Plus,
    Save,
    Pencil,
    Trash2,
    X,
    GraduationCap,
    School,
    BookOpen,
    Landmark,
    Award,
    Eye,
    EyeOff,
    LoaderCircle,
    AlertCircle,
    CheckCircle2,
    GripVertical,
    CalendarDays,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import {
    cleanupStorageUrls,
    getStorageCleanupWarning,
} from "@/lib/supabase/storage-cleanup";
import type { EducationItem } from "@/types/database";

type EducationLevel = "university" | "secondary" | "other";

interface EducationForm {
    institution: string;
    degree: string;
    duration: string;
    education_level: EducationLevel;
    icon_name: string;
    logo_url: string;
    is_current: boolean;
    is_visible: boolean;
}

const EDUCATION_ICONS: {
    name: string;
    label: string;
    Icon: LucideIcon;
}[] = [
        { name: "GraduationCap", label: "Graduation", Icon: GraduationCap },
        { name: "School", label: "School", Icon: School },
        { name: "BookOpen", label: "Books", Icon: BookOpen },
        { name: "Landmark", label: "Institution", Icon: Landmark },
        { name: "Award", label: "Achievement", Icon: Award },
    ];

const EDUCATION_LEVELS: {
    value: EducationLevel;
    label: string;
}[] = [
        { value: "university", label: "University" },
        { value: "secondary", label: "Secondary Education" },
        { value: "other", label: "Other" },
    ];

const EMPTY_FORM: EducationForm = {
    institution: "",
    degree: "",
    duration: "",
    education_level: "university",
    icon_name: "GraduationCap",
    logo_url: "",
    is_current: false,
    is_visible: true,
};

const ALLOWED_IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp"];
const MAX_IMAGE_SIZE = 5 * 1024 * 1024;

function toForm(item: EducationItem): EducationForm {
    return {
        institution: item.institution ?? "",
        degree: item.degree ?? "",
        duration: item.duration ?? "",
        education_level:
            (item.education_level as EducationLevel) ?? "other",
        icon_name: item.icon_name ?? "GraduationCap",
        logo_url: item.logo_url ?? "",
        is_current: item.is_current ?? false,
        is_visible: item.is_visible ?? true,
    };
}

export default function EducationAdminPage() {
    const [items, setItems] = useState<EducationItem[]>([]);
    const [form, setForm] = useState<EducationForm>(EMPTY_FORM);
    const [editingId, setEditingId] = useState<string | null>(null);
    const [showForm, setShowForm] = useState(false);

    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [uploadingImage, setUploadingImage] = useState(false);
    const [deletingId, setDeletingId] = useState<string | null>(null);

    const [error, setError] = useState("");
    const [success, setSuccess] = useState("");

    const [selectedImage, setSelectedImage] = useState<File | null>(null);
    const [imagePreview, setImagePreview] = useState<string | null>(null);
    const [removeLogo, setRemoveLogo] = useState(false);

    const [draggingId, setDraggingId] = useState<string | null>(null);
    const [reordering, setReordering] = useState(false);

    const loadEducation = useCallback(async () => {
        try {
            const supabase = createClient();

            const {
                data: { user },
                error: authError,
            } = await supabase.auth.getUser();

            if (authError || !user) {
                window.location.replace("/admin/login");
                return;
            }

            const { data: admin, error: adminError } = await supabase
                .from("admin_users")
                .select("user_id")
                .eq("user_id", user.id)
                .maybeSingle();

            if (adminError || !admin) {
                setError("Your account is not authorized to manage education.");
                return;
            }

            const { data, error: queryError } = await supabase
                .from("education")
                .select("*")
                .order("display_order", { ascending: true });

            if (queryError) throw queryError;

            setItems((data ?? []) as EducationItem[]);
        } catch (err) {
            console.error("[Admin Education] Load failed:", err);
            setError(
                err instanceof Error
                    ? err.message
                    : "Unable to load education records."
            );
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        // Initial data loading is asynchronous and synchronizes with Supabase.
        // eslint-disable-next-line react-hooks/set-state-in-effect
        void loadEducation();
    }, [loadEducation]);

    function updateField<K extends keyof EducationForm>(
        key: K,
        value: EducationForm[K]
    ) {
        setForm((current) => ({ ...current, [key]: value }));
    }

    function clearImagePreview() {
        if (imagePreview?.startsWith("blob:")) {
            URL.revokeObjectURL(imagePreview);
        }
        setImagePreview(null);
    }

    function resetImageState() {
        clearImagePreview();
        setSelectedImage(null);
        setRemoveLogo(false);
    }

    function openNewForm() {
        resetImageState();
        setEditingId(null);
        setForm(EMPTY_FORM);
        setShowForm(true);
        setError("");
        setSuccess("");
    }

    function openEditForm(item: EducationItem) {
        resetImageState();
        setEditingId(item.id);
        setForm(toForm(item));
        setShowForm(true);
        setError("");
        setSuccess("");
    }

    function closeForm() {
        resetImageState();
        setShowForm(false);
        setEditingId(null);
        setForm(EMPTY_FORM);
    }

    function handleImageSelection(event: ChangeEvent<HTMLInputElement>) {
        const file = event.target.files?.[0];

        if (!file) return;

        setError("");
        setSuccess("");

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

        clearImagePreview();
        setSelectedImage(file);
        setRemoveLogo(false);
        setImagePreview(URL.createObjectURL(file));

        event.target.value = "";
    }

    async function uploadEducationLogo(): Promise<string | null> {
        if (removeLogo) return null;

        if (!selectedImage) {
            return form.logo_url || null;
        }

        setUploadingImage(true);

        try {
            const supabase = createClient();
            const extension =
                selectedImage.name.split(".").pop()?.toLowerCase() || "jpg";

            const filePath = `education/education-${Date.now()}.${extension}`;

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

        if (!form.institution.trim()) {
            setError("Please enter the institution name.");
            return;
        }

        if (!form.degree.trim()) {
            setError("Please enter the qualification.");
            return;
        }

        if (!form.duration.trim()) {
            setError("Please enter the duration.");
            return;
        }

        setSaving(true);

        let uploadedLogoUrl: string | null = null;
        try {
            const supabase = createClient();

            const {
                data: { user },
                error: authError,
            } = await supabase.auth.getUser();

            if (authError || !user) {
                window.location.replace("/admin/login");
                return;
            }

            const { data: admin, error: adminError } = await supabase
                .from("admin_users")
                .select("user_id")
                .eq("user_id", user.id)
                .maybeSingle();

            if (adminError || !admin) {
                throw new Error("You are not authorized to manage education.");
            }

            const finalLogoUrl = await uploadEducationLogo();
            if (selectedImage) uploadedLogoUrl = finalLogoUrl;

            const existingItem = items.find((item) => item.id === editingId);

            const payload = {
                institution: form.institution.trim(),
                degree: form.degree.trim(),
                duration: form.duration.trim(),
                education_level: form.education_level,
                icon_name: form.icon_name,
                logo_url: finalLogoUrl,
                is_current: form.is_current,
                is_visible: form.is_visible,
                display_order: existingItem?.display_order ?? items.length + 1,
            };

            if (editingId) {
                const { data: updatedItem, error: updateError } = await supabase
                    .from("education")
                    .update(payload)
                    .eq("id", editingId)
                    .select("id")
                    .maybeSingle();

                if (updateError) throw updateError;

                if (!updatedItem) throw new Error("Education record was not updated.");
                uploadedLogoUrl = null;
                const cleanup = await cleanupStorageUrls(supabase, [
                    existingItem?.logo_url !== finalLogoUrl
                        ? existingItem?.logo_url
                        : null,
                ]);
                const cleanupWarning = getStorageCleanupWarning(cleanup);
                setSuccess(
                    cleanupWarning
                        ? `Education record updated. ${cleanupWarning}`
                        : "Education record updated successfully."
                );
            } else {
                const { error: insertError } = await supabase
                    .from("education")
                    .insert(payload);

                if (insertError) throw insertError;

                uploadedLogoUrl = null;
                setSuccess("Education record added successfully.");
            }

            closeForm();
            await loadEducation();
        } catch (err) {
            console.error("[Admin Education] Save failed:", err);
            let message =
                err instanceof Error
                    ? err.message
                    : "Unable to save the education record.";
            if (uploadedLogoUrl) {
                const cleanup = await cleanupStorageUrls(createClient(), [uploadedLogoUrl]);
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

        const fromIndex = items.findIndex((item) => item.id === draggedId);
        const toIndex = items.findIndex((item) => item.id === targetId);

        if (fromIndex < 0 || toIndex < 0) return;

        const reordered = [...items];
        const [moved] = reordered.splice(fromIndex, 1);
        reordered.splice(toIndex, 0, moved);

        const previous = items;

        setItems(
            reordered.map((item, index) => ({
                ...item,
                display_order: index + 1,
            }))
        );

        setReordering(true);
        setError("");
        setSuccess("");

        try {
            const supabase = createClient();

            const temporaryUpdates = await Promise.all(
                reordered.map((item, index) =>
                    supabase
                        .from("education")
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
                    supabase
                        .from("education")
                        .update({ display_order: index + 1 })
                        .eq("id", item.id)
                )
            );

            const finalError = finalUpdates.find(
                (result) => result.error
            )?.error;

            if (finalError) throw finalError;

            setSuccess("Education order updated successfully.");
        } catch (err) {
            console.error("[Admin Education] Reorder failed:", err);
            setItems(previous);
            setError(
                err instanceof Error
                    ? err.message
                    : "Unable to save the new education order."
            );
            await loadEducation();
        } finally {
            setReordering(false);
            setDraggingId(null);
        }
    }

    async function handleDelete(item: EducationItem) {
        const confirmed = window.confirm(
            `Delete "${item.institution}" permanently? This cannot be undone.`
        );

        if (!confirmed) return;

        setError("");
        setSuccess("");
        setDeletingId(item.id);

        try {
            const supabase = createClient();

            const {
                data: { user },
                error: authError,
            } = await supabase.auth.getUser();

            if (authError || !user) {
                window.location.replace("/admin/login");
                return;
            }

            const { data: admin, error: adminError } = await supabase
                .from("admin_users")
                .select("user_id")
                .eq("user_id", user.id)
                .maybeSingle();

            if (adminError || !admin) {
                throw new Error("You are not authorized to delete education records.");
            }

            const { data: deletedItem, error: deleteError } = await supabase
                .from("education")
                .delete()
                .eq("id", item.id)
                .select("id")
                .maybeSingle();

            if (deleteError) throw deleteError;
            if (!deletedItem) throw new Error("Education record was not deleted.");

            const cleanup = await cleanupStorageUrls(supabase, [item.logo_url]);
            const cleanupWarning = getStorageCleanupWarning(cleanup);

            setItems((current) => current.filter((entry) => entry.id !== item.id));
            setSuccess(
                cleanupWarning
                    ? `Education record deleted. ${cleanupWarning}`
                    : "Education record deleted successfully."
            );
        } catch (err) {
            console.error("[Admin Education] Delete failed:", err);
            setError(
                err instanceof Error
                    ? err.message
                    : "Unable to delete the education record."
            );
        } finally {
            setDeletingId(null);
        }
    }

    async function toggleVisibility(item: EducationItem) {
        setError("");
        setSuccess("");

        try {
            const supabase = createClient();

            const {
                data: { user },
                error: authError,
            } = await supabase.auth.getUser();

            if (authError || !user) {
                window.location.replace("/admin/login");
                return;
            }

            const { data: admin, error: adminError } = await supabase
                .from("admin_users")
                .select("user_id")
                .eq("user_id", user.id)
                .maybeSingle();

            if (adminError || !admin) {
                throw new Error("You are not authorized to change visibility.");
            }

            const nextVisibility = !item.is_visible;

            const { error: updateError } = await supabase
                .from("education")
                .update({ is_visible: nextVisibility })
                .eq("id", item.id);

            if (updateError) throw updateError;

            setItems((current) =>
                current.map((entry) =>
                    entry.id === item.id
                        ? { ...entry, is_visible: nextVisibility }
                        : entry
                )
            );

            setSuccess(
                nextVisibility
                    ? "Education record is now visible."
                    : "Education record is now hidden."
            );
        } catch (err) {
            console.error("[Admin Education] Visibility update failed:", err);
            setError(
                err instanceof Error
                    ? err.message
                    : "Unable to update visibility."
            );
        }
    }

    const visibleCount = items.filter((item) => item.is_visible).length;

    function handleDragStart(
        event: DragEvent<HTMLElement>,
        itemId: string
    ) {
        setDraggingId(itemId);
        event.dataTransfer.effectAllowed = "move";
        event.dataTransfer.setData("text/plain", itemId);
    }

    function handleDrop(
        event: DragEvent<HTMLElement>,
        targetId: string
    ) {
        event.preventDefault();

        const sourceId =
            event.dataTransfer.getData("text/plain") || draggingId;

        if (sourceId) {
            void handleReorder(sourceId, targetId);
        }
    }

    return (
        <main className="min-h-screen bg-slate-950 px-4 py-8 text-slate-100 sm:px-6 lg:px-10">
            <div className="mx-auto max-w-7xl">
                <header className="mb-8 flex flex-col gap-5 border-b border-white/10 pb-6 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                        <Link
                            href="/admin"
                            className="mb-4 inline-flex items-center gap-2 text-sm text-slate-400 transition hover:text-cyan-400"
                        >
                            <ArrowLeft size={16} />
                            Back to Dashboard
                        </Link>

                        <div className="flex items-center gap-3">
                            <div className="flex h-12 w-12 items-center justify-center rounded-xl border border-cyan-400/20 bg-cyan-400/10 text-cyan-400">
                                <GraduationCap size={25} />
                            </div>

                            <div>
                                <h1 className="text-3xl font-bold tracking-tight">
                                    Education
                                </h1>
                                <p className="mt-1 text-sm text-slate-400">
                                    Add, edit and manage your academic journey.
                                </p>
                            </div>
                        </div>
                    </div>

                    <button
                        type="button"
                        onClick={openNewForm}
                        className="inline-flex items-center justify-center gap-2 rounded-xl bg-cyan-400 px-5 py-3 font-semibold text-slate-950 transition hover:bg-cyan-300"
                    >
                        <Plus size={18} />
                        Add Education
                    </button>
                </header>

                <section className="mb-7 grid gap-4 sm:grid-cols-3">
                    <div className="rounded-2xl border border-white/10 bg-slate-900/70 p-5">
                        <p className="text-sm text-slate-400">Total Records</p>
                        <p className="mt-2 text-3xl font-bold">{items.length}</p>
                    </div>

                    <div className="rounded-2xl border border-white/10 bg-slate-900/70 p-5">
                        <p className="text-sm text-slate-400">Visible on Portfolio</p>
                        <p className="mt-2 text-3xl font-bold text-emerald-400">
                            {visibleCount}
                        </p>
                    </div>

                    <div className="rounded-2xl border border-white/10 bg-slate-900/70 p-5">
                        <p className="text-sm text-slate-400">Hidden Records</p>
                        <p className="mt-2 text-3xl font-bold text-amber-400">
                            {items.length - visibleCount}
                        </p>
                    </div>
                </section>

                {error && (
                    <div
                        role="alert"
                        className="mb-6 flex items-start gap-3 rounded-xl border border-red-400/20 bg-red-400/10 p-4 text-sm text-red-300"
                    >
                        <AlertCircle size={19} className="mt-0.5 shrink-0" />
                        <p className="break-words">{error}</p>
                    </div>
                )}

                {success && (
                    <div
                        role="status"
                        className="mb-6 flex items-start gap-3 rounded-xl border border-emerald-400/20 bg-emerald-400/10 p-4 text-sm text-emerald-300"
                    >
                        <CheckCircle2 size={19} className="mt-0.5 shrink-0" />
                        <p>{success}</p>
                    </div>
                )}

                {showForm && (
                    <section className="mb-8 rounded-2xl border border-cyan-400/20 bg-slate-900/80 p-5 sm:p-7">
                        <div className="mb-6 flex items-center justify-between gap-4">
                            <div>
                                <h2 className="text-xl font-semibold">
                                    {editingId ? "Edit Education" : "Add New Education"}
                                </h2>
                                <p className="mt-1 text-sm text-slate-400">
                                    Fields marked with * are required.
                                </p>
                            </div>

                            <button
                                type="button"
                                onClick={closeForm}
                                aria-label="Close education form"
                                className="rounded-lg p-2 text-slate-400 transition hover:bg-white/5 hover:text-white"
                            >
                                <X size={20} />
                            </button>
                        </div>

                        <form onSubmit={handleSave} className="space-y-5">
                            <div className="grid gap-5 md:grid-cols-2">
                                <div>
                                    <label
                                        htmlFor="education-institution"
                                        className="mb-2 block text-sm font-medium text-slate-300"
                                    >
                                        Institution Name *
                                    </label>
                                    <input
                                        id="education-institution"
                                        required
                                        value={form.institution}
                                        onChange={(event) =>
                                            updateField("institution", event.target.value)
                                        }
                                        placeholder="e.g. General Sir John Kotelawala Defence University"
                                        className="w-full rounded-xl border border-white/10 bg-slate-950/70 px-4 py-3 text-sm outline-none transition placeholder:text-slate-600 focus:border-cyan-400/60"
                                    />
                                </div>

                                <div>
                                    <label
                                        htmlFor="education-qualification"
                                        className="mb-2 block text-sm font-medium text-slate-300"
                                    >
                                        Qualification *
                                    </label>
                                    <input
                                        id="education-qualification"
                                        required
                                        value={form.degree}
                                        onChange={(event) =>
                                            updateField("degree", event.target.value)
                                        }
                                        placeholder="e.g. BSc (Hons) Information Technology"
                                        className="w-full rounded-xl border border-white/10 bg-slate-950/70 px-4 py-3 text-sm outline-none transition placeholder:text-slate-600 focus:border-cyan-400/60"
                                    />
                                </div>
                            </div>

                            <div className="grid gap-5 md:grid-cols-2">
                                <div>
                                    <label
                                        htmlFor="education-duration"
                                        className="mb-2 block text-sm font-medium text-slate-300"
                                    >
                                        Duration *
                                    </label>
                                    <input
                                        id="education-duration"
                                        required
                                        value={form.duration}
                                        onChange={(event) =>
                                            updateField("duration", event.target.value)
                                        }
                                        placeholder="e.g. 2024 - 2028"
                                        className="w-full rounded-xl border border-white/10 bg-slate-950/70 px-4 py-3 text-sm outline-none transition placeholder:text-slate-600 focus:border-cyan-400/60"
                                    />
                                </div>

                                <div>
                                    <label
                                        htmlFor="education-level"
                                        className="mb-2 block text-sm font-medium text-slate-300"
                                    >
                                        Education Level *
                                    </label>
                                    <select
                                        id="education-level"
                                        value={form.education_level}
                                        onChange={(event) =>
                                            updateField(
                                                "education_level",
                                                event.target.value as EducationLevel
                                            )
                                        }
                                        className="w-full rounded-xl border border-white/10 bg-slate-950/70 px-4 py-3 text-sm text-slate-200 outline-none transition focus:border-cyan-400/60"
                                    >
                                        {EDUCATION_LEVELS.map((level) => (
                                            <option key={level.value} value={level.value}>
                                                {level.label}
                                            </option>
                                        ))}
                                    </select>
                                </div>
                            </div>

                            <div>
                                <p className="mb-3 text-sm font-medium text-slate-300">
                                    Timeline Icon
                                </p>
                                <p className="mb-4 text-xs text-slate-500">
                                    Choose the icon displayed on the left side of the public
                                    education timeline.
                                </p>

                                <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
                                    {EDUCATION_ICONS.map(({ name, label, Icon }) => {
                                        const selected = form.icon_name === name;

                                        return (
                                            <button
                                                key={name}
                                                type="button"
                                                onClick={() => updateField("icon_name", name)}
                                                aria-pressed={selected}
                                                className={`flex items-center gap-3 rounded-xl border p-3 text-left transition ${selected
                                                    ? "border-cyan-400 bg-cyan-400/10 ring-1 ring-cyan-400/40"
                                                    : "border-white/10 bg-slate-950/50 hover:border-cyan-400/40"
                                                    }`}
                                            >
                                                <span
                                                    className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border ${selected
                                                        ? "border-cyan-400/50 bg-cyan-400/10 text-cyan-300"
                                                        : "border-white/10 bg-slate-900 text-slate-400"
                                                        }`}
                                                >
                                                    <Icon size={22} />
                                                </span>
                                                <span className="min-w-0">
                                                    <span className="block text-xs font-semibold text-slate-200">
                                                        {label}
                                                    </span>
                                                    <span className="mt-1 block text-[10px] text-slate-500">
                                                        {name}
                                                    </span>
                                                </span>
                                            </button>
                                        );
                                    })}
                                </div>
                            </div>

                            <div className="space-y-3">
                                <div>
                                    <label className="block text-sm font-medium text-slate-300">
                                        Institution Logo
                                    </label>
                                    <p className="mt-1 text-xs text-slate-500">
                                        Upload a JPEG, PNG or WebP image. Maximum size: 5 MB.
                                    </p>
                                </div>

                                {!removeLogo && (imagePreview || form.logo_url) && (
                                    <div className="flex flex-wrap items-center gap-4">
                                        <div className="relative flex h-24 w-24 items-center justify-center overflow-hidden rounded-2xl border border-white/10 bg-slate-950 p-3">
                                            <Image
                                                src={imagePreview || form.logo_url}
                                                alt="Institution logo preview"
                                                fill
                                                sizes="96px"
                                                unoptimized
                                                className="object-contain p-3"
                                            />
                                        </div>

                                        <button
                                            type="button"
                                            onClick={() => {
                                                clearImagePreview();
                                                setSelectedImage(null);
                                                setRemoveLogo(true);
                                            }}
                                            className="rounded-lg border border-red-400/20 px-4 py-2 text-sm text-red-300 transition hover:bg-red-400/10"
                                        >
                                            Remove Logo
                                        </button>
                                    </div>
                                )}

                                {removeLogo && (
                                    <p className="text-xs text-amber-300">
                                        The logo will be removed when you save this record.
                                    </p>
                                )}

                                <input
                                    type="file"
                                    accept="image/jpeg,image/png,image/webp"
                                    onChange={handleImageSelection}
                                    className="block w-full cursor-pointer rounded-lg border border-white/10 bg-white/5 p-3 text-sm text-slate-300 file:mr-4 file:rounded-md file:border-0 file:bg-white/10 file:px-4 file:py-2 file:text-sm file:text-white hover:file:bg-white/20"
                                />
                            </div>

                            <label className="flex cursor-pointer items-center gap-3 rounded-xl border border-cyan-400/20 bg-cyan-400/5 p-4">
                                <input
                                    type="checkbox"
                                    checked={form.is_current}
                                    onChange={(event) =>
                                        updateField("is_current", event.target.checked)
                                    }
                                    className="h-4 w-4 accent-cyan-400"
                                />

                                <span>
                                    <span className="block text-sm font-medium text-slate-200">
                                        Currently Studying
                                    </span>
                                    <span className="mt-1 block text-xs text-slate-500">
                                        Enable this if you are currently studying at this institution.
                                        Otherwise, it will be marked as Completed.
                                    </span>
                                </span>
                            </label>

                            <p className="rounded-xl border border-white/10 bg-slate-950/40 p-3 text-xs leading-5 text-slate-400">
                                Education order is managed by dragging the records in the list
                                below. Changes are saved automatically.
                            </p>

                            <div className="flex flex-col gap-3 border-t border-white/10 pt-5 sm:flex-row sm:justify-end">
                                <button
                                    type="button"
                                    onClick={closeForm}
                                    disabled={saving}
                                    className="inline-flex items-center justify-center gap-2 rounded-xl border border-white/10 px-5 py-3 text-sm font-medium text-slate-300 transition hover:bg-white/5 disabled:opacity-50"
                                >
                                    <X size={17} />
                                    Cancel
                                </button>

                                <button
                                    type="submit"
                                    disabled={saving || uploadingImage}
                                    className="inline-flex items-center justify-center gap-2 rounded-xl bg-cyan-400 px-5 py-3 text-sm font-semibold text-slate-950 transition hover:bg-cyan-300 disabled:cursor-not-allowed disabled:opacity-60"
                                >
                                    {saving ? (
                                        <LoaderCircle size={18} className="animate-spin" />
                                    ) : (
                                        <Save size={18} />
                                    )}
                                    {uploadingImage
                                        ? "Uploading Logo..."
                                        : saving
                                            ? "Saving..."
                                            : editingId
                                                ? "Save Changes"
                                                : "Add Education"}
                                </button>
                            </div>
                        </form>
                    </section>
                )}

                <section>
                    <div className="mb-5 flex items-center justify-between gap-3">
                        <h2 className="text-xl font-semibold">All Education Records</h2>

                        <button
                            type="button"
                            onClick={() => {
                                setLoading(true);
                                setError("");
                                void loadEducation();
                            }}
                            disabled={loading}
                            className="rounded-lg border border-white/10 px-3 py-2 text-sm text-slate-300 transition hover:border-cyan-400/40 hover:text-cyan-400 disabled:opacity-50"
                        >
                            Refresh
                        </button>
                    </div>

                    {loading ? (
                        <div className="flex items-center justify-center gap-3 rounded-2xl border border-white/10 bg-slate-900/50 py-16 text-slate-400">
                            <LoaderCircle size={22} className="animate-spin" />
                            Loading education records...
                        </div>
                    ) : items.length === 0 ? (
                        <div className="rounded-2xl border border-dashed border-white/15 bg-slate-900/40 px-5 py-14 text-center">
                            <GraduationCap
                                size={38}
                                className="mx-auto mb-4 text-slate-500"
                            />
                            <h3 className="text-lg font-semibold">
                                No education records found
                            </h3>
                            <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-slate-400">
                                Add your first education record to display it on your public
                                portfolio.
                            </p>
                            <button
                                type="button"
                                onClick={openNewForm}
                                className="mt-6 inline-flex items-center gap-2 rounded-xl bg-cyan-400 px-5 py-3 text-sm font-semibold text-slate-950 transition hover:bg-cyan-300"
                            >
                                <Plus size={17} />
                                Add Your First Education
                            </button>
                        </div>
                    ) : (
                        <>
                            <p className="mb-4 flex items-center gap-2 text-xs text-slate-500">
                                <GripVertical size={15} />
                                Drag education cards to change their order. Changes save
                                automatically.
                            </p>

                            <div className="grid gap-4 lg:grid-cols-2">
                                {items.map((item) => {
                                    const Icon =
                                        EDUCATION_ICONS.find(
                                            (entry) => entry.name === item.icon_name
                                        )?.Icon ?? GraduationCap;

                                    const level =
                                        EDUCATION_LEVELS.find(
                                            (entry) => entry.value === item.education_level
                                        )?.label ?? "Other Education";

                                    return (
                                        <article
                                            key={item.id}
                                            draggable={!reordering}
                                            onDragStart={(event) =>
                                                handleDragStart(event, item.id)
                                            }
                                            onDragOver={(event) => {
                                                event.preventDefault();
                                                event.dataTransfer.dropEffect = "move";
                                            }}
                                            onDrop={(event) => handleDrop(event, item.id)}
                                            onDragEnd={() => setDraggingId(null)}
                                            className={`rounded-2xl border bg-slate-900/70 p-5 transition ${draggingId === item.id
                                                ? "border-cyan-400 opacity-50"
                                                : "border-white/10 hover:border-cyan-400/25"
                                                } ${reordering
                                                    ? "cursor-wait"
                                                    : "cursor-grab active:cursor-grabbing"
                                                }`}
                                        >
                                            <div className="flex items-start gap-4">
                                                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-cyan-400/25 bg-cyan-400/10 text-cyan-300">
                                                    <Icon size={23} />
                                                </div>

                                                <div className="min-w-0 flex-1">
                                                    <div className="mb-2 flex flex-wrap items-center gap-2">
                                                        <span
                                                            className={`rounded-full px-2.5 py-1 text-xs font-medium ${item.is_visible
                                                                ? "bg-emerald-400/10 text-emerald-300"
                                                                : "bg-amber-400/10 text-amber-300"
                                                                }`}
                                                        >
                                                            {item.is_visible ? "Visible" : "Hidden"}
                                                        </span>
                                                        <span className="rounded-full bg-white/5 px-2.5 py-1 text-xs text-slate-400">
                                                            {level}
                                                        </span>
                                                        <span className="rounded-full bg-white/5 px-2.5 py-1 text-xs text-slate-400">
                                                            Order: {item.display_order}
                                                        </span>
                                                    </div>

                                                    <h3 className="text-base font-semibold leading-snug text-white">
                                                        {item.institution}
                                                    </h3>

                                                    <p className="mt-1 text-sm font-medium text-cyan-300">
                                                        {item.degree}
                                                    </p>

                                                    <div className="mt-2 flex items-center gap-2 text-xs text-slate-400">
                                                        <CalendarDays size={14} />
                                                        {item.duration}
                                                    </div>
                                                </div>

                                                {item.logo_url && (
                                                    <div className="relative h-16 w-16 shrink-0 overflow-hidden rounded-xl border border-white/10 bg-slate-950 p-2">
                                                        <Image
                                                            src={item.logo_url}
                                                            alt={`${item.institution} logo`}
                                                            fill
                                                            sizes="64px"
                                                            unoptimized
                                                            className="object-contain p-2"
                                                        />
                                                    </div>
                                                )}
                                            </div>

                                            <div className="mt-5 flex flex-wrap items-center gap-2 border-t border-white/10 pt-4">
                                                <button
                                                    type="button"
                                                    onClick={() => openEditForm(item)}
                                                    className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 px-3 py-2 text-sm text-slate-300 transition hover:border-cyan-400/40 hover:text-cyan-400"
                                                >
                                                    <Pencil size={15} />
                                                    Edit
                                                </button>

                                                <button
                                                    type="button"
                                                    onClick={() => void toggleVisibility(item)}
                                                    className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 px-3 py-2 text-sm text-slate-300 transition hover:border-cyan-400/40 hover:text-cyan-400"
                                                >
                                                    {item.is_visible ? (
                                                        <EyeOff size={15} />
                                                    ) : (
                                                        <Eye size={15} />
                                                    )}
                                                    {item.is_visible ? "Hide" : "Show"}
                                                </button>

                                                <button
                                                    type="button"
                                                    onClick={() => void handleDelete(item)}
                                                    disabled={deletingId === item.id}
                                                    className="ml-auto inline-flex items-center gap-1.5 rounded-lg border border-red-400/20 px-3 py-2 text-sm text-red-300 transition hover:bg-red-400/10 disabled:opacity-50"
                                                >
                                                    {deletingId === item.id ? (
                                                        <LoaderCircle
                                                            size={15}
                                                            className="animate-spin"
                                                        />
                                                    ) : (
                                                        <Trash2 size={15} />
                                                    )}
                                                    Delete
                                                </button>
                                            </div>
                                        </article>
                                    );
                                })}
                            </div>
                        </>
                    )}
                </section>

                <footer className="mt-12 border-t border-white/10 pt-5 text-center text-xs text-slate-500">
                    Portfolio Admin · Education Management
                </footer>
            </div>
        </main>
    );
}

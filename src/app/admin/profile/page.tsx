
"use client";

import { FormEvent, useCallback, useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import {
    ArrowLeft,
    UserRound,
    Save,
    LoaderCircle,
    Upload,
    Image as ImageIcon,
    CheckCircle2,
    AlertCircle,
    FileText,
    ExternalLink,
    Eye,
    EyeOff,
    Pencil,
    Trash2,
    Plus,
    X,
    GripVertical,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import {
    cleanupStorageUrls,
    getStorageCleanupWarning,
} from "@/lib/supabase/storage-cleanup";
import type { SocialLink } from "@/types/database";
import {
    FaEnvelope,
    FaPhone,
    FaLinkedin,
    FaGithub,
    FaInstagram,
    FaFacebook,
    FaYoutube,
    FaWhatsapp,
    FaGlobe,
    FaLink,
} from "react-icons/fa";

interface Profile {
    id: string;
    full_name: string;
    first_name: string;
    last_name: string;
    professional_title: string;
    degree_subtitle: string;
    short_bio: string;
    about_markdown: string | null;
    avatar_url: string | null;
    resume_url: string | null;
    updated_at?: string;
}

interface ProfileForm {
    full_name: string;
    first_name: string;
    last_name: string;
    professional_title: string;
    degree_subtitle: string;
    short_bio: string;
    about_markdown: string;
    avatar_url: string;
    resume_url: string;
}

const emptyForm: ProfileForm = {
    full_name: "",
    first_name: "",
    last_name: "",
    professional_title: "",
    degree_subtitle: "",
    short_bio: "",
    about_markdown: "",
    avatar_url: "",
    resume_url: "",
};


const SOCIAL_PLATFORM_OPTIONS = [
    { platform: "email", label: "Email", iconName: "FaEnvelope", Icon: FaEnvelope },
    { platform: "phone", label: "Phone", iconName: "FaPhone", Icon: FaPhone },
    { platform: "linkedin", label: "LinkedIn", iconName: "FaLinkedin", Icon: FaLinkedin },
    { platform: "github", label: "GitHub", iconName: "FaGithub", Icon: FaGithub },
    { platform: "instagram", label: "Instagram", iconName: "FaInstagram", Icon: FaInstagram },
    { platform: "facebook", label: "Facebook", iconName: "FaFacebook", Icon: FaFacebook },
    { platform: "youtube", label: "YouTube", iconName: "FaYoutube", Icon: FaYoutube },
    { platform: "whatsapp", label: "WhatsApp", iconName: "FaWhatsapp", Icon: FaWhatsapp },
    { platform: "website", label: "Website", iconName: "FaGlobe", Icon: FaGlobe },
    { platform: "other", label: "Other", iconName: "FaLink", Icon: FaLink },
] as const;


const SOCIAL_HOVER_COLORS = [
    { label: "Cyan", value: "hover:text-cyan-400", color: "#22d3ee" },
    { label: "Blue", value: "hover:text-blue-400", color: "#60a5fa" },
    { label: "Purple", value: "hover:text-purple-400", color: "#c084fc" },
    { label: "Pink", value: "hover:text-pink-400", color: "#f472b6" },
    { label: "Green", value: "hover:text-green-400", color: "#4ade80" },
    { label: "Red", value: "hover:text-red-400", color: "#f87171" },
    { label: "Orange", value: "hover:text-orange-400", color: "#fb923c" },
    { label: "White", value: "hover:text-white", color: "#ffffff" },
] as const;



const MAX_IMAGE_SIZE = 5 * 1024 * 1024;

const ALLOWED_IMAGE_TYPES = [
    "image/jpeg",
    "image/png",
    "image/webp",
    "image/gif",
];

export default function AdminProfilePage() {
    const supabase = createClient();

    const [profile, setProfile] = useState<Profile | null>(null);
    const [form, setForm] = useState<ProfileForm>(emptyForm);

    const [socialLinks, setSocialLinks] = useState<SocialLink[]>([]);
    const [socialLinksLoading, setSocialLinksLoading] = useState(true);
    const [updatingSocialLinkId, setUpdatingSocialLinkId] = useState<string | null>(null);
    const [editingSocialLink, setEditingSocialLink] = useState<SocialLink | null>(null);
    const [isAddingSocialLink, setIsAddingSocialLink] = useState(false);
    const [socialFormError, setSocialFormError] = useState("");
    const [platformMenuOpen, setPlatformMenuOpen] = useState(false);
    const [draggedSocialLinkId, setDraggedSocialLinkId] =
        useState<string | null>(null);
    const [reorderingSocialLinks, setReorderingSocialLinks] = useState(false);

    const [socialForm, setSocialForm] = useState({
        platform: "",
        label: "",
        url: "",
        icon_name: "",
        hover_color_class: "",
        display_order: 1,
    });

    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [uploading, setUploading] = useState(false);

    const [error, setError] = useState("");
    const [success, setSuccess] = useState("");

    const [selectedFile, setSelectedFile] = useState<File | null>(null);
    const [previewUrl, setPreviewUrl] = useState("");

    const loadProfile = useCallback(async () => {
        try {
            setLoading(true);
            setError("");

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
                setError(
                    "Your account is not authorized to manage the profile."
                );
                return;
            }

            const { data, error: queryError } = await supabase
                .from("profiles")
                .select("*")
                .limit(1)
                .maybeSingle();

            if (queryError) {
                throw queryError;
            }

            if (!data) {
                setError(
                    "No profile record exists in Supabase. Please check your profiles table and seed data. No new record was created."
                );
                return;
            }

            const existingProfile = data as Profile;
            const {
                data: socialData,
                error: socialError,
            } = await supabase
                .from("social_links")
                .select("*")
                .order("display_order", { ascending: true });

            if (socialError) {
                throw socialError;
            }

            setSocialLinks((socialData ?? []) as SocialLink[]);
            setSocialLinksLoading(false);

            setProfile(existingProfile);

            setForm({
                full_name: existingProfile.full_name ?? "",
                first_name: existingProfile.first_name ?? "",
                last_name: existingProfile.last_name ?? "",
                professional_title:
                    existingProfile.professional_title ?? "",
                degree_subtitle: existingProfile.degree_subtitle ?? "",
                short_bio: existingProfile.short_bio ?? "",
                about_markdown: existingProfile.about_markdown ?? "",
                avatar_url: existingProfile.avatar_url ?? "",
                resume_url: existingProfile.resume_url ?? "",
            });

        } catch (err) {
            console.error("[Admin Profile] Load failed:", err);

            setError(
                err instanceof Error
                    ? err.message
                    : "Unable to load your profile."
            );
        } finally {
            setLoading(false);
            setSocialLinksLoading(false);
        }

    }, [supabase]);


    async function toggleSocialLink(link: SocialLink) {
        setUpdatingSocialLinkId(link.id);
        setError("");
        setSuccess("");

        try {
            const { data, error: updateError } = await supabase
                .from("social_links")
                .update({
                    is_active: !link.is_active,
                })
                .eq("id", link.id)
                .select("*")
                .single();

            if (updateError) {
                throw updateError;
            }

            setSocialLinks((current) =>
                current.map((item) =>
                    item.id === link.id ? (data as SocialLink) : item
                )
            );

            setSuccess(
                `${link.label} is now ${!link.is_active ? "visible" : "hidden"} on your portfolio.`
            );
        } catch (err) {
            console.error("[Social Links] Toggle failed:", err);

            setError(
                err instanceof Error
                    ? err.message
                    : "Unable to update social link visibility."
            );
        } finally {
            setUpdatingSocialLinkId(null);
        }
    }

    function openAddSocialLink() {
        setEditingSocialLink(null);
        setIsAddingSocialLink(true);

        setSocialForm({
            platform: "",
            label: "",
            url: "",
            icon_name: "",
            hover_color_class: "",
            display_order:
                Math.max(0, ...socialLinks.map((link) => link.display_order)) + 1,
        });

        setError("");
        setSuccess("");
        setSocialFormError("");
    }

    function openEditSocialLink(link: SocialLink) {
        setEditingSocialLink(link);
        setSocialFormError("");

        setSocialForm({
            platform: link.platform,
            label: link.label,
            url: link.url,
            icon_name: link.icon_name,
            hover_color_class: link.hover_color_class,
            display_order: link.display_order,
        });
    }


    async function saveSocialLink(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();

        if (
            !socialForm.platform.trim() ||
            !socialForm.label.trim() ||
            !socialForm.url.trim() ||
            !socialForm.icon_name.trim()
        ) {
            setSocialFormError("Please complete all required social link fields.");
            return;
        }

        if (!/^https?:\/\/|^mailto:|^tel:/i.test(socialForm.url.trim())) {
            setSocialFormError(
                "Please enter a valid URL. Example: https://example.com"
            );
            return;
        }

        const currentId = editingSocialLink?.id ?? "new-social-link";

        setUpdatingSocialLinkId(currentId);
        setSocialFormError("");
        setError("");
        setSuccess("");

        try {
            const payload = {
                ...socialForm,
                platform: socialForm.platform.trim(),
                label: socialForm.label.trim(),
                url: socialForm.url.trim(),
                icon_name: socialForm.icon_name.trim(),
                hover_color_class: socialForm.hover_color_class.trim(),
            };

            if (editingSocialLink) {
                const { data, error: updateError } = await supabase
                    .from("social_links")
                    .update(payload)
                    .eq("id", editingSocialLink.id)
                    .select("*")
                    .single();

                if (updateError) throw updateError;

                setSocialLinks((current) =>
                    current
                        .map((item) =>
                            item.id === editingSocialLink.id
                                ? (data as SocialLink)
                                : item
                        )
                        .sort((a, b) => a.display_order - b.display_order)
                );

                setSuccess("Social link updated successfully!");
            } else {
                const { data, error: insertError } = await supabase
                    .from("social_links")
                    .insert(payload)
                    .select("*")
                    .single();

                if (insertError) throw insertError;

                setSocialLinks((current) =>
                    [...current, data as SocialLink].sort(
                        (a, b) => a.display_order - b.display_order
                    )
                );

                setSuccess("Social link added successfully!");
            }

            setEditingSocialLink(null);
            setIsAddingSocialLink(false);

        } catch (err) {
            console.error("[Social Links] Save failed:", err);

            setSocialFormError(
                err instanceof Error
                    ? err.message
                    : "Unable to save social link."
            );
        } finally {
            setUpdatingSocialLinkId(null);
        }
    }



    async function deleteSocialLink(link: SocialLink) {
        const confirmed = window.confirm(
            `Are you sure you want to delete "${link.label}"? This action cannot be undone.`
        );

        if (!confirmed) return;

        setUpdatingSocialLinkId(link.id);
        setError("");
        setSuccess("");

        try {
            const { error: deleteError } = await supabase
                .from("social_links")
                .delete()
                .eq("id", link.id);

            if (deleteError) {
                throw deleteError;
            }

            setSocialLinks((current) =>
                current.filter((item) => item.id !== link.id)
            );

            setSuccess(`${link.label} deleted successfully.`);
        } catch (err) {
            console.error("[Social Links] Delete failed:", err);

            setError(
                err instanceof Error
                    ? err.message
                    : "Unable to delete social link."
            );
        } finally {
            setUpdatingSocialLinkId(null);
        }
    }


    async function reorderSocialLinks(targetId: string) {
        if (
            !draggedSocialLinkId ||
            draggedSocialLinkId === targetId ||
            reorderingSocialLinks
        ) {
            return;
        }

        const previousLinks = [...socialLinks];
        const reordered = [...socialLinks];

        const draggedIndex = reordered.findIndex(
            (link) => link.id === draggedSocialLinkId
        );

        const targetIndex = reordered.findIndex(
            (link) => link.id === targetId
        );

        if (draggedIndex === -1 || targetIndex === -1) return;

        const [movedLink] = reordered.splice(draggedIndex, 1);
        reordered.splice(targetIndex, 0, movedLink);

        const updatedLinks = reordered.map((link, index) => ({
            ...link,
            display_order: index + 1,
        }));

        setSocialLinks(updatedLinks);
        setReorderingSocialLinks(true);
        setError("");
        setSuccess("");

        try {
            const results = await Promise.all(
                updatedLinks.map((link) =>
                    supabase
                        .from("social_links")
                        .update({ display_order: link.display_order })
                        .eq("id", link.id)
                )
            );

            const failedUpdate = results.find((result) => result.error);

            if (failedUpdate?.error) {
                throw failedUpdate.error;
            }

            setSuccess("Social link order updated successfully.");
        } catch (err) {
            console.error("[Social Links] Reorder failed:", err);

            setSocialLinks(previousLinks);

            setError(
                err instanceof Error
                    ? err.message
                    : "Unable to save the new social link order."
            );
        } finally {
            setDraggedSocialLinkId(null);
            setReorderingSocialLinks(false);
        }
    }




    useEffect(() => {
        const timeoutId = window.setTimeout(() => {
            void loadProfile();
        }, 0);

        return () => {
            window.clearTimeout(timeoutId);
        };
    }, [loadProfile]);

    useEffect(() => {
        return () => {
            if (previewUrl.startsWith("blob:")) {
                URL.revokeObjectURL(previewUrl);
            }
        };
    }, [previewUrl]);

    function updateField<K extends keyof ProfileForm>(
        key: K,
        value: ProfileForm[K]
    ) {
        setForm((current) => ({
            ...current,
            [key]: value,
        }));

        setError("");
        setSuccess("");
    }

    function handleImageSelection(
        event: React.ChangeEvent<HTMLInputElement>
    ) {
        const file = event.target.files?.[0];

        if (!file) return;

        setError("");
        setSuccess("");

        if (!ALLOWED_IMAGE_TYPES.includes(file.type)) {
            setError(
                "Please select a JPEG, PNG, WebP or GIF image."
            );
            event.target.value = "";
            return;
        }

        if (file.size > MAX_IMAGE_SIZE) {
            setError("Image size must not exceed 5 MB.");
            event.target.value = "";
            return;
        }

        setSelectedFile(file);

        const newPreview = URL.createObjectURL(file);
        setPreviewUrl(newPreview);

        event.target.value = "";
    }

    async function uploadProfileImage(): Promise<string> {
        if (!selectedFile) {
            return form.avatar_url;
        }

        setUploading(true);

        try {
            const extension =
                selectedFile.name.split(".").pop()?.toLowerCase() || "jpg";

            const filePath =
                `avatars/profile-${Date.now()}.${extension}`;

            const { error: uploadError } = await supabase.storage
                .from("portfolio-media")
                .upload(filePath, selectedFile, {
                    cacheControl: "3600",
                    contentType: selectedFile.type,
                    upsert: false,
                });

            if (uploadError) {
                throw uploadError;
            }

            const { data } = supabase.storage
                .from("portfolio-media")
                .getPublicUrl(filePath);

            return data.publicUrl;

        } finally {
            setUploading(false);
        }
    }

    async function handleSave(
        event: FormEvent<HTMLFormElement>
    ) {
        event.preventDefault();

        if (!profile) {
            setError("Profile record is not available.");
            return;
        }

        if (
            !form.full_name.trim() ||
            !form.first_name.trim() ||
            !form.last_name.trim() ||
            !form.professional_title.trim() ||
            !form.degree_subtitle.trim() ||
            !form.short_bio.trim()
        ) {
            setError(
                "Please complete all required profile fields."
            );
            return;
        }

        if (
            form.resume_url.trim() &&
            !/^https?:\/\//i.test(form.resume_url.trim())
        ) {
            setError("Please enter a valid resume URL beginning with http:// or https://.");
            return;
        }

        setSaving(true);
        setError("");
        setSuccess("");

        let uploadedAvatarUrl: string | null = null;
        try {
            // Recheck the current administrator before saving.
            const {
                data: { user },
                error: authError,
            } = await supabase.auth.getUser();

            if (authError || !user) {
                throw new Error("Your session has expired. Please sign in again.");
            }

            const { data: admin, error: adminError } = await supabase
                .from("admin_users")
                .select("user_id")
                .eq("user_id", user.id)
                .maybeSingle();

            if (adminError || !admin) {
                throw new Error("You are not authorized to update this profile.");
            }

            // Upload the selected image, if there is one.
            const finalAvatarUrl = await uploadProfileImage();
            if (selectedFile) uploadedAvatarUrl = finalAvatarUrl;

            const payload = {
                full_name: form.full_name.trim(),
                first_name: form.first_name.trim(),
                last_name: form.last_name.trim(),
                professional_title: form.professional_title.trim(),
                degree_subtitle: form.degree_subtitle.trim(),
                short_bio: form.short_bio.trim(),
                about_markdown: form.about_markdown.trim() || null,
                avatar_url: finalAvatarUrl || null,
                resume_url: form.resume_url.trim() || null,
                updated_at: new Date().toISOString(),
            };

            // Update the existing profile. Never insert a duplicate.
            const { data, error: updateError } = await supabase
                .from("profiles")
                .update(payload)
                .eq("id", profile.id)
                .select("*")
                .maybeSingle();

            if (updateError) {
                throw updateError;
            }

            if (!data) {
                throw new Error(
                    "The profile was not updated. Check your database permissions and try again."
                );
            }

            uploadedAvatarUrl = null;
            const cleanup = await cleanupStorageUrls(supabase, [
                profile.avatar_url !== payload.avatar_url
                    ? profile.avatar_url
                    : null,
                profile.resume_url !== payload.resume_url
                    ? profile.resume_url
                    : null,
            ]);
            const cleanupWarning = getStorageCleanupWarning(cleanup);

            setProfile(data as Profile);

            setForm({
                ...payload,
                about_markdown: payload.about_markdown ?? "",
                avatar_url: payload.avatar_url ?? "",
                resume_url: payload.resume_url ?? "",
            });

            setSelectedFile(null);

            if (previewUrl.startsWith("blob:")) {
                URL.revokeObjectURL(previewUrl);
            }

            setPreviewUrl("");

            setSuccess(
                cleanupWarning
                    ? `Profile updated successfully. ${cleanupWarning}`
                    : "Profile updated successfully!"
            );

        } catch (err) {
            console.error("[Admin Profile] Save failed:", err);

            let message =
                err instanceof Error
                    ? err.message
                    : "Unable to save profile. Please try again.";
            if (uploadedAvatarUrl) {
                const cleanup = await cleanupStorageUrls(supabase, [uploadedAvatarUrl]);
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

    const displayedImage =
        previewUrl || form.avatar_url || "";

    if (loading) {
        return (
            <div className="flex min-h-screen items-center justify-center bg-slate-950 text-slate-300">
                <LoaderCircle className="mr-3 animate-spin" size={22} />
                Loading profile...
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-slate-950 px-4 py-8 text-slate-100 sm:px-6 lg:px-8">

            <div className="mx-auto max-w-5xl">

                {/* Header */}
                <div className="mb-8">
                    <Link
                        href="/admin"
                        className="mb-5 inline-flex items-center gap-2 text-sm text-slate-400 transition hover:text-cyan-300"
                    >
                        <ArrowLeft size={16} />
                        Back to Dashboard
                    </Link>

                    <div className="flex flex-wrap items-center gap-3">
                        <div className="flex h-12 w-12 items-center justify-center rounded-xl border border-cyan-400/20 bg-cyan-400/10 text-cyan-300">
                            <UserRound size={23} />
                        </div>

                        <div>
                            <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
                                Profile Management
                            </h1>

                            <p className="mt-1 text-sm text-slate-400">
                                Manage your personal information and public profile.
                            </p>
                        </div>
                    </div>
                </div>

                {/* Feedback */}
                {error && (
                    <div
                        id="profile-form-feedback"
                        role="alert"
                        className="mb-6 flex items-start gap-3 rounded-xl border border-red-500/20 bg-red-500/10 p-4 text-sm text-red-300"
                    >
                        <AlertCircle size={19} className="mt-0.5 shrink-0" />
                        <p>{error}</p>
                    </div>
                )}

                {success && (
                    <div
                        role="status"
                        className="mb-6 flex items-center gap-3 rounded-xl border border-emerald-500/20 bg-emerald-500/10 p-4 text-sm text-emerald-300"
                    >
                        <CheckCircle2 size={19} />
                        {success}
                    </div>
                )}

                {!profile ? (
                    <div className="rounded-2xl border border-slate-800 bg-slate-900 p-8 text-center">
                        <AlertCircle
                            size={32}
                            className="mx-auto mb-3 text-amber-400"
                        />

                        <h2 className="text-lg font-semibold">
                            Profile record unavailable
                        </h2>

                        <p className="mt-2 text-sm text-slate-400">
                            Check the profiles table and database permissions before editing.
                        </p>

                        <button
                            type="button"
                            onClick={() => void loadProfile()}
                            className="mt-5 rounded-xl bg-cyan-500 px-5 py-2.5 text-sm font-semibold text-slate-950 transition hover:bg-cyan-400"
                        >
                            Retry
                        </button>
                    </div>
                ) : (
                    <form onSubmit={handleSave} className="space-y-6">

                        {/* Profile Image */}
                        <section className="rounded-2xl border border-slate-800 bg-slate-900/80 p-5 shadow-xl sm:p-7">
                            <div className="mb-6 flex items-center gap-3">
                                <ImageIcon className="text-cyan-400" size={21} />

                                <div>
                                    <h2 className="font-semibold text-white">
                                        Profile Photo
                                    </h2>

                                    <p className="text-xs text-slate-400">
                                        Your main portfolio profile image.
                                    </p>
                                </div>
                            </div>

                            <div className="flex flex-col items-center gap-6 sm:flex-row sm:items-start">

                                <div className="relative flex h-40 w-40 shrink-0 items-center justify-center overflow-hidden rounded-2xl border border-slate-700 bg-slate-800">
                                    {displayedImage ? (
                                        <Image
                                            src={displayedImage}
                                            alt="Profile preview"
                                            fill
                                            unoptimized
                                            sizes="160px"
                                            className="object-cover object-top"
                                        />
                                    ) : (
                                        <UserRound size={55} className="text-slate-500" />
                                    )}
                                </div>

                                <div className="flex-1 text-center sm:text-left">
                                    <h3 className="font-medium text-slate-200">
                                        Upload a new photo
                                    </h3>

                                    <p className="mt-2 text-sm leading-6 text-slate-400">
                                        JPEG, PNG, WebP or GIF. Maximum file size: 5 MB.
                                    </p>

                                    <label className="mt-4 inline-flex cursor-pointer items-center gap-2 rounded-xl border border-cyan-400/30 bg-cyan-400/10 px-4 py-2.5 text-sm font-semibold text-cyan-300 transition hover:bg-cyan-400/20">
                                        <Upload size={17} />
                                        Choose Image

                                        <input
                                            type="file"
                                            accept="image/jpeg,image/png,image/webp,image/gif"
                                            onChange={handleImageSelection}
                                            className="hidden"
                                        />
                                    </label>

                                    {selectedFile && (
                                        <p className="mt-3 break-all text-xs text-emerald-400">
                                            Selected: {selectedFile.name}
                                        </p>
                                    )}

                                    <p className="mt-3 text-xs text-slate-500">
                                        The image is uploaded when you click Save Changes.
                                    </p>
                                </div>
                            </div>
                        </section>

                        {/* Basic Information */}
                        <section className="rounded-2xl border border-slate-800 bg-slate-900/80 p-5 shadow-xl sm:p-7">

                            <div className="mb-6">
                                <h2 className="font-semibold text-white">
                                    Basic Information
                                </h2>

                                <p className="mt-1 text-xs text-slate-400">
                                    Information displayed in your Hero section.
                                </p>
                            </div>

                            <div className="grid gap-5 sm:grid-cols-2">

                                <div className="sm:col-span-2">
                                    <label className="mb-2 block text-sm font-medium text-slate-300">
                                        Full Name *
                                    </label>

                                    <input
                                        type="text"
                                        value={form.full_name}
                                        onChange={(e) => updateField("full_name", e.target.value)}
                                        required
                                        maxLength={150}
                                        placeholder="Your full name"
                                        className="w-full rounded-xl border border-slate-700 bg-slate-950 px-4 py-3 text-sm text-white outline-none transition focus:border-cyan-400"
                                    />
                                </div>

                                <div>
                                    <label className="mb-2 block text-sm font-medium text-slate-300">
                                        First Name *
                                    </label>

                                    <input
                                        type="text"
                                        value={form.first_name}
                                        onChange={(e) => updateField("first_name", e.target.value)}
                                        required
                                        maxLength={100}
                                        placeholder="First name"
                                        className="w-full rounded-xl border border-slate-700 bg-slate-950 px-4 py-3 text-sm text-white outline-none transition focus:border-cyan-400"
                                    />
                                </div>

                                <div>
                                    <label className="mb-2 block text-sm font-medium text-slate-300">
                                        Last Name *
                                    </label>

                                    <input
                                        type="text"
                                        value={form.last_name}
                                        onChange={(e) => updateField("last_name", e.target.value)}
                                        required
                                        maxLength={100}
                                        placeholder="Last name"
                                        className="w-full rounded-xl border border-slate-700 bg-slate-950 px-4 py-3 text-sm text-white outline-none transition focus:border-cyan-400"
                                    />
                                </div>

                                <div>
                                    <label className="mb-2 block text-sm font-medium text-slate-300">
                                        Professional Title *
                                    </label>

                                    <input
                                        type="text"
                                        value={form.professional_title}
                                        onChange={(e) => updateField("professional_title", e.target.value)}
                                        required
                                        maxLength={150}
                                        placeholder="IT Undergraduate"
                                        className="w-full rounded-xl border border-slate-700 bg-slate-950 px-4 py-3 text-sm text-white outline-none transition focus:border-cyan-400"
                                    />
                                </div>

                                <div>
                                    <label className="mb-2 block text-sm font-medium text-slate-300">
                                        Degree Subtitle *
                                    </label>

                                    <input
                                        type="text"
                                        value={form.degree_subtitle}
                                        onChange={(e) => updateField("degree_subtitle", e.target.value)}
                                        required
                                        maxLength={200}
                                        placeholder="BSc (Hons) Information Technology"
                                        className="w-full rounded-xl border border-slate-700 bg-slate-950 px-4 py-3 text-sm text-white outline-none transition focus:border-cyan-400"
                                    />
                                </div>
                            </div>
                        </section>

                        {/* Biography */}
                        <section className="rounded-2xl border border-slate-800 bg-slate-900/80 p-5 shadow-xl sm:p-7">

                            <div className="mb-6">
                                <h2 className="font-semibold text-white">
                                    Biography
                                </h2>

                                <p className="mt-1 text-xs text-slate-400">
                                    Manage the introduction and About section descriptions.
                                </p>
                            </div>

                            <div className="space-y-5">

                                <div>
                                    <label className="mb-2 block text-sm font-medium text-slate-300">
                                        Short Bio *
                                    </label>

                                    <textarea
                                        value={form.short_bio}
                                        onChange={(e) => updateField("short_bio", e.target.value)}
                                        required
                                        maxLength={1500}
                                        rows={5}
                                        placeholder="Write a short introduction about yourself..."
                                        className="w-full resize-y rounded-xl border border-slate-700 bg-slate-950 px-4 py-3 text-sm leading-7 text-white outline-none transition focus:border-cyan-400"
                                    />

                                    <p className="mt-1 text-right text-xs text-slate-500">
                                        {form.short_bio.length}/1500
                                    </p>
                                </div>

                                <div>
                                    <label className="mb-2 block text-sm font-medium text-slate-300">
                                        About Description
                                    </label>

                                    <textarea
                                        value={form.about_markdown}
                                        onChange={(e) => updateField("about_markdown", e.target.value)}
                                        maxLength={3000}
                                        rows={7}
                                        placeholder="Write a more detailed description for your About section..."
                                        className="w-full resize-y rounded-xl border border-slate-700 bg-slate-950 px-4 py-3 text-sm leading-7 text-white outline-none transition focus:border-cyan-400"
                                    />

                                    <p className="mt-1 text-right text-xs text-slate-500">
                                        {form.about_markdown.length}/3000
                                    </p>
                                </div>
                            </div>
                        </section>


                        {/* Social Links Management */}
                        <section className="rounded-2xl border border-slate-800 bg-slate-900/80 p-5 shadow-xl sm:p-7">
                            <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
                                <div>
                                    <h2 className="font-semibold text-white">Social Links</h2>
                                    <p className="mt-1 text-xs text-slate-400">
                                        Manage the social links displayed on your public portfolio.
                                    </p>
                                </div>

                                <button
                                    type="button"
                                    onClick={openAddSocialLink}
                                    disabled={socialLinksLoading}
                                    className="inline-flex items-center gap-2 rounded-xl bg-cyan-500 px-4 py-2.5 text-sm font-semibold text-slate-950 transition hover:bg-cyan-400 disabled:opacity-50"
                                >
                                    <Plus size={16} />
                                    Add Social Link
                                </button>
                            </div>

                            {socialLinksLoading ? (
                                <div className="flex items-center gap-2 py-6 text-sm text-slate-400">
                                    <LoaderCircle size={18} className="animate-spin" />
                                    Loading social links...
                                </div>
                            ) : socialLinks.length === 0 ? (
                                <p className="rounded-xl border border-dashed border-slate-700 p-6 text-center text-sm text-slate-400">
                                    No social links found.
                                </p>
                            ) : (

                                <div className="space-y-3">

                                    {socialLinks.map((link) => (
                                        <div
                                            key={link.id}
                                            draggable={!reorderingSocialLinks}
                                            onDragStart={(event) => {
                                                setDraggedSocialLinkId(link.id);
                                                event.dataTransfer.effectAllowed = "move";
                                                event.dataTransfer.setData("text/plain", link.id);
                                            }}
                                            onDragOver={(event) => {
                                                event.preventDefault();
                                                event.dataTransfer.dropEffect = "move";
                                            }}
                                            onDrop={(event) => {
                                                event.preventDefault();
                                                void reorderSocialLinks(link.id);
                                            }}
                                            onDragEnd={() => setDraggedSocialLinkId(null)}
                                            className={`flex flex-col gap-3 rounded-xl border bg-slate-950/70 p-4 cursor-grab active:cursor-grabbing transition sm:flex-row sm:items-center sm:justify-between ${draggedSocialLinkId === link.id
                                                    ? "border-cyan-400 opacity-40"
                                                    : "border-slate-800 hover:border-slate-600"
                                                }`}
                                        >
                                            <div className="flex min-w-0 items-center gap-3">
                                                <div className="shrink-0 cursor-grab text-slate-500">
                                                    <GripVertical size={20} />
                                                </div>
                                                <div className="min-w-0 flex-1">
                                                    <p className="font-medium text-white">{link.label}</p>
                                                    <p className="mt-1 break-all text-xs text-slate-400">
                                                        {link.url}
                                                    </p>

                                                    <span
                                                        className={`mt-2 inline-flex rounded-full px-2.5 py-1 text-xs font-medium ${link.is_active
                                                            ? "bg-emerald-400/10 text-emerald-400"
                                                            : "bg-slate-700/50 text-slate-400"
                                                            }`}
                                                    >
                                                        {link.is_active ? "Visible" : "Hidden"}
                                                    </span>
                                                </div>
                                            </div>

                                            <div className="flex shrink-0 items-center gap-2">
                                                {/* Keep your existing Show/Hide button here */}

                                                {/* Keep your existing Edit button here */}

                                                {/* Keep your existing Delete button here */}

                                                <button
                                                    type="button"
                                                    onClick={() => void toggleSocialLink(link)}
                                                    disabled={
                                                        updatingSocialLinkId === link.id ||
                                                        reorderingSocialLinks
                                                    }
                                                    title={link.is_active ? "Hide social link" : "Show social link"}
                                                    className="rounded-lg border border-slate-700 p-2 text-slate-300 transition hover:border-cyan-400 hover:text-cyan-400 disabled:opacity-50"
                                                >
                                                    {updatingSocialLinkId === link.id ? (
                                                        <LoaderCircle size={17} className="animate-spin" />
                                                    ) : link.is_active ? (
                                                        <Eye size={17} />
                                                    ) : (
                                                        <EyeOff size={17} />
                                                    )}
                                                </button>

                                                <button
                                                    type="button"
                                                    onClick={() => openEditSocialLink(link)}
                                                    disabled={reorderingSocialLinks}
                                                    title="Edit social link"
                                                    className="rounded-lg border border-slate-700 p-2 text-slate-300 transition hover:border-cyan-400 hover:text-cyan-400 disabled:opacity-50"
                                                >
                                                    <Pencil size={17} />
                                                </button>

                                                <button
                                                    type="button"
                                                    onClick={() => void deleteSocialLink(link)}
                                                    disabled={
                                                        updatingSocialLinkId === link.id ||
                                                        reorderingSocialLinks
                                                    }
                                                    title="Delete social link"
                                                    className="rounded-lg border border-red-500/20 p-2 text-red-400 transition hover:border-red-500 hover:bg-red-500/10 disabled:opacity-50"
                                                >
                                                    {updatingSocialLinkId === link.id ? (
                                                        <LoaderCircle size={17} className="animate-spin" />
                                                    ) : (
                                                        <Trash2 size={17} />
                                                    )}
                                                </button>

                                            </div>
                                        </div>
                                    ))}

                                </div>
                            )}
                        </section>


                        {/* Resume */}
                        <section className="rounded-2xl border border-slate-800 bg-slate-900/80 p-5 shadow-xl sm:p-7">

                            <div className="mb-6 flex items-center gap-3">
                                <FileText className="text-cyan-400" size={21} />

                                <div>
                                    <h2 className="font-semibold text-white">
                                        Resume / CV
                                    </h2>

                                    <p className="text-xs text-slate-400">
                                        Provide a public URL to your resume PDF.
                                    </p>
                                </div>
                            </div>

                            <label className="mb-2 block text-sm font-medium text-slate-300">
                                Resume URL
                            </label>

                            <input
                                type="text"
                                value={form.resume_url}
                                onChange={(e) => updateField("resume_url", e.target.value)}
                                placeholder="https://example.com/resume.pdf"
                                className="w-full rounded-xl border border-slate-700 bg-slate-950 px-4 py-3 text-sm text-white outline-none transition focus:border-cyan-400"
                            />

                            {form.resume_url && (
                                <a
                                    href={form.resume_url}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="mt-3 inline-flex items-center gap-2 text-sm text-cyan-400 hover:text-cyan-300"
                                >
                                    Preview resume
                                    <ExternalLink size={14} />
                                </a>
                            )}
                        </section>

                        {/* Save */}
                        <div className="flex flex-col-reverse gap-3 pb-8 sm:flex-row sm:justify-end">

                            <Link
                                href="/admin"
                                className="inline-flex items-center justify-center rounded-xl border border-slate-700 px-6 py-3 text-sm font-semibold text-slate-300 transition hover:bg-slate-800"
                            >
                                Cancel
                            </Link>

                            <button
                                type="submit"
                                disabled={saving || uploading}
                                className="inline-flex items-center justify-center gap-2 rounded-xl bg-cyan-500 px-7 py-3 text-sm font-bold text-slate-950 transition hover:bg-cyan-400 disabled:cursor-not-allowed disabled:opacity-50"
                            >
                                {saving || uploading ? (
                                    <>
                                        <LoaderCircle size={18} className="animate-spin" />
                                        {uploading ? "Uploading image..." : "Saving changes..."}
                                    </>
                                ) : (
                                    <>
                                        <Save size={18} />
                                        Save Changes
                                    </>
                                )}
                            </button>
                        </div>

                    </form>
                )}
            </div>

            {/* Edit Social Link Modal */}
            {(editingSocialLink || isAddingSocialLink) && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm">
                    <div className="w-full max-w-lg rounded-2xl border border-slate-700 bg-slate-900 p-6 shadow-2xl">

                        <div className="mb-6 flex items-center justify-between">
                            <div>
                                <h2 className="text-xl font-bold text-white">
                                    {isAddingSocialLink ? "Add Social Link" : "Edit Social Link"}
                                </h2>
                                <p className="mt-1 text-sm text-slate-400">
                                    Update your social media information.
                                </p>
                            </div>

                            <button
                                type="button"
                                onClick={() => {
                                    setEditingSocialLink(null);
                                    setIsAddingSocialLink(false);
                                }} className="rounded-lg p-2 text-slate-400 hover:bg-slate-800 hover:text-white"
                            >
                                <X size={20} />
                            </button>
                        </div>

                        <form onSubmit={saveSocialLink} className="space-y-4">
                            {socialFormError && (
                                <div
                                    role="alert"
                                    className="rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-400"
                                >
                                    <div className="flex items-start gap-2">
                                        <AlertCircle size={17} className="mt-0.5 shrink-0" />
                                        <p>{socialFormError}</p>
                                    </div>
                                </div>
                            )}

                            <div>
                                <label className="mb-2 block text-sm text-slate-300">
                                    Social Platform
                                </label>

                                <div className="relative">
                                    <button
                                        type="button"
                                        onClick={() => setPlatformMenuOpen((open) => !open)}
                                        className="flex w-full items-center justify-between rounded-xl border border-slate-700 bg-slate-950 px-4 py-3 text-sm text-white hover:border-cyan-400"
                                    >
                                        {(() => {
                                            const selected = SOCIAL_PLATFORM_OPTIONS.find(
                                                (item) => item.platform === socialForm.platform
                                            );

                                            if (!selected) return "Choose a platform";

                                            const Icon = selected.Icon;

                                            return (
                                                <span className="flex items-center gap-3">
                                                    <Icon size={19} />
                                                    {selected.label}
                                                </span>
                                            );
                                        })()}

                                        <span>⌄</span>
                                    </button>

                                    {platformMenuOpen && (
                                        <div className="absolute left-0 right-0 top-full z-50 mt-2 max-h-64 overflow-y-auto rounded-xl border border-slate-700 bg-slate-900 p-2 shadow-2xl">
                                            {SOCIAL_PLATFORM_OPTIONS.map((item) => {
                                                const Icon = item.Icon;

                                                return (
                                                    <button
                                                        key={item.platform}
                                                        type="button"
                                                        onClick={() => {
                                                            setSocialForm((current) => ({
                                                                ...current,
                                                                platform: item.platform,
                                                                icon_name: item.iconName,
                                                            }));

                                                            setPlatformMenuOpen(false);
                                                        }}
                                                        className={`flex w-full items-center gap-3 rounded-lg px-3 py-3 text-left text-sm transition hover:bg-slate-800 ${socialForm.platform === item.platform
                                                            ? "bg-cyan-400/10 text-cyan-300"
                                                            : "text-slate-200"
                                                            }`}
                                                    >
                                                        <Icon size={19} />
                                                        {item.label}
                                                    </button>
                                                );
                                            })}
                                        </div>
                                    )}
                                </div>
                            </div>


                            <div>
                                <label className="mb-2 block text-sm text-slate-300">
                                    Display Label
                                </label>
                                <input
                                    required
                                    value={socialForm.label}
                                    onChange={(e) =>
                                        setSocialForm({
                                            ...socialForm,
                                            label: e.target.value,
                                        })
                                    }
                                    className="w-full rounded-xl border border-slate-700 bg-slate-950 px-4 py-3 text-sm text-white outline-none focus:border-cyan-400"
                                />
                            </div>

                            <div>
                                <label className="mb-2 block text-sm text-slate-300">
                                    URL
                                </label>
                                <input
                                    type="text"
                                    required
                                    value={socialForm.url}
                                    onChange={(e) =>
                                        setSocialForm({
                                            ...socialForm,
                                            url: e.target.value,
                                        })
                                    }
                                    placeholder="https://example.com/your-profile"
                                    className="w-full rounded-xl border border-slate-700 bg-slate-950 px-4 py-3 text-sm text-white outline-none focus:border-cyan-400"
                                />

                                <p className="mt-2 text-xs text-slate-500">
                                    Example: https://linkedin.com/in/username.
                                    For Email use mailto: and for Phone use tel:.
                                </p>
                            </div>



                            <div>
                                <label className="mb-2 block text-sm text-slate-300">
                                    Hover Colour
                                </label>

                                <select
                                    value={socialForm.hover_color_class}
                                    onChange={(e) =>
                                        setSocialForm((current) => ({
                                            ...current,
                                            hover_color_class: e.target.value,
                                        }))
                                    }
                                    className="w-full rounded-xl border border-slate-700 bg-slate-950 px-4 py-3 text-sm text-white outline-none focus:border-cyan-400"
                                >
                                    <option value="" disabled>
                                        Choose a hover colour
                                    </option>

                                    {SOCIAL_HOVER_COLORS.map((item) => (
                                        <option key={item.value} value={item.value}>
                                            {item.label}
                                        </option>
                                    ))}
                                </select>

                                <div className="mt-3 flex flex-wrap gap-3">
                                    {SOCIAL_HOVER_COLORS.map((item) => (
                                        <div key={item.value} className="flex items-center gap-2">
                                            <span
                                                className="h-4 w-4 rounded-full border border-slate-600"
                                                style={{ backgroundColor: item.color }}
                                            />
                                            <span className="text-xs text-slate-400">
                                                {item.label}
                                            </span>
                                        </div>
                                    ))}
                                </div>
                            </div>


                            <div className="flex justify-end gap-3 pt-3">
                                <button
                                    type="button"
                                    onClick={() => {
                                        setEditingSocialLink(null);
                                        setIsAddingSocialLink(false);
                                    }} className="rounded-xl border border-slate-700 px-5 py-2.5 text-sm font-semibold text-slate-300 hover:bg-slate-800"
                                >
                                    Cancel
                                </button>

                                <button
                                    type="submit"
                                    disabled={updatingSocialLinkId !== null}
                                    className="inline-flex items-center gap-2 rounded-xl bg-cyan-500 px-5 py-2.5 text-sm font-bold text-slate-950 hover:bg-cyan-400 disabled:opacity-50"
                                >
                                    {updatingSocialLinkId !== null ? (<>
                                        <LoaderCircle size={16} className="animate-spin" />
                                        Saving...
                                    </>
                                    ) : (
                                        <>
                                            <Save size={16} />
                                            Save Changes
                                        </>
                                    )}
                                </button>
                            </div>

                        </form>
                    </div>
                </div>
            )}
        </div>
    );
}

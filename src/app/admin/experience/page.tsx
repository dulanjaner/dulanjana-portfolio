"use client";

import {
    ChangeEvent,
    FormEvent,
    useCallback,
    useEffect,
    useState,
} from "react";
import {
    AlertCircle,
    ArrowLeft,
    Award,
    BriefcaseBusiness,
    CheckCircle2,
    Eye,
    EyeOff,
    GripVertical,
    ImagePlus,
    LoaderCircle,
    Pencil,
    Plus,
    Save,
    Trash2,
    X,
    Network,
    ShieldCheck,
    Cpu,
    Palette,
    Code,
    Database,
    Cloud,
} from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";
import {
    cleanupStorageUrls,
    getStorageCleanupWarning,
} from "@/lib/supabase/storage-cleanup";
import type { CertificateItem, ExperienceItem } from "@/types/database";

type ActiveTab = "experience" | "certifications";
type RecordTable = "experiences" | "certificates";

interface ExperienceForm {
    company_name: string;
    role_title: string;
    duration: string;
    description: string;
    logo_url: string;
    is_visible: boolean;
}

interface CertificateForm {
    title: string;
    subtitle_desc: string;
    issuer: string;
    image_url: string;
    credential_url: string;
    is_visible: boolean;
    icon_name: string;
}

const emptyExperienceForm: ExperienceForm = {
    company_name: "",
    role_title: "",
    duration: "",
    description: "",
    logo_url: "",
    is_visible: true,
};

const emptyCertificateForm: CertificateForm = {
    title: "",
    subtitle_desc: "",
    issuer: "",
    image_url: "",
    credential_url: "",
    is_visible: true,
    icon_name: "award",
};

const inputClass =
    "w-full rounded-xl border border-white/10 bg-slate-950/70 px-4 py-3 text-sm text-white outline-none transition placeholder:text-slate-600 focus:border-sky-400/60";
const labelClass = "mb-2 block text-sm font-medium text-slate-300";
const secondaryButtonClass =
    "inline-flex items-center justify-center gap-2 rounded-xl border border-white/10 px-5 py-3 text-sm font-medium text-slate-300 transition hover:bg-white/5 disabled:cursor-not-allowed disabled:opacity-50";

const certificateIconOptions = [
    { value: "award", label: "Award", Icon: Award },
    { value: "network", label: "Network", Icon: Network },
    { value: "shield-check", label: "Cybersecurity", Icon: ShieldCheck },
    { value: "cpu", label: "Hardware", Icon: Cpu },
    { value: "palette", label: "Web Design", Icon: Palette },
    { value: "code", label: "Programming", Icon: Code },
    { value: "database", label: "Database", Icon: Database },
    { value: "cloud", label: "Cloud Computing", Icon: Cloud },
];

export default function ExperienceManagementPage() {
    const [activeTab, setActiveTab] = useState<ActiveTab>("experience");
    const [experiences, setExperiences] = useState<ExperienceItem[]>([]);
    const [certificates, setCertificates] = useState<CertificateItem[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [success, setSuccess] = useState("");
    const [saving, setSaving] = useState(false);
    const [uploadingImage, setUploadingImage] = useState(false);
    const [showForm, setShowForm] = useState(false);
    const [editingId, setEditingId] = useState<string | null>(null);
    const [experienceForm, setExperienceForm] =
        useState<ExperienceForm>(emptyExperienceForm);
    const [certificateForm, setCertificateForm] =
        useState<CertificateForm>(emptyCertificateForm);
    const [selectedImage, setSelectedImage] = useState<File | null>(null);
    const [imagePreview, setImagePreview] = useState<string | null>(null);
    const [draggedId, setDraggedId] = useState<string | null>(null);
    const [reordering, setReordering] = useState(false);

    const loadRecords = useCallback(async () => {
        setLoading(true);
        setError("");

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
                setError("Your account is not authorized to manage this content.");
                return;
            }

            const [experienceResult, certificateResult] = await Promise.all([
                supabase
                    .from("experiences")
                    .select("*")
                    .order("display_order", { ascending: true }),
                supabase
                    .from("certificates")
                    .select("*")
                    .order("display_order", { ascending: true }),
            ]);

            if (experienceResult.error) throw experienceResult.error;
            if (certificateResult.error) throw certificateResult.error;

            setExperiences((experienceResult.data ?? []) as ExperienceItem[]);
            setCertificates((certificateResult.data ?? []) as CertificateItem[]);
        } catch (err) {
            console.error("[Admin Experience & Certifications] Load failed:", err);
            setError(
                err instanceof Error
                    ? err.message
                    : "Unable to load experience and certification records."
            );
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        let isMounted = true;

        async function init() {
            if (isMounted) {
                await loadRecords();
            }
        }

        void init();
        return () => {
            isMounted = false;
        };
    }, [loadRecords]);

    function resetForm() {
        setShowForm(false);
        setEditingId(null);
        setExperienceForm(emptyExperienceForm);
        setCertificateForm(emptyCertificateForm);
        setSelectedImage(null);
        setImagePreview(null);
    }

    function openAddExperience() {
        setError("");
        setSuccess("");
        setEditingId(null);
        setExperienceForm(emptyExperienceForm);
        setSelectedImage(null);
        setImagePreview(null);
        setShowForm(true);
    }

    function openEditExperience(item: ExperienceItem) {
        setError("");
        setSuccess("");
        setEditingId(item.id);
        setExperienceForm({
            company_name: item.company_name,
            role_title: item.role_title,
            duration: item.duration,
            description: item.description,
            logo_url: item.logo_url ?? "",
            is_visible: item.is_visible,
        });
        setSelectedImage(null);
        setImagePreview(item.logo_url ?? null);
        setShowForm(true);
    }

    function openAddCertificate() {
        setError("");
        setSuccess("");
        setEditingId(null);
        setCertificateForm(emptyCertificateForm);
        setSelectedImage(null);
        setImagePreview(null);
        setShowForm(true);
    }

    function openEditCertificate(item: CertificateItem) {
        setError("");
        setSuccess("");
        setEditingId(item.id);
        setCertificateForm({
            title: item.title,
            subtitle_desc: item.subtitle_desc,
            issuer: item.issuer ?? "",
            image_url: item.image_url,
            credential_url: item.credential_url ?? "",
            is_visible: item.is_visible,
            icon_name: item.icon_name || "award",
        });
        setSelectedImage(null);
        setImagePreview(item.image_url);
        setShowForm(true);
    }

    function handleImageChange(event: ChangeEvent<HTMLInputElement>) {
        const file = event.target.files?.[0] ?? null;
        setSelectedImage(file);
        setImagePreview(file ? URL.createObjectURL(file) : null);
    }

    async function uploadSelectedImage(folder: "experience" | "certificates") {
        if (!selectedImage) return null;

        const allowedTypes = ["image/jpeg", "image/png", "image/webp"];
        if (!allowedTypes.includes(selectedImage.type)) {
            throw new Error("Please select a JPG, PNG, or WebP image.");
        }
        if (selectedImage.size > 5 * 1024 * 1024) {
            throw new Error("The image must be smaller than 5 MB.");
        }

        setUploadingImage(true);
        try {
            const supabase = createClient();
            const extension = selectedImage.type === "image/jpeg"
                ? "jpg"
                : selectedImage.type === "image/png"
                    ? "png"
                    : "webp";
            const filePath = `${folder}/${folder}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${extension}`;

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

    async function verifyAdmin() {
        const supabase = createClient();
        const {
            data: { user },
            error: authError,
        } = await supabase.auth.getUser();
        if (authError || !user) {
            window.location.replace("/admin/login");
            throw new Error("Your session has expired. Please log in again.");
        }

        const { data: admin, error: adminError } = await supabase
            .from("admin_users")
            .select("user_id")
            .eq("user_id", user.id)
            .maybeSingle();
        if (adminError || !admin) {
            throw new Error("You are not authorized to manage this content.");
        }
        return supabase;
    }

    async function handleExperienceSave(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        setError("");
        setSuccess("");

        if (
            !experienceForm.company_name.trim() ||
            !experienceForm.role_title.trim() ||
            !experienceForm.duration.trim() ||
            !experienceForm.description.trim()
        ) {
            setError("Please complete all required experience fields.");
            return;
        }

        setSaving(true);
        let uploadedLogoUrl: string | null = null;
        try {
            const supabase = await verifyAdmin();
            const uploadedUrl = await uploadSelectedImage("experience");
            if (selectedImage) uploadedLogoUrl = uploadedUrl;
            const existingExperience = experiences.find((item) => item.id === editingId);
            const payload = {
                company_name: experienceForm.company_name.trim(),
                role_title: experienceForm.role_title.trim(),
                duration: experienceForm.duration.trim(),
                description: experienceForm.description.trim(),
                logo_url: uploadedUrl ?? (experienceForm.logo_url.trim() || null),
                display_order: editingId
                    ? experiences.find((item) => item.id === editingId)?.display_order ?? experiences.length + 1
                    : Math.max(0, ...experiences.map((item) => item.display_order)) + 1,
                is_visible: experienceForm.is_visible,
            };

            if (editingId) {
                const { data, error: updateError } = await supabase
                    .from("experiences")
                    .update(payload)
                    .eq("id", editingId)
                    .select("id")
                    .maybeSingle();
                if (updateError) throw updateError;
                if (!data) throw new Error("Experience was not updated.");

                uploadedLogoUrl = null;
                const cleanup = await cleanupStorageUrls(supabase, [
                    existingExperience?.logo_url !== payload.logo_url
                        ? existingExperience?.logo_url
                        : null,
                ]);
                const cleanupWarning = getStorageCleanupWarning(cleanup);
                setSuccess(
                    cleanupWarning
                        ? `Experience updated. ${cleanupWarning}`
                        : "Experience updated successfully."
                );
            } else {
                const { error: insertError } = await supabase
                    .from("experiences")
                    .insert(payload);
                if (insertError) throw insertError;
                uploadedLogoUrl = null;
                setSuccess("Experience added successfully.");
            }

            resetForm();
            await loadRecords();
        } catch (err) {
            console.error("[Admin Experience] Save failed:", err);
            let message = err instanceof Error ? err.message : "Unable to save experience.";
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

    async function handleCertificateSave(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        setError("");
        setSuccess("");

        if (!certificateForm.title.trim() || !certificateForm.subtitle_desc.trim()) {
            setError("Certificate title and description are required.");
            return;
        }

        if (!selectedImage && !certificateForm.image_url) {
            setError("Please upload a certificate image.");
            return;
        }
        if (certificateForm.credential_url.trim()) {
            try {
                new URL(certificateForm.credential_url.trim());
            } catch {
                setError("Please enter a valid credential URL, including https://.");
                return;
            }
        }

        setSaving(true);
        let uploadedCertificateUrl: string | null = null;
        try {
            const supabase = await verifyAdmin();
            const existingCertificate = certificates.find((item) => item.id === editingId);
            if (editingId && !existingCertificate) {
                throw new Error(
                    "This certificate is no longer available. Reload the list and try again."
                );
            }

            const uploadedUrl = await uploadSelectedImage("certificates");
            if (selectedImage) uploadedCertificateUrl = uploadedUrl;
            const payload = {
                title: certificateForm.title.trim(),
                subtitle_desc: certificateForm.subtitle_desc.trim(),
                issuer: certificateForm.issuer.trim() || null,
                image_url: uploadedUrl ?? certificateForm.image_url,
                credential_url: certificateForm.credential_url.trim() || null,
                display_order: editingId
                    ? certificates.find((item) => item.id === editingId)?.display_order ?? certificates.length + 1
                    : Math.max(0, ...certificates.map((item) => item.display_order)) + 1,
                is_visible: certificateForm.is_visible,
                icon_name: certificateForm.icon_name,
            };

            if (editingId) {
                const { data, error: updateError, count } = await supabase
                    .from("certificates")
                    .update(payload, { count: "exact" })
                    .eq("id", editingId)
                    .select("id")
                    .maybeSingle();
                if (updateError) throw updateError;
                if (count === 0) {
                    throw new Error(
                        "No certificate row was updated. It may have been removed, or this admin session may not have update access. Refresh the list and verify the admin account."
                    );
                }
                if (!data && count !== 1) {
                    throw new Error(
                        "Supabase did not confirm the certificate update. Storage cleanup was skipped; refresh the list before trying again."
                    );
                }

                uploadedCertificateUrl = null;
                const cleanup = await cleanupStorageUrls(supabase, [
                    existingCertificate?.image_url !== payload.image_url
                        ? existingCertificate?.image_url
                        : null,
                ]);
                const cleanupWarning = getStorageCleanupWarning(cleanup);
                setSuccess(
                    cleanupWarning
                        ? `Certificate updated. ${cleanupWarning}`
                        : "Certificate updated successfully."
                );
            } else {
                const { error: insertError } = await supabase
                    .from("certificates")
                    .insert(payload);
                if (insertError) throw insertError;
                uploadedCertificateUrl = null;
                setSuccess("Certificate added successfully.");
            }

            resetForm();
            await loadRecords();
        } catch (err) {
            console.error("[Admin Certifications] Save failed:", err);
            let message = err instanceof Error ? err.message : "Unable to save certificate.";
            if (uploadedCertificateUrl) {
                const cleanup = await cleanupStorageUrls(createClient(), [uploadedCertificateUrl]);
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

    async function toggleVisibility(table: RecordTable, id: string, currentValue: boolean) {
        setError("");
        setSuccess("");
        try {
            const supabase = await verifyAdmin();
            const { error: updateError } = await supabase
                .from(table)
                .update({ is_visible: !currentValue })
                .eq("id", id);
            if (updateError) throw updateError;
            setSuccess(!currentValue ? "Record is now visible on your portfolio." : "Record is now hidden from your portfolio.");
            await loadRecords();
        } catch (err) {
            setError(err instanceof Error ? err.message : "Unable to update visibility.");
        }
    }

    async function deleteRecord(table: RecordTable, id: string, name: string) {
        const confirmed = window.confirm(`Are you sure you want to permanently delete "${name}"? This cannot be undone.`);
        if (!confirmed) return;

        setError("");
        setSuccess("");
        try {
            const supabase = await verifyAdmin();
            const mediaUrl =
                table === "experiences"
                    ? experiences.find((item) => item.id === id)?.logo_url
                    : certificates.find((item) => item.id === id)?.image_url;
            const { data: deletedRecord, error: deleteError } = await supabase
                .from(table)
                .delete()
                .eq("id", id)
                .select("id")
                .maybeSingle();
            if (deleteError) throw deleteError;
            if (!deletedRecord) throw new Error("The record was not deleted.");
            const cleanup = await cleanupStorageUrls(supabase, [mediaUrl]);
            const cleanupWarning = getStorageCleanupWarning(cleanup);
            setSuccess(
                cleanupWarning
                    ? `Record deleted. ${cleanupWarning}`
                    : table === "experiences"
                        ? "Experience deleted successfully."
                        : "Certificate deleted successfully."
            );
            await loadRecords();
        } catch (err) {
            setError(err instanceof Error ? err.message : "Unable to delete record.");
        }
    }

    async function persistOrder(table: RecordTable, ids: string[]) {
        setError("");
        setSuccess("");
        setReordering(true);
        try {
            const supabase = await verifyAdmin();
            // Move records to temporary positions first, then assign 1..N.
            // This also avoids collisions if display_order has a unique constraint.
            const { data: orderRows, error: orderReadError } = await supabase
                .from(table)
                .select("display_order");
            if (orderReadError) throw orderReadError;
            const currentMax = Math.max(0, ...(orderRows ?? []).map((row) => Number(row.display_order) || 0));
            const offset = currentMax + ids.length + 100;

            for (let index = 0; index < ids.length; index += 1) {
                const { error: tempError } = await supabase
                    .from(table)
                    .update({ display_order: offset + index + 1 })
                    .eq("id", ids[index]);
                if (tempError) throw tempError;
            }
            for (let index = 0; index < ids.length; index += 1) {
                const { error: finalError } = await supabase
                    .from(table)
                    .update({ display_order: index + 1 })
                    .eq("id", ids[index]);
                if (finalError) throw finalError;
            }
            setSuccess("Display order saved successfully.");
            await loadRecords();
        } catch (err) {
            setError(err instanceof Error ? err.message : "Unable to save the new order.");
            await loadRecords();
        } finally {
            setReordering(false);
            setDraggedId(null);
        }
    }

    function handleDrop(table: RecordTable, targetId: string) {
        if (!draggedId || draggedId === targetId) return;
        if (table === "experiences") {
            const next = [...experiences];
            const from = next.findIndex((item) => item.id === draggedId);
            const to = next.findIndex((item) => item.id === targetId);
            if (from < 0 || to < 0) return;
            const [moved] = next.splice(from, 1);
            next.splice(to, 0, moved);
            setExperiences(next);
            void persistOrder(table, next.map((item) => item.id));
        } else {
            const next = [...certificates];
            const from = next.findIndex((item) => item.id === draggedId);
            const to = next.findIndex((item) => item.id === targetId);
            if (from < 0 || to < 0) return;
            const [moved] = next.splice(from, 1);
            next.splice(to, 0, moved);
            setCertificates(next);
            void persistOrder(table, next.map((item) => item.id));
        }
    }

    const experienceCount = experiences.length;
    const certificateCount = certificates.length;

    return (
        <main className="min-h-screen bg-slate-950 p-6 text-white md:p-8">
            <div className="mx-auto max-w-7xl">
                <header className="mb-8 flex flex-col gap-5 border-b border-white/10 pb-6 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                        <Link
                            href="/admin"
                            className="mb-4 inline-flex items-center gap-2 text-sm text-slate-400 transition hover:text-sky-400"
                        >
                            <ArrowLeft size={16} />
                            Back to Dashboard
                        </Link>
                        <div className="flex items-center gap-3">
                            <div className="flex h-12 w-12 items-center justify-center rounded-xl border border-sky-400/20 bg-sky-400/10 text-sky-400">
                                <BriefcaseBusiness size={24} />
                            </div>
                            <div>
                                <h1 className="text-3xl font-bold tracking-tight">Experience & Certifications</h1>
                                <p className="mt-1 text-sm text-slate-400">Add, edit and manage your professional experience and certifications.</p>
                            </div>
                        </div>
                    </div>

                </header>

                <section className="mb-7 grid gap-4 sm:grid-cols-3">
                    <div className="rounded-2xl border border-white/10 bg-slate-900/70 p-5">
                        <p className="text-sm text-slate-400">Total Experience</p>
                        <p className="mt-2 text-3xl font-bold">{experienceCount}</p>
                    </div>
                    <div className="rounded-2xl border border-white/10 bg-slate-900/70 p-5">
                        <p className="text-sm text-slate-400">Total Certifications</p>
                        <p className="mt-2 text-3xl font-bold">{certificateCount}</p>
                    </div>
                    <div className="rounded-2xl border border-white/10 bg-slate-900/70 p-5">
                        <p className="text-sm text-slate-400">Visible on Portfolio</p>
                        <p className="mt-2 text-3xl font-bold text-emerald-400">
                            {experiences.filter((item) => item.is_visible).length + certificates.filter((item) => item.is_visible).length}
                        </p>
                    </div>
                </section>

                {(error || success) && (
                    <div
                        id="experience-form-feedback"
                        role={error ? "alert" : "status"}
                        className={`mb-6 flex items-start gap-3 rounded-xl border p-4 text-sm ${error ? "border-red-400/20 bg-red-400/10 text-red-300" : "border-emerald-400/20 bg-emerald-400/10 text-emerald-300"}`}
                    >
                        {error ? <AlertCircle size={19} className="mt-0.5 shrink-0" /> : <CheckCircle2 size={19} className="mt-0.5 shrink-0" />}
                        <p className="flex-1 break-words">{error || success}</p>
                        <button type="button" onClick={() => { setError(""); setSuccess(""); }} aria-label="Dismiss message" className="shrink-0 opacity-80 hover:opacity-100">
                            <X size={17} />
                        </button>
                    </div>
                )}

                <div className="mb-7 flex flex-wrap gap-3 border-b border-white/10 pb-4">
                    <button onClick={() => { setActiveTab("experience"); resetForm(); setError(""); setSuccess(""); }} className={`flex items-center gap-2 rounded-xl px-5 py-3 text-sm font-medium transition ${activeTab === "experience" ? "bg-sky-400 text-slate-950" : "bg-slate-900 text-slate-400 hover:bg-slate-800 hover:text-white"}`}>
                        <BriefcaseBusiness size={18} /> Experience <span className="rounded-full bg-black/10 px-2 py-0.5 text-xs">{experienceCount}</span>
                    </button>
                    <button onClick={() => { setActiveTab("certifications"); resetForm(); setError(""); setSuccess(""); }} className={`flex items-center gap-2 rounded-xl px-5 py-3 text-sm font-medium transition ${activeTab === "certifications" ? "bg-sky-400 text-slate-950" : "bg-slate-900 text-slate-400 hover:bg-slate-800 hover:text-white"}`}>
                        <Award size={18} /> Certifications <span className="rounded-full bg-black/10 px-2 py-0.5 text-xs">{certificateCount}</span>
                    </button>
                </div>

                {loading ? (
                    <div className="flex items-center justify-center gap-3 py-20 text-slate-400">
                        <LoaderCircle className="animate-spin" size={22} /> Loading records...
                    </div>
                ) : error && experiences.length === 0 && certificates.length === 0 ? (
                    <div className="rounded-xl border border-white/10 bg-slate-900/70 p-8 text-center">
                        <p className="text-red-300">Unable to load records.</p>
                        <button onClick={() => void loadRecords()} className="mt-4 text-sm text-blue-400 underline">Retry</button>
                    </div>
                ) : activeTab === "experience" ? (
                    <section>
                        <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
                            <div>
                                <h2 className="text-xl font-semibold">Professional Experience</h2>
                                <p className="mt-1 text-sm text-slate-400">{experienceCount} record(s) · Drag records to change their public order.</p>
                            </div>
                            <button onClick={openAddExperience} className="inline-flex items-center gap-2 rounded-xl bg-sky-400 px-5 py-3 text-sm font-semibold text-slate-950 transition hover:bg-sky-300">
                                <Plus size={18} /> Add Experience
                            </button>
                        </div>

                        {showForm && (
                            <form onSubmit={handleExperienceSave} className="mb-8 space-y-5 rounded-2xl border border-sky-400/20 bg-slate-900/80 p-5 sm:p-7">
                                <div className="flex items-center justify-between gap-3">
                                    <h3 className="text-lg font-semibold">{editingId ? "Edit Experience" : "Add New Experience"}</h3>
                                    <button type="button" onClick={resetForm} className="rounded-lg p-2 text-slate-400 hover:bg-slate-800 hover:text-white" aria-label="Close form"><X size={18} /></button>
                                </div>
                                <div className="grid gap-5 md:grid-cols-2">
                                    <div><label className={labelClass}>Company Name *</label><input required value={experienceForm.company_name} onChange={(e) => setExperienceForm({ ...experienceForm, company_name: e.target.value })} className={inputClass} placeholder="e.g. Bank of Ceylon" /></div>
                                    <div><label className={labelClass}>Job Role *</label><input required value={experienceForm.role_title} onChange={(e) => setExperienceForm({ ...experienceForm, role_title: e.target.value })} className={inputClass} placeholder="e.g. Internship Trainee" /></div>
                                    <div><label className={labelClass}>Duration *</label><input required value={experienceForm.duration} onChange={(e) => setExperienceForm({ ...experienceForm, duration: e.target.value })} className={inputClass} placeholder="e.g. June 2023 – January 2024" /></div>
                                </div>
                                <div><label className={labelClass}>Description *</label><textarea required rows={5} value={experienceForm.description} onChange={(e) => setExperienceForm({ ...experienceForm, description: e.target.value })} className={inputClass} placeholder="Describe your responsibilities, contributions and experience..." /></div>
                                <div>
                                    <label className={labelClass}>Company Logo</label>
                                    <input type="file" accept="image/png,image/jpeg,image/webp" onChange={handleImageChange} className="block w-full text-sm text-slate-400 file:mr-4 file:rounded-lg file:border-0 file:bg-white/10 file:px-4 file:py-2 file:text-white hover:file:bg-white/20" />
                                    {imagePreview && <div className="mt-4 flex items-center gap-3"><Image src={imagePreview} alt="Company logo preview" width={88} height={88} unoptimized className="h-20 w-20 rounded-lg bg-slate-800 object-contain p-2" /><button type="button" onClick={() => { setSelectedImage(null); setImagePreview(null); setExperienceForm({ ...experienceForm, logo_url: "" }); }} className="text-sm text-red-400 hover:text-red-300">Remove logo</button></div>}
                                    <p className="mt-2 text-xs text-slate-500">JPG, PNG or WebP · Maximum 5 MB</p>
                                </div>
                                <label className="flex items-center gap-3 text-sm text-slate-300"><input type="checkbox" checked={experienceForm.is_visible} onChange={(e) => setExperienceForm({ ...experienceForm, is_visible: e.target.checked })} className="h-4 w-4 accent-blue-600" /> Display this experience on the public portfolio</label>
                                <div className="flex flex-wrap gap-3">
                                    <button type="submit" disabled={saving || uploadingImage} className="inline-flex items-center gap-2 rounded-xl bg-sky-400 px-5 py-3 text-sm font-semibold text-slate-950 transition hover:bg-sky-300 disabled:opacity-60">{(saving || uploadingImage) ? <LoaderCircle size={16} className="animate-spin" /> : <Save size={16} />}{uploadingImage ? "Uploading Logo..." : saving ? "Saving..." : editingId ? "Update Experience" : "Save Experience"}</button>
                                    <button type="button" onClick={resetForm} className={secondaryButtonClass}>Cancel</button>
                                </div>
                            </form>
                        )}

                        {experiences.length === 0 ? (
                            <div className="rounded-xl border border-white/10 bg-slate-900/70 p-12 text-center"><BriefcaseBusiness className="mx-auto mb-3 text-slate-500" size={36} /><p className="text-slate-300">No experience records found.</p><p className="mt-1 text-sm text-slate-500">Add your first professional experience above.</p></div>
                        ) : (
                            <div className="space-y-4">
                                {experiences.map((item) => (
                                    <article key={item.id} draggable={!reordering} onDragStart={() => setDraggedId(item.id)} onDragOver={(e) => e.preventDefault()} onDrop={() => handleDrop("experiences", item.id)} onDragEnd={() => setDraggedId(null)} className={`flex flex-col gap-4 rounded-xl border bg-slate-900 p-5 transition sm:flex-row sm:items-center ${draggedId === item.id ? "border-sky-400 opacity-50" : "border-slate-800"}`}>
                                        <button type="button" title="Drag to reorder" className="cursor-grab self-start rounded-lg p-2 text-slate-500 hover:bg-slate-800 hover:text-white active:cursor-grabbing"><GripVertical size={20} /></button>
                                        <div className="flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-slate-800">{item.logo_url ? <Image src={item.logo_url} alt={item.company_name} width={64} height={64} unoptimized className="h-full w-full object-contain p-1" /> : <BriefcaseBusiness className="text-slate-400" size={28} />}</div>
                                        <div className="min-w-0 flex-1"><h3 className="font-semibold text-white">{item.role_title}</h3><p className="text-sm text-blue-400">{item.company_name}</p><p className="mt-1 text-sm text-slate-400">{item.duration}</p><p className="mt-2 whitespace-pre-line text-sm text-slate-300">{item.description}</p><p className="mt-2 text-xs text-slate-500">Order: {item.display_order}</p></div>
                                        <div className="flex flex-wrap items-center gap-2 sm:justify-end">
                                            <button type="button" onClick={() => void toggleVisibility("experiences", item.id, item.is_visible)} disabled={reordering} title={item.is_visible ? "Hide from public portfolio" : "Show on public portfolio"} className={`inline-flex items-center gap-2 rounded-lg px-3 py-2 text-xs font-medium ${item.is_visible ? "bg-emerald-500/10 text-emerald-400 hover:bg-emerald-500/20" : "bg-slate-700 text-slate-300 hover:bg-slate-600"}`}>{item.is_visible ? <Eye size={15} /> : <EyeOff size={15} />}{item.is_visible ? "Hide" : "Show"}</button>
                                            <button type="button" onClick={() => openEditExperience(item)} className="rounded-lg p-2 text-slate-400 hover:bg-slate-800 hover:text-white" title="Edit experience"><Pencil size={17} /></button>
                                            <button type="button" onClick={() => void deleteRecord("experiences", item.id, item.company_name)} className="rounded-lg p-2 text-red-400 hover:bg-red-500/10" title="Delete experience"><Trash2 size={17} /></button>
                                        </div>
                                    </article>
                                ))}
                            </div>
                        )}
                    </section>
                ) : (
                    <section>
                        <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
                            <div><h2 className="text-xl font-semibold">Certifications</h2><p className="mt-1 text-sm text-slate-400">{certificateCount} certificate(s) · Drag cards to change their public order.</p></div>
                            <button onClick={openAddCertificate} className="inline-flex items-center gap-2 rounded-xl bg-sky-400 px-5 py-3 text-sm font-semibold text-slate-950 transition hover:bg-sky-300"><Plus size={18} /> Add Certificate</button>
                        </div>

                        {showForm && (
                            <form onSubmit={handleCertificateSave} className="mb-8 space-y-5 rounded-2xl border border-sky-400/20 bg-slate-900/80 p-5 sm:p-7">
                                <div className="flex items-center justify-between gap-3"><h3 className="text-lg font-semibold">{editingId ? "Edit Certificate" : "Add New Certificate"}</h3><button type="button" onClick={resetForm} className="rounded-lg p-2 text-slate-400 hover:bg-slate-800 hover:text-white" aria-label="Close form"><X size={18} /></button></div>
                                <div className="grid gap-5 md:grid-cols-2">
                                    <div><label className={labelClass}>Certificate Title *</label><input required value={certificateForm.title} onChange={(e) => setCertificateForm({ ...certificateForm, title: e.target.value })} className={inputClass} placeholder="e.g. Introduction to Networks" /></div>
                                    <div><label className={labelClass}>Issuing Organization</label><input value={certificateForm.issuer} onChange={(e) => setCertificateForm({ ...certificateForm, issuer: e.target.value })} className={inputClass} placeholder="e.g. Cisco Networking Academy" /></div>
                                    <div><label className={labelClass}>Credential / Verification URL</label><input type="url" value={certificateForm.credential_url} onChange={(e) => setCertificateForm({ ...certificateForm, credential_url: e.target.value })} className={inputClass} placeholder="https://..." /></div>
                                </div>
                                <div>
                                    <label className={labelClass}>Certificate Icon</label>

                                    <div className="flex items-center gap-3">
                                        <select
                                            value={certificateForm.icon_name}
                                            onChange={(e) =>
                                                setCertificateForm({
                                                    ...certificateForm,
                                                    icon_name: e.target.value,
                                                })
                                            }
                                            className={inputClass}
                                        >
                                            {certificateIconOptions.map((option) => (
                                                <option
                                                    key={option.value}
                                                    value={option.value}
                                                    className="bg-slate-900 text-white"
                                                >
                                                    {option.label}
                                                </option>
                                            ))}
                                        </select>

                                        <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-sky-400/20 bg-sky-400/10 text-sky-400">
                                            {(() => {
                                                const SelectedIcon =
                                                    certificateIconOptions.find(
                                                        (option) =>
                                                            option.value === certificateForm.icon_name
                                                    )?.Icon ?? Award;

                                                return <SelectedIcon size={24} />;
                                            })()}
                                        </div>
                                    </div>

                                    <p className="mt-2 text-xs text-slate-500">
                                        Choose an icon that represents this certificate.
                                    </p>
                                </div>
                                <div><label className={labelClass}>Certificate Description *</label><textarea required rows={5} value={certificateForm.subtitle_desc} onChange={(e) => setCertificateForm({ ...certificateForm, subtitle_desc: e.target.value })} className={inputClass} placeholder="Describe what this certificate covers, the knowledge gained and relevant skills..." /><p className="mt-2 text-xs text-slate-500">This description is stored in your existing subtitle_desc database field.</p></div>
                                <div>
                                    <label className={labelClass}>Certificate Image {editingId ? "(optional when keeping the current image)" : "*"}</label>
                                    <input type="file" accept="image/png,image/jpeg,image/webp" onChange={handleImageChange} className="block w-full text-sm text-slate-400 file:mr-4 file:rounded-lg file:border-0 file:bg-white/10 file:px-4 file:py-2 file:text-white hover:file:bg-white/20" />
                                    {imagePreview ? <div className="mt-4 flex flex-wrap items-start gap-3"><Image src={imagePreview} alt="Certificate image preview" width={320} height={220} unoptimized className="max-h-52 w-auto max-w-full rounded-lg border border-slate-700 bg-slate-950 object-contain" /><button type="button" onClick={() => { setSelectedImage(null); setImagePreview(null); setCertificateForm({ ...certificateForm, image_url: "" }); }} className="text-sm text-red-400 hover:text-red-300">Remove image</button></div> : <div className="mt-3 flex items-center gap-2 text-sm text-slate-500"><ImagePlus size={18} /> No certificate image selected</div>}
                                    <p className="mt-2 text-xs text-slate-500">JPG, PNG or WebP · Maximum 5 MB</p>
                                </div>
                                <label className="flex items-center gap-3 text-sm text-slate-300"><input type="checkbox" checked={certificateForm.is_visible} onChange={(e) => setCertificateForm({ ...certificateForm, is_visible: e.target.checked })} className="h-4 w-4 accent-blue-600" /> Display this certificate on the public portfolio</label>
                                <div className="flex flex-wrap gap-3"><button type="submit" disabled={saving || uploadingImage} className="inline-flex items-center gap-2 rounded-xl bg-sky-400 px-5 py-3 text-sm font-semibold text-slate-950 transition hover:bg-sky-300 disabled:opacity-60">{(saving || uploadingImage) ? <LoaderCircle size={16} className="animate-spin" /> : <Save size={16} />}{uploadingImage ? "Uploading Certificate..." : saving ? "Saving..." : editingId ? "Update Certificate" : "Save Certificate"}</button><button type="button" onClick={resetForm} className={secondaryButtonClass}>Cancel</button></div>
                            </form>
                        )}

                        {certificates.length === 0 ? (
                            <div className="rounded-xl border border-white/10 bg-slate-900/70 p-12 text-center"><Award className="mx-auto mb-3 text-slate-500" size={36} /><p className="text-slate-300">No certificates found.</p><p className="mt-1 text-sm text-slate-500">Add your first certificate above.</p></div>
                        ) : (
                            <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
                                {certificates.map((item) => (
                                    <article key={item.id} draggable={!reordering} onDragStart={() => setDraggedId(item.id)} onDragOver={(e) => e.preventDefault()} onDrop={() => handleDrop("certificates", item.id)} onDragEnd={() => setDraggedId(null)} className={`overflow-hidden rounded-xl border bg-slate-900 transition ${draggedId === item.id ? "border-sky-400 opacity-50" : "border-slate-800"}`}>
                                        <div className="relative flex h-48 items-center justify-center bg-slate-950 p-3"><Image src={item.image_url} alt={item.title} width={480} height={320} unoptimized className="max-h-full w-full object-contain" /><span className="absolute left-3 top-3 rounded-md bg-slate-950/80 p-1.5 text-slate-300" title="Drag to reorder"><GripVertical size={18} /></span></div>
                                        <div className="space-y-3 p-4">
                                            <div className="flex items-start justify-between gap-3"><div className="min-w-0"><h3 className="font-semibold text-white">{item.title}</h3>{item.issuer && <p className="mt-1 text-xs text-blue-400">{item.issuer}</p>}</div><span className={`shrink-0 rounded-full px-2.5 py-1 text-[11px] ${item.is_visible ? "bg-emerald-500/10 text-emerald-400" : "bg-slate-700 text-slate-400"}`}>{item.is_visible ? "Visible" : "Hidden"}</span></div>
                                            <p className="whitespace-pre-line text-sm leading-6 text-slate-400">{item.subtitle_desc}</p>
                                            <p className="text-xs text-slate-600">Display order: {item.display_order}</p>
                                            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-800 pt-3">
                                                <button type="button" onClick={() => void toggleVisibility("certificates", item.id, item.is_visible)} disabled={reordering} className={`inline-flex items-center gap-2 rounded-lg px-3 py-2 text-xs font-medium ${item.is_visible ? "bg-emerald-500/10 text-emerald-400 hover:bg-emerald-500/20" : "bg-slate-700 text-slate-300 hover:bg-slate-600"}`}>{item.is_visible ? <Eye size={14} /> : <EyeOff size={14} />}{item.is_visible ? "Hide" : "Show"}</button>
                                                <div className="flex items-center gap-1"><button type="button" onClick={() => openEditCertificate(item)} className="rounded-lg p-2 text-slate-400 hover:bg-slate-800 hover:text-white" title="Edit certificate"><Pencil size={16} /></button><button type="button" onClick={() => void deleteRecord("certificates", item.id, item.title)} className="rounded-lg p-2 text-red-400 hover:bg-red-500/10" title="Delete certificate"><Trash2 size={16} /></button></div>
                                            </div>
                                            {item.credential_url && <a href={item.credential_url} target="_blank" rel="noopener noreferrer" className="inline-block text-xs text-blue-400 hover:text-blue-300">View credential verification ↗</a>}
                                        </div>
                                    </article>
                                ))}
                            </div>
                        )}
                    </section>
                )}

                {reordering && <div className="fixed bottom-5 right-5 flex items-center gap-2 rounded-xl border border-white/10 bg-slate-900 px-4 py-3 text-sm text-slate-200 shadow-xl"><LoaderCircle size={16} className="animate-spin" /> Saving display order...</div>}
                <footer className="mt-12 border-t border-white/10 pt-5 text-center text-xs text-slate-500">
                    Portfolio Admin · Experience & Certifications Management
                </footer>
            </div>
        </main>
    );
}

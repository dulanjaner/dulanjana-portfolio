"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
    ArrowLeft,
    ArrowUp,
    ArrowDown,
    Eye,
    EyeOff,
    Layers,
    LoaderCircle,
    Save,
    RotateCcw,
    AlertCircle,
    CheckCircle2,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";

interface SectionConfig {
    id: string;
    section_key: string;
    display_name: string;
    display_order: number;
    is_visible: boolean;
}

const SUPPORTED_SECTIONS = [
    "hero",
    "about",
    "skills",
    "projects",
    "experience",
    "education",
    "achievements",
    "contact",
];

const DISPLAY_NAMES: Record<string, string> = {
    hero: "Hero / Introduction",
    about: "About Me",
    skills: "Tech Stack",
    projects: "Projects",
    experience: "Experience & Certifications",
    education: "Education",
    achievements: "Achievements & Honors",
    contact: "Contact",
};

export default function AdminSectionsPage() {
    const [sections, setSections] = useState<SectionConfig[]>([]);
    const [originalSections, setOriginalSections] = useState<SectionConfig[]>([]);
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState("");
    const [success, setSuccess] = useState("");

    const hasChanges =
        JSON.stringify(sections) !== JSON.stringify(originalSections);

    const loadSections = useCallback(async () => {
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
                throw new Error("You are not authorized to manage section settings.");
            }

            const { data, error: queryError } = await supabase
                .from("section_configs")
                .select("*")
                .order("display_order", { ascending: true });

            if (queryError) throw queryError;

            const supported = ((data ?? []) as SectionConfig[])
                .filter((section) =>
                    SUPPORTED_SECTIONS.includes(section.section_key)
                )
                .sort((a, b) => a.display_order - b.display_order);

            if (supported.length !== SUPPORTED_SECTIONS.length) {
                throw new Error(
                    "Some supported sections are missing from section_configs. Check your database seed data."
                );
            }

            setSections(supported);
            setOriginalSections(supported);

        } catch (err) {
            console.error("[Admin Sections] Load failed:", err);

            setError(
                err instanceof Error
                    ? err.message
                    : "Unable to load section settings."
            );
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        let active = true;

        async function init() {
            if (active) {
                await loadSections();
            }
        }

        void init();

        return () => {
            active = false;
        };
    }, [loadSections]);

    function toggleVisibility(id: string) {
        setSections((current) =>
            current.map((section) =>
                section.id === id
                    ? { ...section, is_visible: !section.is_visible }
                    : section
            )
        );
        setError("");
        setSuccess("");
    }

    function moveSection(index: number, direction: -1 | 1) {
        const targetIndex = index + direction;

        if (targetIndex < 0 || targetIndex >= sections.length) return;

        setSections((current) => {
            const updated = [...current];

            [updated[index], updated[targetIndex]] = [
                updated[targetIndex],
                updated[index],
            ];

            return updated.map((section, position) => ({
                ...section,
                display_order: position + 1,
            }));
        });

        setError("");
        setSuccess("");
    }

    function resetChanges() {
        setSections(originalSections.map((section) => ({ ...section })));
        setError("");
        setSuccess("");
    }

    async function handleSave() {
        if (!hasChanges || saving) return;

        setSaving(true);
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
                throw new Error("You are not authorized to save section settings.");
            }

            // Save each section's visibility and order.
            for (let index = 0; index < sections.length; index++) {
                const section = sections[index];

                const { error: updateError } = await supabase
                    .from("section_configs")
                    .update({
                        is_visible: section.is_visible,
                        display_order: index + 1,
                        updated_at: new Date().toISOString(),
                    })
                    .eq("id", section.id);

                if (updateError) throw updateError;
            }

            const saved = sections.map((section, index) => ({
                ...section,
                display_order: index + 1,
            }));

            setSections(saved);
            setOriginalSections(saved);
            setSuccess("Section settings saved successfully.");
        } catch (err) {
            console.error("[Admin Sections] Save failed:", err);

            const saveError =
                err instanceof Error
                    ? err.message
                    : "Unable to save section settings.";

            await loadSections();

            setError(saveError);
        } finally {
            setSaving(false);
        }
    }

    const visibleCount = sections.filter(
        (section) => section.is_visible
    ).length;

    return (
        <main className="min-h-screen bg-slate-950 px-4 py-8 text-slate-100 sm:px-6 lg:px-10">
            <div className="mx-auto max-w-5xl">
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
                                <Layers size={24} />
                            </div>

                            <div>
                                <h1 className="text-3xl font-bold tracking-tight">
                                    Section Settings
                                </h1>
                                <p className="mt-1 text-sm text-slate-400">
                                    Control the visibility and order of your portfolio sections.
                                </p>
                            </div>
                        </div>
                    </div>
                </header>

                <section className="mb-7 grid gap-4 sm:grid-cols-3">
                    <div className="rounded-2xl border border-white/10 bg-slate-900/70 p-5">
                        <p className="text-sm text-slate-400">Total Sections</p>
                        <p className="mt-2 text-3xl font-bold">{sections.length}</p>
                    </div>

                    <div className="rounded-2xl border border-white/10 bg-slate-900/70 p-5">
                        <p className="text-sm text-slate-400">Visible Sections</p>
                        <p className="mt-2 text-3xl font-bold text-emerald-400">
                            {visibleCount}
                        </p>
                    </div>

                    <div className="rounded-2xl border border-white/10 bg-slate-900/70 p-5">
                        <p className="text-sm text-slate-400">Hidden Sections</p>
                        <p className="mt-2 text-3xl font-bold text-amber-400">
                            {sections.length - visibleCount}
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

                <section className="rounded-2xl border border-white/10 bg-slate-900/60 p-5 sm:p-7">
                    <div className="mb-6">
                        <h2 className="text-xl font-semibold">Portfolio Sections</h2>
                        <p className="mt-2 text-sm leading-6 text-slate-400">
                            Use the arrow buttons to change the order. Use the visibility
                            button to hide or show a section. Changes are not published
                            until you save them.
                        </p>
                    </div>

                    {loading ? (
                        <div className="flex items-center justify-center gap-3 py-16 text-slate-400">
                            <LoaderCircle size={22} className="animate-spin" />
                            Loading section settings...
                        </div>
                    ) : (
                        <div className="space-y-3">
                            {sections.map((section, index) => (
                                <article
                                    key={section.id}
                                    className={`flex flex-col gap-4 rounded-xl border p-4 transition sm:flex-row sm:items-center sm:justify-between ${section.is_visible
                                        ? "border-white/10 bg-slate-950/60"
                                        : "border-amber-400/20 bg-amber-400/[0.03]"
                                        }`}
                                >
                                    <div className="flex min-w-0 items-center gap-4">
                                        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-white/10 bg-white/5 text-sm font-semibold text-slate-400">
                                            {index + 1}
                                        </div>

                                        <div className="min-w-0">
                                            <h3 className="font-semibold text-slate-100">
                                                {DISPLAY_NAMES[section.section_key] ??
                                                    section.display_name}
                                            </h3>
                                            <p className="mt-1 text-xs text-slate-500">
                                                {section.section_key}
                                            </p>
                                            <span
                                                className={`mt-2 inline-block rounded-full px-2.5 py-1 text-xs font-medium ${section.is_visible
                                                    ? "bg-emerald-400/10 text-emerald-300"
                                                    : "bg-amber-400/10 text-amber-300"
                                                    }`}
                                            >
                                                {section.is_visible ? "Visible" : "Hidden"}
                                            </span>
                                        </div>
                                    </div>

                                    <div className="flex items-center gap-2 self-end sm:self-auto">
                                        <button
                                            type="button"
                                            onClick={() => moveSection(index, -1)}
                                            disabled={index === 0 || saving}
                                            aria-label={`Move ${section.section_key} up`}
                                            className="rounded-lg border border-white/10 p-2.5 text-slate-300 transition hover:border-sky-400/40 hover:text-sky-400 disabled:cursor-not-allowed disabled:opacity-30"
                                        >
                                            <ArrowUp size={18} />
                                        </button>

                                        <button
                                            type="button"
                                            onClick={() => moveSection(index, 1)}
                                            disabled={index === sections.length - 1 || saving}
                                            aria-label={`Move ${section.section_key} down`}
                                            className="rounded-lg border border-white/10 p-2.5 text-slate-300 transition hover:border-sky-400/40 hover:text-sky-400 disabled:cursor-not-allowed disabled:opacity-30"
                                        >
                                            <ArrowDown size={18} />
                                        </button>

                                        <button
                                            type="button"
                                            onClick={() => toggleVisibility(section.id)}
                                            disabled={saving}
                                            aria-label={
                                                section.is_visible
                                                    ? `Hide ${section.section_key}`
                                                    : `Show ${section.section_key}`
                                            }
                                            className={`inline-flex items-center gap-2 rounded-lg border px-3 py-2.5 text-sm font-medium transition disabled:opacity-50 ${section.is_visible
                                                ? "border-amber-400/20 text-amber-300 hover:bg-amber-400/10"
                                                : "border-emerald-400/20 text-emerald-300 hover:bg-emerald-400/10"
                                                }`}
                                        >
                                            {section.is_visible ? (
                                                <>
                                                    <EyeOff size={16} />
                                                    Hide
                                                </>
                                            ) : (
                                                <>
                                                    <Eye size={16} />
                                                    Show
                                                </>
                                            )}
                                        </button>
                                    </div>
                                </article>
                            ))}
                        </div>
                    )}

                    {!loading && (
                        <div className="mt-7 flex flex-col gap-3 border-t border-white/10 pt-6 sm:flex-row sm:items-center sm:justify-between">
                            <p className="text-sm text-slate-400">
                                {hasChanges
                                    ? "You have unsaved changes."
                                    : "All changes are saved."}
                            </p>

                            <div className="flex flex-col gap-3 sm:flex-row">
                                <button
                                    type="button"
                                    onClick={resetChanges}
                                    disabled={!hasChanges || saving}
                                    className="inline-flex items-center justify-center gap-2 rounded-xl border border-white/10 px-5 py-3 text-sm font-medium text-slate-300 transition hover:bg-white/5 disabled:cursor-not-allowed disabled:opacity-40"
                                >
                                    <RotateCcw size={17} />
                                    Reset Changes
                                </button>

                                <button
                                    type="button"
                                    onClick={() => void handleSave()}
                                    disabled={!hasChanges || saving}
                                    className="inline-flex items-center justify-center gap-2 rounded-xl bg-sky-400 px-5 py-3 text-sm font-semibold text-slate-950 transition hover:bg-sky-300 disabled:cursor-not-allowed disabled:opacity-50"
                                >
                                    {saving ? (
                                        <LoaderCircle size={18} className="animate-spin" />
                                    ) : (
                                        <Save size={18} />
                                    )}
                                    {saving ? "Saving..." : "Save Changes"}
                                </button>
                            </div>
                        </div>
                    )}
                </section>

                <footer className="mt-12 border-t border-white/10 pt-5 text-center text-xs text-slate-500">
                    Portfolio Admin · Section Management
                </footer>
            </div>
        </main>
    );
}

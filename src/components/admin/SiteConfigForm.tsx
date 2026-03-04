// DWELLZER — Admin Site Config Form (client component)
// Manages platform branding + About content stored in SiteConfig DB table.
"use client";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { useToast } from "@/components/ui/Toaster";
import { Save, Globe, Mail, AtSign } from "lucide-react";

interface FormData {
  site_name:     string;
  site_tagline:  string;
  about_text:    string;
  contact_email: string;
  twitter_url:   string;
  instagram_url: string;
  facebook_url:  string;
  founded_year:  string;
}

interface Props {
  initial: Partial<FormData>;
}

export function SiteConfigForm({ initial }: Props) {
  const [loading, setLoading] = useState(false);
  const { toast } = useToast();

  const { register, handleSubmit, formState: { errors, isDirty } } = useForm<FormData>({
    defaultValues: {
      site_name:     initial.site_name     ?? "DWELLZER",
      site_tagline:  initial.site_tagline  ?? "Nigeria's premier property, travel & marketplace platform.",
      about_text:    initial.about_text    ?? "",
      contact_email: initial.contact_email ?? "support@dwellzer.com",
      twitter_url:   initial.twitter_url   ?? "",
      instagram_url: initial.instagram_url ?? "",
      facebook_url:  initial.facebook_url  ?? "",
      founded_year:  initial.founded_year  ?? "2024",
    },
  });

  const onSubmit = async (data: FormData) => {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/site-config", {
        method:  "PATCH",
        headers: { "Content-Type": "application/json" },
        body:    JSON.stringify(data),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error ?? "Save failed");
      toast("Settings saved successfully", "success");
    } catch (err: any) {
      toast(err.message, "error");
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">

      {/* ── Branding ─────────────────────────────────────────────────────── */}
      <section className="dwelzer-card p-6 space-y-4">
        <div className="flex items-center gap-2 mb-2">
          <Globe className="h-4 w-4 text-gold" />
          <h2 className="font-semibold text-white">Branding</h2>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <Input
            label="Platform Name"
            placeholder="DWELLZER"
            {...register("site_name", { required: "Required", maxLength: { value: 60, message: "Max 60 chars" } })}
            error={errors.site_name?.message}
          />
          <Input
            label="Founded Year"
            placeholder="2024"
            {...register("founded_year", { maxLength: { value: 4, message: "4 digits" } })}
          />
        </div>

        <div>
          <label className="text-sm font-medium text-white block mb-1.5">Site Tagline</label>
          <input
            type="text"
            className="dwelzer-input w-full"
            placeholder="Nigeria's premier property, travel & marketplace platform."
            {...register("site_tagline", { maxLength: { value: 200, message: "Max 200 chars" } })}
          />
        </div>
      </section>

      {/* ── About ────────────────────────────────────────────────────────── */}
      <section className="dwelzer-card p-6 space-y-4">
        <div>
          <h2 className="font-semibold text-white mb-1">About Dwellzer</h2>
          <p className="text-xs text-muted-foreground">
            Displayed in the About section on the homepage. Supports plain text.
          </p>
        </div>
        <textarea
          rows={5}
          className="dwelzer-input w-full resize-none"
          placeholder="Write a description of the platform — mission, values, and what makes Dwellzer unique..."
          {...register("about_text", { maxLength: { value: 2000, message: "Max 2000 chars" } })}
        />
        {errors.about_text && (
          <p className="text-destructive text-xs">{errors.about_text.message}</p>
        )}
      </section>

      {/* ── Contact ──────────────────────────────────────────────────────── */}
      <section className="dwelzer-card p-6 space-y-4">
        <div className="flex items-center gap-2 mb-2">
          <Mail className="h-4 w-4 text-gold" />
          <h2 className="font-semibold text-white">Contact</h2>
        </div>
        <Input
          label="Support Email"
          type="email"
          placeholder="support@dwellzer.com"
          {...register("contact_email", {
            pattern: { value: /^[^\s@]+@[^\s@]+\.[^\s@]+$/, message: "Invalid email" },
          })}
          error={errors.contact_email?.message}
        />
      </section>

      {/* ── Social Links ─────────────────────────────────────────────────── */}
      <section className="dwelzer-card p-6 space-y-4">
        <div className="flex items-center gap-2 mb-2">
          <AtSign className="h-4 w-4 text-gold" />
          <h2 className="font-semibold text-white">Social Links</h2>
        </div>
        <Input
          label="Twitter / X URL"
          placeholder="https://twitter.com/dwellzer"
          {...register("twitter_url")}
        />
        <Input
          label="Instagram URL"
          placeholder="https://instagram.com/dwellzer"
          {...register("instagram_url")}
        />
        <Input
          label="Facebook URL"
          placeholder="https://facebook.com/dwellzer"
          {...register("facebook_url")}
        />
      </section>

      <div className="flex justify-end">
        <Button type="submit" loading={loading} disabled={!isDirty && !loading}>
          <Save className="h-4 w-4 mr-2" />
          Save Settings
        </Button>
      </div>
    </form>
  );
}

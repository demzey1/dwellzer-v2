// DWELLZER — KYC Submit Form (client component)
// Calls POST /api/v1/kyc → gets redirectUrl → navigates user to Veriff hosted flow.
"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { useToast } from "@/components/ui/Toaster";
import { Shield, ExternalLink, AlertTriangle } from "lucide-react";

interface FormData {
  firstName:    string;
  lastName:     string;
  documentType: string;
  country:      string;
}

interface Props {
  defaultFirstName: string;
  defaultLastName:  string;
  isResubmission:   boolean;
}

const DOCUMENT_TYPES = [
  { value: "PASSPORT",          label: "Passport" },
  { value: "ID_CARD",           label: "National ID Card" },
  { value: "DRIVERS_LICENSE",   label: "Driver's License" },
  { value: "RESIDENCE_PERMIT",  label: "Residence Permit" },
];

// Common African + global countries for the dropdown (user can type ISO code too)
const COUNTRIES = [
  { code: "NG", name: "Nigeria" },
  { code: "GH", name: "Ghana" },
  { code: "KE", name: "Kenya" },
  { code: "ZA", name: "South Africa" },
  { code: "GB", name: "United Kingdom" },
  { code: "US", name: "United States" },
  { code: "CA", name: "Canada" },
  { code: "DE", name: "Germany" },
  { code: "FR", name: "France" },
  { code: "AE", name: "UAE" },
];

export function KycSubmitForm({ defaultFirstName, defaultLastName, isResubmission }: Props) {
  const [loading, setLoading] = useState(false);
  const router   = useRouter();
  const { toast } = useToast();

  const { register, handleSubmit, formState: { errors } } = useForm<FormData>({
    defaultValues: {
      firstName:    defaultFirstName,
      lastName:     defaultLastName,
      documentType: "PASSPORT",
      country:      "NG",
    },
  });

  const onSubmit = async (data: FormData) => {
    setLoading(true);
    try {
      const res = await fetch("/api/v1/kyc", {
        method:  "POST",
        headers: { "Content-Type": "application/json" },
        body:    JSON.stringify(data),
      });
      const json = await res.json();

      if (!res.ok) throw new Error(json.error ?? "Failed to start verification");

      // Navigate to Veriff-hosted verification flow
      // Setting window.location.href gives Veriff a clean navigation (no iframe)
      toast("Redirecting to secure verification…", "success");
      window.location.href = json.redirectUrl;
    } catch (err: any) {
      toast(err.message, "error");
      setLoading(false);
    }
    // Don't setLoading(false) on success — page is navigating away
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)}>
      <div className="dwelzer-card p-6 space-y-5">

        {/* Advisory */}
        <div className="flex items-start gap-3 rounded-xl bg-blue-900/10 border border-blue-700/30 p-4">
          <Shield className="h-4 w-4 text-blue-400 shrink-0 mt-0.5" />
          <p className="text-xs text-muted-foreground leading-relaxed">
            {isResubmission
              ? "Please resubmit with a clearer document. Ensure good lighting and all text is legible."
              : "Your documents are encrypted and reviewed only by our compliance team. They are never shared with third parties."}
          </p>
        </div>

        {/* Name fields */}
        <div className="grid grid-cols-2 gap-4">
          <Input
            label="First Name"
            placeholder="As shown on document"
            {...register("firstName", {
              required:  "First name is required",
              minLength: { value: 1, message: "Required" },
              maxLength: { value: 60, message: "Max 60 characters" },
            })}
            error={errors.firstName?.message}
          />
          <Input
            label="Last Name"
            placeholder="As shown on document"
            {...register("lastName", {
              required:  "Last name is required",
              minLength: { value: 1, message: "Required" },
              maxLength: { value: 60, message: "Max 60 characters" },
            })}
            error={errors.lastName?.message}
          />
        </div>

        {/* Document type */}
        <div>
          <label className="text-sm font-medium text-white block mb-1.5">Document Type</label>
          <select
            className="dwelzer-input w-full"
            {...register("documentType", { required: true })}
          >
            {DOCUMENT_TYPES.map((d) => (
              <option key={d.value} value={d.value}>{d.label}</option>
            ))}
          </select>
        </div>

        {/* Issuing country */}
        <div>
          <label className="text-sm font-medium text-white block mb-1.5">
            Document Issuing Country
          </label>
          <select
            className="dwelzer-input w-full"
            {...register("country", { required: true })}
          >
            {COUNTRIES.map((c) => (
              <option key={c.code} value={c.code}>{c.name} ({c.code})</option>
            ))}
          </select>
        </div>

        {/* What happens next */}
        <div className="rounded-xl bg-white/3 border border-border p-4">
          <p className="text-xs font-medium text-white mb-2">What happens next</p>
          <ol className="space-y-1.5 text-xs text-muted-foreground list-decimal list-inside">
            <li>You'll be redirected to Veriff's secure verification page</li>
            <li>Take a photo of your document (front + back if applicable)</li>
            <li>Take a selfie for liveness check</li>
            <li>Return here — our team reviews within 1–2 business days</li>
          </ol>
        </div>

        {/* Warning for slow connections */}
        <div className="flex items-start gap-2 text-xs text-muted-foreground">
          <AlertTriangle className="h-3.5 w-3.5 text-yellow-400 shrink-0 mt-0.5" />
          <span>
            Ensure you have a stable internet connection and camera access before proceeding.
          </span>
        </div>
      </div>

      <div className="flex justify-between mt-6">
        <Button
          type="button"
          variant="ghost"
          onClick={() => router.back()}
          disabled={loading}
        >
          Cancel
        </Button>
        <Button type="submit" loading={loading}>
          <ExternalLink className="h-4 w-4 mr-2" />
          {isResubmission ? "Resubmit with Veriff" : "Start Verification with Veriff"}
        </Button>
      </div>
    </form>
  );
}

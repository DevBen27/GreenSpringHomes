import { useEffect, useState } from "react";
import {
  FiCopy,
  FiShare2,
  FiExternalLink,
  FiLink,
} from "react-icons/fi";
import toast from "react-hot-toast";
import api from "../../services/api";

interface ProfileResponse {
  message: string;
  profile: {
    firstname: string;
    lastname: string;
    publicProfile: {
      slug?: string;
      isPublic: boolean;
      bio: string;
    };
    publicUrl: string | null;
  };
}

const PublicPropertyLink = () => {
  const [publicUrl, setPublicUrl] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchPublicProfile = async () => {
      try {
        const response = await api.get<ProfileResponse>( "/api/auth/profile" );

        setPublicUrl(response.data.profile.publicUrl);
        console.log(response.data.profile.publicUrl);
        
      } catch (error) {
        console.error("FETCH PUBLIC PROFILE ERROR:", error);
        toast.error("Couldn't load your public property link.");
      } finally {
        setLoading(false);
      }
    };

    fetchPublicProfile();
  }, []);

  const copyLink = async () => {
    if (!publicUrl) return;

    try {
      await navigator.clipboard.writeText(publicUrl);
      toast.success("Property link copied!");
    } catch (error) {
      console.error("COPY LINK ERROR:", error);
      toast.error("Couldn't copy link. Please copy it manually.");
    }
  };

  const shareOnWhatsApp = () => {
    if (!publicUrl) return;

    const message = `Looking for a property? Explore my available property listings on GreenSpringHomes.

${publicUrl}`;

    window.open(
      `https://wa.me/?text=${encodeURIComponent(message)}`,
      "_blank",
      "noopener,noreferrer"
    );
  };

  if (loading) {
    return (
      <div className="mb-6 animate-pulse rounded-2xl border border-gray-100 bg-white p-5">
        <div className="h-5 w-48 rounded bg-gray-100" />
        <div className="mt-4 h-12 rounded-xl bg-gray-100" />
      </div>
    );
  }

  return (
    <section className="mb-6 overflow-hidden rounded-2xl border border-green-100 bg-white shadow-sm">
      <div className="p-5 sm:p-6">
        <div className="flex items-start gap-3">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-green-50 text-green-600">
            <FiLink size={21} />
          </div>

          <div className="min-w-0 flex-1">
            <h2 className="text-base font-bold text-gray-900 sm:text-lg">
              Your public property link
            </h2>

            <p className="mt-1 text-sm leading-6 text-gray-500">
              Share one link and let potential tenants and buyers
              explore all your verified property listings.
            </p>
          </div>
        </div>

        {!publicUrl ? (
          <div className="mt-5 rounded-xl bg-amber-50 p-4">
            <p className="text-sm font-medium text-amber-800">
              Your public link isn't available yet.
            </p>
            <p className="mt-1 text-xs text-amber-700">
              Please complete your public profile setup or contact
              support for assistance.
            </p>
          </div>
        ) : (
          <>
            <div className="mt-5 flex flex-col gap-3 sm:flex-row">
              <div className="flex min-w-0 flex-1 items-center rounded-xl border border-gray-200 bg-gray-50 px-4 py-3">
                <span className="truncate text-sm text-gray-700">
                  {publicUrl}
                </span>
              </div>

              <button
                type="button"
                onClick={copyLink}
                className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-green-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-green-700 active:scale-[0.98]"
              >
                <FiCopy size={16} />
                Copy link
              </button>
            </div>

            <div className="mt-4 flex flex-wrap gap-3">
              <button
                type="button"
                onClick={shareOnWhatsApp}
                className="inline-flex items-center gap-2 rounded-xl bg-[#25D366] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[#1ebe5d] active:scale-[0.98]"
              >
                <FiShare2 size={16} />
                Share on WhatsApp
              </button>

              <a
                href={publicUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 rounded-xl border border-gray-200 bg-white px-4 py-2.5 text-sm font-semibold text-gray-700 transition hover:bg-gray-50"
              >
                <FiExternalLink size={16} />
                Preview storefront
              </a>
            </div>
          </>
        )}
      </div>
    </section>
  );
};

export default PublicPropertyLink;
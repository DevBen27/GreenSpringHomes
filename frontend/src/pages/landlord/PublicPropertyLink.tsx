import { useEffect, useState } from "react";
import { FiCopy, FiShare2, FiExternalLink, FiLink } from "react-icons/fi";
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

// Same shell as the stat cards. Full width on mobile, one slot on lg.
const shell =
  "col-span-2 flex h-full min-w-0 flex-col rounded-2xl border border-gray-100 bg-white p-4 shadow-sm sm:p-5 lg:col-span-1";

const PublicPropertyLink = () => {
  const [publicUrl, setPublicUrl] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchPublicProfile = async () => {
      try {
        const response = await api.get<ProfileResponse>("/api/auth/profile");
        setPublicUrl(response.data.profile.publicUrl);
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
      <div className={`${shell} animate-pulse`}>
        <div className="h-10 w-10 rounded-xl bg-gray-100" />
        <div className="mt-3 h-4 w-28 rounded bg-gray-100" />
        <div className="mt-auto h-10 rounded-xl bg-gray-100" />
      </div>
    );
  }

  return (
    <section className={shell}>
      <div className="flex items-center gap-3">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-green-50 text-green-600">
          <FiLink size={20} />
        </div>
        <div className="min-w-0">
          <p className="truncate text-sm font-semibold text-gray-900">
            Your public link
          </p>
          <p className="truncate text-xs text-gray-500">
            Share all your listings
          </p>
        </div>
      </div>

      {!publicUrl ? (
        <div className="mt-3 rounded-xl bg-amber-50 p-3">
          <p className="text-xs font-medium text-amber-800">
            Your public link isn't available yet.
          </p>
          <p className="mt-0.5 text-xs text-amber-700">
            Complete your public profile setup or contact support.
          </p>
        </div>
      ) : (
        <>
          <div className="mt-3 min-w-0 rounded-xl border border-gray-200 bg-gray-50 px-3 py-2">
            <span className="block truncate text-xs text-gray-700">
              {publicUrl}
            </span>
          </div>

          <div className="mt-3 flex items-center gap-2 lg:mt-auto lg:pt-3">
            <button
              type="button"
              onClick={copyLink}
              className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-green-600 px-3 py-2 text-sm font-semibold text-white transition hover:bg-green-700 active:scale-[0.98]"
            >
              <FiCopy size={15} />
              Copy
            </button>

            <button
              type="button"
              onClick={shareOnWhatsApp}
              aria-label="Share on WhatsApp"
              title="Share on WhatsApp"
              className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#25D366] text-white transition hover:bg-[#1ebe5d] active:scale-95"
            >
              <FiShare2 size={16} />
            </button>

            <a
              href={publicUrl}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Preview storefront"
              title="Preview storefront"
              className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-gray-200 bg-white text-gray-700 transition hover:bg-gray-50 active:scale-95"
            >
              <FiExternalLink size={16} />
            </a>
          </div>
        </>
      )}
    </section>
  );
};

export default PublicPropertyLink;
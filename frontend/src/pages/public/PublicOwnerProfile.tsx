import { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { FaMapMarkerAlt, FaBed, FaBath, FaShareAlt, FaWhatsapp, FaPhone, FaCheckCircle, } from "react-icons/fa";
import api from "../../services/api";

interface Property {
  _id: string;
  title: string;
  description: string;
  propertyType: string;
  listingType: "rent" | "sale";
  price: number;
  bedrooms: number;
  bathrooms: number;
  location: {
    state: string;
    city: string;
    area: string;
    address: string;
  };
  images: {
    url: string;
    publicId: string;
  }[];
  verificationStatus: string;
  isFeatured: boolean;
}

interface Owner {
  firstname: string;
  lastname: string;
  slug: string;
  bio: string;
  location: string;
  phone?: string | null;
}

interface ProfileResponse {
  message: string;
  owner: Owner;
  properties: Property[];
  totalProperties: number;
}

const PublicOwnerProfile = () => {
  const { slug } = useParams<{ slug: string }>();
  const navigate = useNavigate();

  const [owner, setOwner] = useState<Owner | null>(null);
  const [properties, setProperties] = useState<Property[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  
useEffect(() => {
  if (!slug) return;

  let isMounted = true;

  const fetchOwnerProfile = async () => {
    try {
      setLoading(true);
      setError("");

      const response = await api.get<ProfileResponse>(
        `/api/public/owners/${encodeURIComponent(slug)}`
      );

      if (!isMounted) return;

      setOwner(response.data.owner);
      setProperties(response.data.properties);
    } catch (err: unknown) {
      console.error("Failed to retrieve owner profile:", err);

      if (!isMounted) return;

      setError(
        "This property owner's profile could not be found or is unavailable."
      );
    } finally {
      if (isMounted) {
        setLoading(false);
      }
    }
  };

  fetchOwnerProfile();

  return () => {
    isMounted = false;
  };
}, [slug]);


  const formatPrice = (price: number) => {
    return `₦${price.toLocaleString("en-NG")}`;
  };

  const handleShare = async () => {
    const shareUrl = window.location.href;

    try {
      if (navigator.share) {
        await navigator.share({
          title: `${owner?.firstname} ${owner?.lastname} | GreenSpringHomes`,
          text: `Explore properties listed by ${owner?.firstname} ${owner?.lastname} on GreenSpringHomes.`,
          url: shareUrl,
        });
      } else {
        await navigator.clipboard.writeText(shareUrl);
        alert("Profile link copied successfully!");
      }
    } catch (err) {
      console.error("Sharing failed:", err);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="w-10 h-10 border-4 border-green-600 border-t-transparent rounded-full animate-spin mx-auto mb-4" />
          <p className="text-gray-500">
            Loading property owner's profile...
          </p>
        </div>
      </div>
    );
  }

  if (error || !owner) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center px-5 text-center">
        <h2 className="text-2xl font-bold text-gray-800 mb-2">
          Profile unavailable
        </h2>
        <p className="text-gray-500 mb-5">
          {error || "This property owner could not be found."}
        </p>
        <button
          onClick={() => navigate("/")}
          className="bg-green-600 text-white px-6 py-3 rounded-lg"
        >
          Back to Home
        </button>
      </div>
    );
  }

  return (
    <main className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white border-b">
        <div className="max-w-7xl mx-auto px-5 py-4 flex items-center justify-between">
          <a href="/" className="text-xl font-bold text-green-700">
            GreenSpringHomes
          </a>

          <button
            onClick={handleShare}
            className="flex items-center gap-2 border border-green-600 text-green-700 px-4 py-2 rounded-lg hover:bg-green-50 transition"
          >
            <FaShareAlt />
            <span>Share profile</span>
          </button>
        </div>
      </header>

      <div className="max-w-7xl mx-auto px-5 py-10">
        {/* Owner information */}
        <section className="bg-white rounded-2xl shadow-sm border p-6 md:p-8 mb-10">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
            <div>
              <div className="flex items-center gap-2 mb-2">
                <h1 className="text-2xl md:text-3xl font-bold text-gray-900">
                  {owner.firstname} {owner.lastname}
                </h1>

                <FaCheckCircle className="text-green-600" />
              </div>

              <p className="text-gray-500 flex items-center gap-2 mb-3">
                <FaMapMarkerAlt />
                {owner.location || "Nigeria"}
              </p>

              {owner.bio && (
                <p className="text-gray-600 max-w-2xl leading-relaxed">
                  {owner.bio}
                </p>
              )}

              <p className="text-sm text-gray-500 mt-4">
                {properties.length} verified{" "}
                {properties.length === 1 ? "property" : "properties"} listed
              </p>
            </div>

            {owner.phone && (
              <div className="flex flex-wrap gap-3">
                <a
                  href={`tel:${owner.phone}`}
                  className="flex items-center gap-2 bg-green-600 text-white px-5 py-3 rounded-lg hover:bg-green-700"
                >
                  <FaPhone />
                  Call owner
                </a>

                <a
                  href={`https://wa.me/${owner.phone.replace(/\D/g, "")}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-2 bg-green-50 text-green-700 px-5 py-3 rounded-lg hover:bg-green-100"
                >
                  <FaWhatsapp />
                  WhatsApp
                </a>
              </div>
            )}
          </div>
        </section>

        {/* Properties */}
        <section>
          <div className="flex items-center justify-between mb-6">
            <div>
              <h2 className="text-2xl font-bold text-gray-900">
                Properties by {owner.firstname}
              </h2>
              <p className="text-gray-500 mt-1">
                Explore available properties from this owner.
              </p>
            </div>
          </div>

          {properties.length === 0 ? (
            <div className="bg-white rounded-xl p-10 text-center border">
              <h3 className="text-lg font-semibold text-gray-800">
                No properties available
              </h3>
              <p className="text-gray-500 mt-2">
                This owner currently has no verified active listings.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {properties.map((property) => (
                <article
                  key={property._id}
                  onClick={() =>
                    navigate(`/tenant/details/${property._id}`)
                  }
                  className="bg-white rounded-xl overflow-hidden border shadow-sm hover:shadow-md transition cursor-pointer"
                >
                  <div className="relative h-56 bg-gray-200">
                    <img
                      src={
                        property.images?.[0]?.url ||
                        "/images/Quick3.jpg"
                      }
                      alt={property.title}
                      className="w-full h-full object-cover"
                    />

                    <span className="absolute top-3 left-3 bg-green-600 text-white text-xs font-semibold px-3 py-1 rounded-full">
                      Verified
                    </span>

                    <span className="absolute top-3 right-3 bg-white text-gray-800 text-xs font-semibold px-3 py-1 rounded-full capitalize">
                      For {property.listingType}
                    </span>
                  </div>

                  <div className="p-5">
                    <p className="text-green-700 font-bold text-xl mb-2">
                      {formatPrice(property.price)}
                      <span className="text-gray-500 text-xs font-normal">
                        {property.listingType === "rent"
                          ? " / year"
                          : ""}
                      </span>
                    </p>

                    <h3 className="font-semibold text-gray-900 text-lg mb-2 line-clamp-1">
                      {property.title}
                    </h3>

                    <p className="text-gray-500 text-sm flex items-center gap-2 mb-4">
                      <FaMapMarkerAlt className="text-green-600" />
                      {property.location.area},{" "}
                      {property.location.city},{" "}
                      {property.location.state}
                    </p>

                    <div className="flex items-center gap-5 text-sm text-gray-600 border-t pt-4">
                      <span className="flex items-center gap-2">
                        <FaBed />
                        {property.bedrooms} Beds
                      </span>

                      <span className="flex items-center gap-2">
                        <FaBath />
                        {property.bathrooms} Baths
                      </span>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>
      </div>
    </main>
  );
};

export default PublicOwnerProfile;
